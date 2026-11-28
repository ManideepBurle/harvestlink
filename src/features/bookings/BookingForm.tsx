import React, { useEffect, useState } from 'react';
import { Booking, HarvestListing } from '../types';
import { createBooking } from '../services/bookingService';
import { getCurrentUser } from '../services/authService';

interface BookingFormProps {
  listing: HarvestListing;
  onBookingCreated?: (booking: Booking) => void;
}

export const BookingForm: React.FC<BookingFormProps> = ({ listing, onBookingCreated }) => {
  const currentUser = getCurrentUser();

  const [buyerName, setBuyerName] = useState(currentUser?.name ?? '');
  const [buyerEmail, setBuyerEmail] = useState(currentUser?.email ?? '');
  const [quantityKg, setQuantityKg] = useState<number>(Math.min(5, listing.availableKg || 1));
  const [note, setNote] = useState('');
  const [submittedBooking, setSubmittedBooking] = useState<Booking | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser) {
      setBuyerName((prev) => prev || currentUser.name);
      setBuyerEmail((prev) => prev || currentUser.email);
    }
  }, [currentUser]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!buyerName.trim() || !buyerEmail.trim()) {
      setError('Please enter your name and email.');
      return;
    }
    if (quantityKg <= 0 || quantityKg > listing.availableKg) {
      setError(`Quantity must be between 1 and ${listing.availableKg} kg.`);
      return;
    }

    const created = createBooking({
      listingId: listing.id,
      cropName: listing.cropName,
      farmerId: listing.farmerId,
      farmerName: listing.farmerName,
      buyerId: currentUser?.id,
      buyerName: buyerName.trim(),
      buyerEmail: buyerEmail.trim(),
      quantityKg,
      pricePerKg: listing.pricePerKg,
      pickupOrDeliveryNote: note.trim() || undefined,
    });

    setSubmittedBooking(created);
    onBookingCreated?.(created);
  };

  const estimatedTotal = (quantityKg || 0) * listing.pricePerKg;

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-gray-200 bg-white p-4">
      <h3 className="text-base font-semibold text-gray-900">
        Pre-Order {listing.cropName} (₹{listing.pricePerKg}/kg)
      </h3>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {submittedBooking && (
        <p className="rounded bg-green-50 p-2 text-sm text-green-800">
          Booking #{submittedBooking.id} placed for {submittedBooking.quantityKg} kg!
        </p>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700">Your Name</label>
        <input
          type="text"
          value={buyerName}
          onChange={(e) => setBuyerName(e.target.value)}
          required
          className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Email</label>
        <input
          type="email"
          value={buyerEmail}
          onChange={(e) => setBuyerEmail(e.target.value)}
          required
          className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">
          Quantity (kg) — Available: {listing.availableKg} kg
        </label>
        <input
          type="number"
          min={1}
          max={listing.availableKg}
          value={quantityKg}
          onChange={(e) => setQuantityKg(Number(e.target.value))}
          required
          className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Pickup / Delivery Note</label>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Optional instructions"
          className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm"
        />
      </div>

      <div className="flex items-center justify-between pt-2">
        <span className="text-sm font-medium text-gray-800">Total: ₹{estimatedTotal}</span>
        <button
          type="submit"
          disabled={listing.availableKg <= 0}
          className="rounded bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          Confirm Pre-Order
        </button>
      </div>
    </form>
  );
};