import { MOCK_FARMERS, MOCK_LISTINGS } from '../data/mockData';
import { Farmer, HarvestListing } from '../types';

const LISTINGS_KEY = 'harvestlink_listings_v1';

function seedAndReadListings(): HarvestListing[] {
  const raw = localStorage.getItem(LISTINGS_KEY);
  if (!raw) {
    localStorage.setItem(LISTINGS_KEY, JSON.stringify(MOCK_LISTINGS));
    return [...MOCK_LISTINGS];
  }
  try {
    return JSON.parse(raw) as HarvestListing[];
  } catch {
    return [...MOCK_LISTINGS];
  }
}

function writeListings(listings: HarvestListing[]): void {
  localStorage.setItem(LISTINGS_KEY, JSON.stringify(listings));
}

export function getListings(): HarvestListing[] {
  return seedAndReadListings();
}

export function getListingById(id: string): HarvestListing | undefined {
  return seedAndReadListings().find((item) => item.id === id);
}

export function getFarmers(): Farmer[] {
  return [...MOCK_FARMERS];
}

export function addListing(
  newListing: Omit<HarvestListing, 'id'> & { id?: string }
): HarvestListing {
  const current = seedAndReadListings();
  const created: HarvestListing = {
    ...newListing,
    id: newListing.id ?? `listing-${Date.now()}`,
    availableKg: newListing.availableKg ?? newListing.yieldKg,
  };
  const updated = [created, ...current];
  writeListings(updated);
  return created;
}

export function decreaseListingQuantity(listingId: string, qtyKg: number): HarvestListing | null {
  const current = seedAndReadListings();
  let updatedItem: HarvestListing | null = null;

  const next = current.map((item) => {
    if (item.id !== listingId) return item;
    const nextAvailable = Math.max(0, item.availableKg - qtyKg);
    updatedItem = { ...item, availableKg: nextAvailable };
    return updatedItem;
  });

  writeListings(next);
  return updatedItem;
}