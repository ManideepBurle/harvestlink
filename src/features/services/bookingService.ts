import { MOCK_BOOKINGS } from '../data/mockData';
import { Booking, BookingStatus } from '../types';
import { decreaseListingQuantity } from './harvestService';

const BOOKINGS_KEY = 'harvestlink_bookings_v1';

function seedAndReadBookings(): Booking[] {
  const raw = localStorage.getItem(BOOKINGS_KEY);
  if (!raw) {
    localStorage.setItem(BOOKINGS_KEY, JSON.stringify(MOCK_BOOKINGS));
    return [...MOCK_BOOKINGS];
  }
  try {
    return JSON.parse(raw) as Booking[];
  } catch {
    return [...MOCK_BOOKINGS];
  }
}

function writeBookings(bookings: Booking[]): void {
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(bookings));
}

export function getBookings(): Booking[] {
  return seedAndReadBookings();
}

export interface CreateBookingInput {
  listingId: string;
  cropName: string;
  farmerId: string;
  farmerName: string;
  buyerId?: string;
  buyerName: string;
  buyerEmail: string;
  quantityKg: number;
  pricePerKg: number;
  pickupOrDeliveryNote?: string;
}

export function createBooking(input: CreateBookingInput): Booking {
  const current = seedAndReadBookings();
  const booking: Booking = {
    id: `booking-${Date.now()}`,
    listingId: input.listingId,
    cropName: input.cropName,
    farmerId: input.farmerId,
    farmerName: input.farmerName,
    buyerId: input.buyerId ?? `buyer-${Date.now()}`,
    buyerName: input.buyerName,
    buyerEmail: input.buyerEmail,
    quantityKg: input.quantityKg,
    totalPrice: Number((input.quantityKg * input.pricePerKg).toFixed(2)),
    status: 'pending',
    createdAt: new Date().toISOString(),
    pickupOrDeliveryNote: input.pickupOrDeliveryNote,
  };

  const updated = [booking, ...current];
  writeBookings(updated);
  decreaseListingQuantity(input.listingId, input.quantityKg);
  return booking;
}

export function updateBookingStatus(bookingId: string, status: BookingStatus): Booking | null {
  const current = seedAndReadBookings();
  let updatedBooking: Booking | null = null;

  const next = current.map((b) => {
    if (b.id !== bookingId) return b;
    updatedBooking = { ...b, status };
    return updatedBooking;
  });

  writeBookings(next);
  return updatedBooking;
}