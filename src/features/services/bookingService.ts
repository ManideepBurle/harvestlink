import { MOCK_BOOKINGS } from '../data/mockData'
import type { Booking, BookingStatus } from '../types'
import { adjustListingQuantity, getListingById } from './harvestService'

const BOOKINGS_KEY = 'harvestlink_bookings_v1'

function readBookings(): Booking[] {
  const raw = localStorage.getItem(BOOKINGS_KEY)
  if (raw === null) {
    writeBookings(MOCK_BOOKINGS)
    return [...MOCK_BOOKINGS]
  }
  const bookings: unknown = JSON.parse(raw)
  if (!Array.isArray(bookings)) {
    throw new Error('Saved bookings are invalid. Clear the HarvestLink booking data and try again.')
  }
  return bookings as Booking[]
}

function writeBookings(bookings: Booking[]): void {
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(bookings))
}

function createBookingId(): string {
  const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
  return `booking-${id}`
}

export function getBookings(): Booking[] {
  return readBookings()
}

export interface CreateBookingInput {
  listingId: string
  buyerId?: string
  buyerName: string
  buyerEmail: string
  quantityKg: number
  pickupOrDeliveryNote?: string
}

export function createBooking(input: CreateBookingInput): Booking {
  const listing = getListingById(input.listingId)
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

  const bookings = readBookings()
  const booking: Booking = {
    id: createBookingId(),
    listingId: listing.id,
    cropName: listing.cropName,
    farmerId: listing.farmerId,
    farmerName: listing.farmerName,
    buyerId: input.buyerId ?? createBookingId(),
    buyerName,
    buyerEmail,
    quantityKg: input.quantityKg,
    totalPrice: Number((input.quantityKg * listing.pricePerKg).toFixed(2)),
    status: 'pending',
    createdAt: new Date().toISOString(),
    pickupOrDeliveryNote: input.pickupOrDeliveryNote?.trim() || undefined,
  }

  adjustListingQuantity(listing.id, -input.quantityKg)
  writeBookings([booking, ...bookings])
  return booking
}

export function updateBookingStatus(
  bookingId: string,
  status: BookingStatus,
): Booking | null {
  const bookings = readBookings()
  const booking = bookings.find((item) => item.id === bookingId)
  if (!booking) return null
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

  if (status === 'cancelled') {
    adjustListingQuantity(booking.listingId, booking.quantityKg)
  }
  const updatedBooking = { ...booking, status }
  writeBookings(bookings.map((item) => item.id === bookingId ? updatedBooking : item))
  return updatedBooking
}
