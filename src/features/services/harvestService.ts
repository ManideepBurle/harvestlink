import { supabase } from './supabaseClient'
import type { Farmer, HarvestListing } from '../types'

type Row = Record<string, unknown>

interface ListingFarmer {
  id: string
  profileId: string
  name: string
  farmName: string
  location: string
}

function asRow(value: unknown): Row {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('The database returned an invalid record.')
  }
  return value as Row
}

function text(row: Row, key: string): string {
  const value = row[key]
  if (typeof value !== 'string') throw new Error(`The database returned an invalid field: ${key}.`)
  return value
}

function optionalText(row: Row, key: string): string | undefined {
  const value = row[key]
  if (value === null || value === undefined || value === '') return undefined
  if (typeof value !== 'string') throw new Error(`The database returned an invalid field: ${key}.`)
  return value
}

function numberValue(row: Row, key: string): number {
  const value = typeof row[key] === 'string' ? Number(row[key]) : row[key]
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`The database returned an invalid field: ${key}.`)
  }
  return value
}

function throwDatabaseError(error: { message: string } | null): void {
  if (error) throw new Error(error.message)
}

async function getListingFarmers(farmerIds: string[]): Promise<Map<string, ListingFarmer>> {
  const ids = [...new Set(farmerIds)]
  if (ids.length === 0) return new Map()

  const { data: farmerRows, error: farmersError } = await supabase
    .from('farmers')
    .select('id, profile_id, farm_name, location')
    .in('id', ids)
  throwDatabaseError(farmersError)
  if (!farmerRows) throw new Error('Unable to load listing farmers.')

  const rows = farmerRows.map(asRow)
  const profileIds = [...new Set(rows.map((row) => text(row, 'profile_id')))]
  const { data: profiles, error: profilesError } = await supabase
    .from('farmer_public_profiles')
    .select('id, full_name')
    .in('id', profileIds)
  throwDatabaseError(profilesError)
  if (!profiles) throw new Error('Unable to load farmer profiles.')

  const names = new Map<string, string>(profiles.map((profile) => {
    const row = asRow(profile)
    return [text(row, 'id'), text(row, 'full_name')]
  }))

  return new Map(rows.map((row) => {
    const profileId = text(row, 'profile_id')
    const name = names.get(profileId)
    if (!name) throw new Error(`Farmer profile ${profileId} is missing.`)
    return [text(row, 'id'), {
      id: text(row, 'id'),
      profileId,
      name,
      farmName: text(row, 'farm_name'),
      location: text(row, 'location'),
    }]
  }))
}

function mapListing(value: unknown, farmer: ListingFarmer): HarvestListing {
  const row = asRow(value)
  return {
    id: text(row, 'id'),
    farmerId: farmer.profileId,
    farmerName: farmer.name,
    farmName: farmer.farmName,
    location: farmer.location,
    cropName: text(row, 'crop_name'),
    category: optionalText(row, 'category'),
    yieldKg: numberValue(row, 'yield_kg'),
    availableKg: numberValue(row, 'available_kg'),
    pricePerKg: numberValue(row, 'price_per_kg'),
    harvestDate: text(row, 'harvest_date'),
    photoUrl: optionalText(row, 'photo_url'),
    notes: optionalText(row, 'notes'),
  }
}

async function getListingWithFarmer(id: string): Promise<{ listing: HarvestListing; farmer: ListingFarmer } | undefined> {
  const { data, error } = await supabase
    .from('harvest_listings')
    .select('*')
    .eq('id', id)
    .maybeSingle()
  throwDatabaseError(error)
  if (!data) return undefined

  const row = asRow(data)
  const farmerId = text(row, 'farmer_id')
  const farmers = await getListingFarmers([farmerId])
  const farmer = farmers.get(farmerId)
  if (!farmer) throw new Error(`Farmer ${farmerId} for this harvest could not be found.`)
  return { listing: mapListing(row, farmer), farmer }
}

export async function getListings(): Promise<HarvestListing[]> {
  const { data, error } = await supabase
    .from('harvest_listings')
    .select('*')
    .order('harvest_date', { ascending: true })
  throwDatabaseError(error)
  if (!data) throw new Error('Unable to load harvest listings.')

  const rows = data.map(asRow)
  const farmers = await getListingFarmers(rows.map((row) => text(row, 'farmer_id')))
  return rows.map((row) => {
    const farmerId = text(row, 'farmer_id')
    const farmer = farmers.get(farmerId)
    if (!farmer) throw new Error(`Farmer ${farmerId} for a harvest could not be found.`)
    return mapListing(row, farmer)
  })
}

export async function getListingById(id: string): Promise<HarvestListing | undefined> {
  return (await getListingWithFarmer(id))?.listing
}

export async function getFarmers(): Promise<Farmer[]> {
  const { data: farmerRows, error: farmersError } = await supabase
    .from('farmers')
    .select('id, profile_id, farm_name, location, bio, avatar_url, land_photo_urls, rating')
  throwDatabaseError(farmersError)
  if (!farmerRows) throw new Error('Unable to load farmers.')

  const rows = farmerRows.map(asRow)
  if (rows.length === 0) return []

  const profileIds = [...new Set(rows.map((row) => text(row, 'profile_id')))]
  const { data: profiles, error: profilesError } = await supabase
    .from('farmer_public_profiles')
    .select('id, full_name')
    .in('id', profileIds)
  throwDatabaseError(profilesError)
  if (!profiles) throw new Error('Unable to load farmer profiles.')

  const names = new Map<string, string>(profiles.map((profile) => {
    const row = asRow(profile)
    return [text(row, 'id'), text(row, 'full_name')]
  }))

  return rows.map((row) => {
    const profileId = text(row, 'profile_id')
    const name = names.get(profileId)
    if (!name) throw new Error(`Farmer profile ${profileId} is missing.`)

    const rawPhotos = row.land_photo_urls
    let landPhotoUrls: string[] = []
    if (rawPhotos !== null && rawPhotos !== undefined) {
      if (!Array.isArray(rawPhotos) || !rawPhotos.every((url): url is string => typeof url === 'string')) {
        throw new Error(`Farmer ${profileId} has invalid photo URLs.`)
      }
      landPhotoUrls = rawPhotos
    }

    return {
      id: profileId,
      name,
      farmName: text(row, 'farm_name'),
      location: text(row, 'location'),
      bio: text(row, 'bio'),
      avatarUrl: optionalText(row, 'avatar_url'),
      landPhotoUrls,
      rating: row.rating === null || row.rating === undefined ? undefined : numberValue(row, 'rating'),
    }
  })
}

export async function getFarmerById(id: string): Promise<Farmer | undefined> {
  const { data: farmer, error: farmerError } = await supabase
    .from('farmers')
    .select('id, profile_id, farm_name, location, bio, avatar_url, land_photo_urls, rating')
    .eq('profile_id', id)
    .maybeSingle()
  throwDatabaseError(farmerError)
  if (!farmer) return undefined

  const row = asRow(farmer)
  const profileId = text(row, 'profile_id')
  const { data: profile, error: profileError } = await supabase
    .from('farmer_public_profiles')
    .select('id, full_name')
    .eq('id', profileId)
    .single()
  throwDatabaseError(profileError)
  if (!profile) throw new Error(`Farmer profile ${profileId} is missing.`)

  const rawPhotos = row.land_photo_urls
  let landPhotoUrls: string[] = []
  if (rawPhotos !== null && rawPhotos !== undefined) {
    if (!Array.isArray(rawPhotos) || !rawPhotos.every((url): url is string => typeof url === 'string')) {
      throw new Error(`Farmer ${profileId} has invalid photo URLs.`)
    }
    landPhotoUrls = rawPhotos
  }
  return {
    id: profileId,
    name: text(asRow(profile), 'full_name'),
    farmName: text(row, 'farm_name'),
    location: text(row, 'location'),
    bio: text(row, 'bio'),
    avatarUrl: optionalText(row, 'avatar_url'),
    landPhotoUrls,
    rating: row.rating === null || row.rating === undefined ? undefined : numberValue(row, 'rating'),
  }
}

export async function getListingsByFarmer(farmerId: string): Promise<HarvestListing[]> {
  const { data: farmer, error: farmerError } = await supabase
    .from('farmers')
    .select('id')
    .eq('profile_id', farmerId)
    .maybeSingle()
  throwDatabaseError(farmerError)
  if (!farmer) return []

  const farmId = text(asRow(farmer), 'id')
  const { data, error } = await supabase
    .from('harvest_listings')
    .select('*')
    .eq('farmer_id', farmId)
    .order('harvest_date', { ascending: true })
  throwDatabaseError(error)
  if (!data) throw new Error('Unable to load this farmer’s harvest listings.')

  const rows = data.map(asRow)
  const farmers = await getListingFarmers([farmId])
  const listingFarmer = farmers.get(farmId)
  if (!listingFarmer) throw new Error(`Farmer ${farmerId} could not be found.`)
  return rows.map((row) => mapListing(row, listingFarmer))
}

function getValidatedHarvestDate(value: string): Date {
  const harvestDate = new Date(value)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const lastAllowedDate = new Date(today)
  lastAllowedDate.setDate(lastAllowedDate.getDate() + 7)

  if (!Number.isFinite(harvestDate.getTime()) || harvestDate < today || harvestDate > lastAllowedDate) {
    throw new Error('Harvest date must be within the next seven days.')
  }
  return harvestDate
}

export async function updateListing(
  listingId: string,
  farmerId: string,
  updates: Partial<Omit<HarvestListing, 'id' | 'farmerId'>>,
): Promise<HarvestListing> {
  const existing = await getListingWithFarmer(listingId)
  if (!existing || existing.farmer.profileId !== farmerId) {
    throw new Error('Harvest listing not found or access denied.')
  }

  const updated = { ...existing.listing, ...updates }
  if (!updated.cropName.trim() || !updated.farmerName.trim() ||
      !updated.farmName.trim() || !updated.location.trim()) {
    throw new Error('Crop, farmer, farm name, and location are required.')
  }
  if (!Number.isFinite(updated.yieldKg) || updated.yieldKg <= 0 ||
      !Number.isFinite(updated.availableKg) || updated.availableKg < 0 ||
      updated.availableKg > updated.yieldKg ||
      !Number.isFinite(updated.pricePerKg) || updated.pricePerKg <= 0) {
    throw new Error('Check your yield, available quantity, and price.')
  }

  const harvestDate = getValidatedHarvestDate(updated.harvestDate)
  const { data, error } = await supabase
    .from('harvest_listings')
    .update({
      crop_name: updated.cropName.trim(),
      category: updated.category ?? null,
      yield_kg: updated.yieldKg,
      available_kg: updated.availableKg,
      price_per_kg: updated.pricePerKg,
      harvest_date: harvestDate.toISOString(),
      photo_url: updated.photoUrl ?? null,
      notes: updated.notes?.trim() || null,
    })
    .eq('id', listingId)
    .select('*')
    .maybeSingle()
  throwDatabaseError(error)
  if (!data) throw new Error('Harvest listing not found or access denied.')

  let listingFarmer = existing.farmer
  if (updated.location.trim() !== existing.farmer.location) {
    const location = updated.location.trim()
    const { error: locationError } = await supabase
      .from('farmers')
      .update({ location })
      .eq('id', existing.farmer.id)
      .eq('profile_id', farmerId)
    throwDatabaseError(locationError)
    listingFarmer = { ...existing.farmer, location }
  }

  return mapListing(data, listingFarmer)
}

export async function restoreListing(
  listing: HarvestListing,
  farmerId: string,
): Promise<HarvestListing> {
  if (listing.farmerId !== farmerId) {
    throw new Error('You cannot restore another farmer’s listing.')
  }
  return addListing(listing)
}

export async function deleteListing(listingId: string, farmerId: string): Promise<void> {
  const { data, error: authError } = await supabase.auth.getUser()
  throwDatabaseError(authError)
  if (data.user?.id !== farmerId) {
    throw new Error('You cannot delete another farmer’s listing.')
  }

  const { error } = await supabase.rpc('delete_listing', {
    p_listing_id: listingId,
  })
  throwDatabaseError(error)
}

export async function addListing(
  input: Omit<HarvestListing, 'id' | 'availableKg'> & {
    id?: string
    availableKg?: number
  },
): Promise<HarvestListing> {
  if (!input.cropName.trim() || !input.farmerId.trim() || !input.farmerName.trim() ||
      !input.farmName.trim() || !input.location.trim()) {
    throw new Error('Crop, farmer, farm name, and location are required to publish a listing.')
  }
  if (!Number.isInteger(input.yieldKg) || input.yieldKg <= 0 ||
      !Number.isFinite(input.pricePerKg) || input.pricePerKg <= 0) {
    throw new Error('Yield must be a whole number and price must be greater than zero.')
  }
  if (input.availableKg !== undefined &&
      (!Number.isFinite(input.availableKg) || input.availableKg < 0 || input.availableKg > input.yieldKg)) {
    throw new Error('Available quantity must be between zero and the total yield.')
  }

  const harvestDate = getValidatedHarvestDate(input.harvestDate)

  const { data: farmerData, error: farmerError } = await supabase
    .from('farmers')
    .select('id, location')
    .eq('profile_id', input.farmerId)
    .single()
  throwDatabaseError(farmerError)
  if (!farmerData) throw new Error('Create a farmer profile before publishing a listing.')
  const farmer = asRow(farmerData)
  const farmId = text(farmer, 'id')
  const currentLocation = text(farmer, 'location')
  const newLocation = input.location.trim()
  if (newLocation !== currentLocation) {
    const { error: locationError } = await supabase
      .from('farmers')
      .update({ location: newLocation })
      .eq('id', farmId)
    throwDatabaseError(locationError)
  }

  const payload = {
    ...(input.id ? { id: input.id } : {}),
    farmer_id: farmId,
    crop_name: input.cropName.trim(),
    category: input.category ?? null,
    yield_kg: input.yieldKg,
    available_kg: input.availableKg ?? input.yieldKg,
    price_per_kg: input.pricePerKg,
    harvest_date: harvestDate.toISOString(),
    photo_url: input.photoUrl ?? null,
    notes: input.notes?.trim() || null,
  }
  const { data, error } = await supabase
    .from('harvest_listings')
    .insert(payload)
    .select('*')
    .single()
  throwDatabaseError(error)
  if (!data) throw new Error('The harvest listing was not returned after saving.')

  const savedFarmer = await getListingFarmers([farmId])
  const listingFarmer = savedFarmer.get(farmId)
  if (!listingFarmer) throw new Error('The farmer profile for this listing could not be loaded.')
  return mapListing(data, listingFarmer)
}
