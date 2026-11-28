import { MOCK_FARMERS, MOCK_LISTINGS } from '../data/mockData'
import type { Farmer, HarvestListing } from '../types'

const LISTINGS_KEY = 'harvestlink_listings_v1'

function readListings(): HarvestListing[] {
  const raw = localStorage.getItem(LISTINGS_KEY)
  if (raw === null) {
    writeListings(MOCK_LISTINGS)
    return [...MOCK_LISTINGS]
  }

  const listings: unknown = JSON.parse(raw)
  if (!Array.isArray(listings)) {
    throw new Error('Saved harvest listings are invalid. Clear the HarvestLink listing data and try again.')
  }
  return listings as HarvestListing[]
}

function writeListings(listings: HarvestListing[]): void {
  localStorage.setItem(LISTINGS_KEY, JSON.stringify(listings))
}

function createListingId(): string {
  const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
  return `listing-${id}`
}

export function getListings(): HarvestListing[] {
  return readListings()
}

export function getListingById(id: string): HarvestListing | undefined {
  return readListings().find((listing) => listing.id === id)
}

export function getFarmers(): Farmer[] {
  const savedFarmers = readListings().reduce<Farmer[]>((farmers, listing) => {
    if (!farmers.some((farmer) => farmer.id === listing.farmerId)) {
      const existing = MOCK_FARMERS.find((farmer) => farmer.id === listing.farmerId)
      farmers.push(existing ?? {
        id: listing.farmerId,
        name: listing.farmerName,
        farmName: listing.farmName,
        location: listing.location,
        bio: '',
        landPhotoUrls: [],
      })
    }
    return farmers
  }, [])
  return savedFarmers
}

export function getFarmerById(id: string): Farmer | undefined {
  return getFarmers().find((farmer) => farmer.id === id)
}

export function getListingsByFarmer(farmerId: string): HarvestListing[] {
  return readListings().filter((listing) => listing.farmerId === farmerId)
}

export function updateListing(
  listingId: string,
  farmerId: string,
  updates: Partial<Omit<HarvestListing, 'id' | 'farmerId'>>,
): HarvestListing {
  const listings = readListings()

  const existing = listings.find(
    (item) => item.id === listingId && item.farmerId === farmerId,
  )

  if (!existing) {
    throw new Error('Harvest listing not found or access denied.')
  }

  const updated: HarvestListing = {
    ...existing,
    ...updates,
    id: existing.id,
    farmerId: existing.farmerId,
  }

  if (
    !updated.cropName.trim() ||
    !updated.farmerName.trim() ||
    !updated.farmName.trim() ||
    !updated.location.trim()
  ) {
    throw new Error('Crop, farmer, farm name, and location are required.')
  }

  if (
    !Number.isFinite(updated.yieldKg) ||
    updated.yieldKg <= 0 ||
    !Number.isFinite(updated.availableKg) ||
    updated.availableKg < 0 ||
    updated.availableKg > updated.yieldKg ||
    !Number.isFinite(updated.pricePerKg) ||
    updated.pricePerKg <= 0
  ) {
    throw new Error('Check your yield, available quantity, and price.')
  }

  const harvestDate = new Date(updated.harvestDate)
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const lastAllowedDate = new Date(today)
  lastAllowedDate.setDate(lastAllowedDate.getDate() + 7)

  if (
    !Number.isFinite(harvestDate.getTime()) ||
    harvestDate < today ||
    harvestDate > lastAllowedDate
  ) {
    throw new Error('Harvest date must be within the next seven days.')
  }

  writeListings(
    listings.map((item) =>
      item.id === listingId ? updated : item,
    ),
  )

  return updated
}

export function restoreListing(
  listing: HarvestListing,
  farmerId: string,
): HarvestListing {
  if (listing.farmerId !== farmerId) {
    throw new Error('You cannot restore another farmer’s listing.')
  }

  const listings = readListings()

  if (listings.some((item) => item.id === listing.id)) {
    throw new Error('This harvest listing already exists.')
  }

  writeListings([listing, ...listings])

  return listing
}

export function deleteListing(listingId: string, farmerId: string): void {
  const listings = readListings()

  const listing = listings.find(
    (item) => item.id === listingId && item.farmerId === farmerId,
  )

  if (!listing) {
    throw new Error('Harvest listing not found or you do not have permission to delete it.')
  }

  const updatedListings = listings.filter(
    (item) => item.id !== listingId,
  )

  writeListings(updatedListings)
}

export function addListing(
  input: Omit<HarvestListing, 'id' | 'availableKg'> & {
    id?: string
    availableKg?: number
  },
): HarvestListing {
  if (!input.cropName.trim() || !input.farmerId.trim() || !input.farmerName.trim() ||
      !input.farmName.trim() || !input.location.trim()) {
    throw new Error('Crop, farmer, farm name, and location are required to publish a listing.')
  }
  if (!Number.isFinite(input.yieldKg) || input.yieldKg <= 0 ||
      !Number.isFinite(input.pricePerKg) || input.pricePerKg <= 0) {
    throw new Error('Yield and price must be greater than zero.')
  }
  if (input.availableKg !== undefined &&
      (!Number.isFinite(input.availableKg) || input.availableKg < 0 || input.availableKg > input.yieldKg)) {
    throw new Error('Available quantity must be between zero and the total yield.')
  }
  const harvestDate = new Date(input.harvestDate)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const lastAllowedDate = new Date(today)
  lastAllowedDate.setDate(lastAllowedDate.getDate() + 7)
  if (!Number.isFinite(harvestDate.getTime()) || harvestDate < today || harvestDate > lastAllowedDate) {
    throw new Error('Harvest date must be within the next seven days.')
  }

  const listings = readListings()
  const listing: HarvestListing = {
    ...input,
    id: input.id ?? createListingId(),
    availableKg: input.availableKg ?? input.yieldKg,
  }
  writeListings([listing, ...listings])
  return listing
}

export function adjustListingQuantity(listingId: string, deltaKg: number): HarvestListing {
  if (!Number.isInteger(deltaKg) || deltaKg === 0) {
    throw new Error('Inventory adjustment must be a non-zero number.')
  }
  const listings = readListings()
  const listing = listings.find((item) => item.id === listingId)
  if (!listing) throw new Error('Harvest listing not found.')

  const availableKg = listing.availableKg + deltaKg
  if (availableKg < 0 || availableKg > listing.yieldKg) {
    throw new Error('The requested quantity exceeds the available harvest.')
  }

  const updated = { ...listing, availableKg }
  writeListings(listings.map((item) => item.id === listingId ? updated : item))
  return updated
}
