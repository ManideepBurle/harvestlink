import type { Booking, BookingStatus } from '../types'
import { getListingById } from './harvestService'
import { supabase } from './supabaseClient'

type Row = Record<string, unknown>

function asRow(value: unknown): Row {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('The database returned an invalid booking record.')
  }
  return value as Row
}

function text(row: Row, key: string): string {
  const value = row[key]
  if (typeof value !== 'string') throw new Error(`The database returned an invalid booking field: ${key}.`)
  return value
}

function optionalText(row: Row, key: string): string | undefined {
  const value = row[key]
  if (value === null || value === undefined || value === '') return undefined
  if (typeof value !== 'string') throw new Error(`The database returned an invalid booking field: ${key}.`)
  return value
}

function numberValue(row: Row, key: string): number {
  const value = typeof row[key] === 'string' ? Number(row[key]) : row[key]
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`The database returned an invalid booking field: ${key}.`)
  }
  return value
}

function bookingStatus(value: string): BookingStatus {
  switch (value) {
    case 'pending':
    case 'confirmed':
    case 'completed':
    case 'cancelled':
      return value
    default:
      throw new Error('The database returned an invalid booking status.')
  }
}

function mapBooking(value: unknown, listing: NonNullable<Awaited<ReturnType<typeof getListingById>>>): Booking {
  const row = asRow(value)
  return {
    id: text(row, 'id'),
    listingId: text(row, 'listing_id'),
    cropName: listing.cropName,
    farmerId: listing.farmerId,
    farmerName: listing.farmerName,
    buyerId: text(row, 'buyer_id'),
    buyerName: text(row, 'buyer_name'),
    buyerEmail: text(row, 'buyer_email'),
    quantityKg: numberValue(row, 'quantity_kg'),
    totalPrice: numberValue(row, 'total_price'),
    status: bookingStatus(text(row, 'status')),
    createdAt: text(row, 'created_at'),
    pickupOrDeliveryNote: optionalText(row, 'pickup_or_delivery_note'),
  }
}

function throwDatabaseError(error: { message: string } | null): void {
  if (error) throw new Error(error.message)
}

async function mapBookingRows(rows: Row[]): Promise<Booking[]> {
  return Promise.all(rows.map(async (row) => {
    const listingId = text(row, 'listing_id')
    const listing = await getListingById(listingId)
    if (!listing) throw new Error(`Harvest listing ${listingId} for a booking could not be found.`)
    return mapBooking(row, listing)
  }))
}

export async function getBookings(): Promise<Booking[]> {
  const { data: authData, error: authError } = await supabase.auth.getUser()
  throwDatabaseError(authError)
  const userId = authData.user?.id
  if (!userId) return []

  const { data: buyerRows, error: buyerError } = await supabase
    .from('bookings')
    .select('*')
    .eq('buyer_id', userId)
  throwDatabaseError(buyerError)
  if (!buyerRows) throw new Error('Unable to load your bookings.')

  const { data: farmer, error: farmerError } = await supabase
    .from('farmers')
    .select('id')
    .eq('profile_id', userId)
    .maybeSingle()
  throwDatabaseError(farmerError)

  let farmerRows: Row[] = []
  if (farmer) {
    const farmerId = text(asRow(farmer), 'id')
    const { data: listings, error: listingsError } = await supabase
      .from('harvest_listings')
      .select('id')
      .eq('farmer_id', farmerId)
    throwDatabaseError(listingsError)
    if (!listings) throw new Error('Unable to load listings for this farmer.')

    const listingIds = listings.map((listing) => text(asRow(listing), 'id'))
    if (listingIds.length > 0) {
      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .in('listing_id', listingIds)
      throwDatabaseError(error)
      if (!data) throw new Error('Unable to load incoming pre-orders.')
      farmerRows = data.map(asRow)
    }
  }

  const rowsById = new Map<string, Row>()
  for (const row of [...buyerRows.map(asRow), ...farmerRows]) {
    rowsById.set(text(row, 'id'), row)
  }
  const bookings = await mapBookingRows([...rowsById.values()])
  return bookings.sort((left, right) => right.createdAt.localeCompare(left.createdAt))
}

export interface CreateBookingInput {
  listingId: string
  buyerId?: string
  buyerName: string
  buyerEmail: string
  quantityKg: number
  pickupOrDeliveryNote?: string
}

export async function createBooking(input: CreateBookingInput): Promise<Booking> {
  const { data: authData, error: authError } = await supabase.auth.getUser()
  throwDatabaseError(authError)
  const buyerId = authData.user?.id
  if (!buyerId) throw new Error('Sign in before placing a pre-order.')
  if (input.buyerId && input.buyerId !== buyerId) {
    throw new Error('A booking can only be placed for the signed-in account.')
  }

  const listing = await getListingById(input.listingId)
  if (!listing) throw new Error('This harvest listing is no longer available.')
  if (!Number.isInteger(input.quantityKg) || input.quantityKg < 1 ||
      input.quantityKg > listing.availableKg) {
    throw new Error(`Quantity must be a whole number between 1 and ${listing.availableKg} kg.`)
  }
  const buyerName = input.buyerName.trim()
  const buyerEmail = input.buyerEmail.trim().toLowerCase()
  if (!buyerName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail)) {
    throw new Error('Enter a valid buyer name and email address.')
  }

  const { data: bookingId, error: createError } = await supabase.rpc('create_booking', {
    p_listing_id: listing.id,
    p_quantity_kg: input.quantityKg,
    p_buyer_name: buyerName,
    p_buyer_email: buyerEmail,
    p_pickup_or_delivery_note: input.pickupOrDeliveryNote?.trim() || null,
  })
  throwDatabaseError(createError)
  if (typeof bookingId !== 'string') throw new Error('The database did not return the saved booking ID.')

  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .eq('id', bookingId)
    .single()
  throwDatabaseError(error)
  if (!data) throw new Error('The booking was not returned after saving.')
  return mapBooking(data, listing)
}

export async function updateBookingStatus(
  bookingId: string,
  status: BookingStatus,
): Promise<Booking | null> {
  const { data: currentData, error: readError } = await supabase
    .from('bookings')
    .select('*')
    .eq('id', bookingId)
    .maybeSingle()
  throwDatabaseError(readError)
  if (!currentData) return null

  const currentRow = asRow(currentData)
  const listingId = text(currentRow, 'listing_id')
  const listing = await getListingById(listingId)
  if (!listing) throw new Error(`Harvest listing ${listingId} for this booking could not be found.`)
  const booking = mapBooking(currentRow, listing)
  if (booking.status === status) return booking
  if (booking.status === 'cancelled' || booking.status === 'completed') {
    throw new Error(`A ${booking.status} booking cannot be changed.`)
  }
  if (status === 'confirmed' && booking.status !== 'pending') {
    throw new Error('Only pending bookings can be confirmed.')
  }
  if (status === 'completed' && booking.status !== 'confirmed') {
    throw new Error('Only confirmed bookings can be completed.')
  }
  if (status === 'pending' && booking.status !== 'pending') {
    throw new Error('Confirmed or completed bookings cannot return to pending.')
  }

  if (status === 'cancelled') {
    const { data: cancelledId, error: cancelError } = await supabase.rpc('cancel_booking', {
      p_booking_id: bookingId,
    })
    throwDatabaseError(cancelError)
    if (cancelledId !== bookingId) throw new Error('The booking cancellation was not confirmed.')

    const { data: cancelledData, error: readError } = await supabase
      .from('bookings')
      .select('*')
      .eq('id', bookingId)
      .single()
    throwDatabaseError(readError)
    if (!cancelledData) throw new Error('The cancelled booking could not be reloaded.')
    return mapBooking(cancelledData, listing)
  }

  const { data: updatedData, error: updateError } = await supabase
    .from('bookings')
    .update({ status })
    .eq('id', bookingId)
    .eq('status', booking.status)
    .select('*')
    .maybeSingle()
  throwDatabaseError(updateError)
  if (!updatedData) throw new Error('This booking changed in another session. Refresh and try again.')
  return mapBooking(updatedData, listing)
}
