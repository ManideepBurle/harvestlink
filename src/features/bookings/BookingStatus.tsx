import React, { useState } from 'react';
import { Booking, BookingStatus as StatusType } from '../types';
import { getBookings, updateBookingStatus } from '../services/bookingService';

interface BookingStatusProps {
  bookings?: Booking[];
  farmerIdFilter?: string;
  buyerEmailFilter?: string;
  allowFarmerActions?: boolean;
}

export const BookingStatus: React.FC<BookingStatusProps> = ({
  bookings: externalBookings,
  farmerIdFilter,
  buyerEmailFilter,
  allowFarmerActions = false,
}) => {
  const [localBookings, setLocalBookings] = useState<Booking[]>(() => getBookings());
  const list = externalBookings ?? localBookings;

  const filtered = list.filter((b) => {
    if (farmerIdFilter && b.farmerId !== farmerIdFilter) return false;
    if (buyerEmailFilter && b.buyerEmail.toLowerCase() !== buyerEmailFilter.toLowerCase()) {
      return false;
    }
    return true;
  });

  const handleStatusChange = (id: string, status: StatusType) => {
    updateBookingStatus(id, status);
    setLocalBookings(getBookings());
  };

  if (filtered.length === 0) {
    return <p className="text-sm text-gray-500">No bookings found yet.</p>;
  }

  return (
    <div className="space-y-3">
      {filtered.map((booking) => (
        <div
          key={booking.id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white p-4"
        >
          <div>
            <p className="font-semibold text-gray-900">
              {booking.cropName} — {booking.quantityKg} kg (₹{booking.totalPrice})
            </p>
            <p className="text-xs text-gray-600">
              Buyer: {booking.buyerName} ({booking.buyerEmail}) • Farmer: {booking.farmerName}
            </p>
            {booking.pickupOrDeliveryNote && (
              <p className="mt-1 text-xs text-gray-500">Note: {booking.pickupOrDeliveryNote}</p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium uppercase text-gray-800">
              {booking.status}
            </span>

            {allowFarmerActions && booking.status === 'pending' && (
              <button
                type="button"
                onClick={() => handleStatusChange(booking.id, 'confirmed')}
                className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
              >
                Confirm
              </button>
            )}

            {booking.status !== 'cancelled' && booking.status !== 'completed' && (
              <button
                type="button"
                onClick={() => handleStatusChange(booking.id, 'cancelled')}
                className="rounded border border-gray-300 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};