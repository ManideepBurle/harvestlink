import type { Booking, Farmer, HarvestListing } from '../types';

const daysFromNow = (days: number): string => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString();
};

export const MOCK_FARMERS: Farmer[] = [
  {
    id: 'farmer-1',
    name: 'Ramesh Reddy',
    farmName: 'Green Valley Organics',
    location: 'Chevella, Telangana',
    bio: 'Growing heirloom vegetables and seasonal greens using drip irrigation and compost.',
    landPhotoUrls: [
      'https://images.unsplash.com/photo-1500937355599-246da7fe4d78?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=800&q=80',
    ],
    rating: 4.8,
  },
  {
    id: 'farmer-2',
    name: 'Kavitha Rao',
    farmName: 'Deccan Sun Orchard',
    location: 'Shadnagar, Telangana',
    bio: 'Family-run farm focused on sweet corn, okra, and chemical-free produce.',
    landPhotoUrls: [
      'https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=800&q=80',
    ],
    rating: 4.9,
  },
];

export const MOCK_LISTINGS: HarvestListing[] = [
  {
    id: 'listing-1',
    farmerId: 'farmer-1',
    farmerName: 'Ramesh Reddy',
    farmName: 'Green Valley Organics',
    location: 'Chevella, Telangana',
    cropName: 'Desi Tomatoes',
    category: 'Vegetables',
    yieldKg: 250,
    availableKg: 230,
    pricePerKg: 35,
    harvestDate: daysFromNow(3),
    photoUrl:
      'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80',
    notes: 'Vine-ripened, packed in crates on harvest morning.',
  },
  {
    id: 'listing-2',
    farmerId: 'farmer-2',
    farmerName: 'Kavitha Rao',
    farmName: 'Deccan Sun Orchard',
    location: 'Shadnagar, Telangana',
    cropName: 'Sweet Corn',
    category: 'Grains & Corn',
    yieldKg: 400,
    availableKg: 400,
    pricePerKg: 28,
    harvestDate: daysFromNow(5),
    photoUrl:
      'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=800&q=80',
    notes: 'Tender cobs harvested before sunrise.',
  },
];

export const MOCK_BOOKINGS: Booking[] = [
  {
    id: 'booking-1',
    listingId: 'listing-1',
    cropName: 'Desi Tomatoes',
    farmerId: 'farmer-1',
    farmerName: 'Ramesh Reddy',
    buyerId: 'user-demo-shopper',
    buyerName: 'Ananya Sharma',
    buyerEmail: 'ananya@example.com',
    quantityKg: 20,
    totalPrice: 700,
    status: 'confirmed',
    createdAt: new Date().toISOString(),
    pickupOrDeliveryNote: 'Morning pickup preferred',
  },
];