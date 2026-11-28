import React, { useState } from 'react';
import { AppRoute, Navbar } from '../components/Navbar';
import { AuthUser } from '../features/types';
import { getCurrentUser } from '../features/services/authService';
import { BookingStatus } from '../features/bookings/BookingStatus';

export const AppRouter: React.FC = () => {
  const [route, setRoute] = useState<AppRoute>('marketplace');
  const [user, setUser] = useState<AuthUser | null>(() => getCurrentUser());

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar
        currentRoute={route}
        onNavigate={setRoute}
        user={user}
        onUserChange={setUser}
      />

      <main className="mx-auto max-w-6xl px-4 py-6">
        {route === 'marketplace' && (
          <div className="rounded-lg border border-dashed border-gray-300 bg-white p-6">
            <h1 className="text-xl font-semibold text-gray-900">Marketplace</h1>
            <p className="mt-1 text-sm text-gray-600">
              Member 1&apos;s Marketplace screen mounts here.
            </p>
          </div>
        )}

        {route === 'farmer' && (
          <div className="rounded-lg border border-dashed border-gray-300 bg-white p-6">
            <h1 className="text-xl font-semibold text-gray-900">Farmer Dashboard</h1>
            <p className="mt-1 text-sm text-gray-600">
              Member 2&apos;s Farmer Dashboard mounts here.
            </p>
          </div>
        )}

        {route === 'voice' && (
          <div className="rounded-lg border border-dashed border-gray-300 bg-white p-6">
            <h1 className="text-xl font-semibold text-gray-900">Voice Listing</h1>
            <p className="mt-1 text-sm text-gray-600">
              Member 2&apos;s Voice Listing screen mounts here.
            </p>
          </div>
        )}

        {route === 'bookings' && (
          <div className="space-y-4">
            <h1 className="text-xl font-semibold text-gray-900">Bookings</h1>
            <BookingStatus
              buyerEmailFilter={user?.role === 'shopper' ? user.email : undefined}
              allowFarmerActions={user?.role === 'farmer'}
            />
          </div>
        )}
      </main>
    </div>
  );
};