export type UserRole = 'shopper' | 'farmer';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  location?: string;
  farmName?: string;
}

export interface Farmer {
  id: string;
  name: string;
  farmName: string;
  location: string;
  bio: string;
  avatarUrl?: string;
  landPhotoUrls: string[];
  rating?: number;
}

export interface HarvestListing {
  id: string;
  farmerId: string;
  farmerName: string;
  farmName: string;
  location: string;
  cropName: string;
  category?: string;
  yieldKg: number;
  availableKg: number;
  pricePerKg: number;
  harvestDate: string; // ISO date string within 7 days
  photoUrl?: string;
  notes?: string;
}

export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface Booking {
  id: string;
  listingId: string;
  cropName: string;
  farmerId: string;
  farmerName: string;
  buyerId: string;
  buyerName: string;
  buyerEmail: string;
  quantityKg: number;
  totalPrice: number;
  status: BookingStatus;
  createdAt: string;
  pickupOrDeliveryNote?: string;
}