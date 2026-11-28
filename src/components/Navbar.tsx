import React, { useState } from 'react';
import { AuthUser, UserRole } from '../features/types';
import { getCurrentUser, loginUser, logoutUser, updateUserDetails } from '../features/services/authService';

export type AppRoute = 'marketplace' | 'farmer' | 'voice' | 'bookings';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  user?: AuthUser | null;
  onUserChange?: (user: AuthUser | null) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRoute,
  onNavigate,
  user: externalUser,
  onUserChange,
}) => {
  const [internalUser, setInternalUser] = useState<AuthUser | null>(() => getCurrentUser());
  const activeUser = externalUser !== undefined ? externalUser : internalUser;

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [name, setName] = useState(activeUser?.name ?? '');
  const [email, setEmail] = useState(activeUser?.email ?? '');
  const [role, setRole] = useState<UserRole>(activeUser?.role ?? 'shopper');
  const [phone, setPhone] = useState(activeUser?.phone ?? '');
  const [location, setLocation] = useState(activeUser?.location ?? '');

  const syncUser = (next: AuthUser | null) => {
    setInternalUser(next);
    onUserChange?.(next);
  };

  const handleSaveLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const saved = activeUser
      ? updateUserDetails({ name, email, role, phone, location })
      : loginUser({ name, email, role, phone, location });
    syncUser(saved);
    setShowAuthModal(false);
  };

  const handleLogout = () => {
    logoutUser();
    syncUser(null);
    setName('');
    setEmail('');
    setPhone('');
    setLocation('');
    setShowAuthModal(false);
  };

  const navItems: { id: AppRoute; label: string }[] = [
    { id: 'marketplace', label: 'Marketplace' },
    { id: 'farmer', label: 'Farmer Dashboard' },
    { id: 'voice', label: 'Voice Listing' },
    { id: 'bookings', label: 'Bookings' },
  ];

  return (
    <>
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3">
          <button
            type="button"
            onClick={() => onNavigate('marketplace')}
            className="text-lg font-bold text-emerald-700"
          >
            HarvestLink
          </button>

          <nav className="flex items-center gap-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`rounded px-3 py-1.5 text-sm font-medium ${
                  currentRoute === item.id
                    ? 'bg-emerald-600 text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {activeUser ? (
              <button
                type="button"
                onClick={() => {
                  setName(activeUser.name);
                  setEmail(activeUser.email);
                  setRole(activeUser.role);
                  setPhone(activeUser.phone ?? '');
                  setLocation(activeUser.location ?? '');
                  setShowAuthModal(true);
                }}
                className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
              >
                {activeUser.name} ({activeUser.role})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="rounded bg-gray-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-800"
              >
                Login / Save Details
              </button>
            )}
          </div>
        </div>
      </header>

      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg">
            <h2 className="text-lg font-semibold text-gray-900">
              {activeUser ? 'Update Account & Login Details' : 'Login & Save User Details'}
            </h2>
            <form onSubmit={handleSaveLogin} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm"
                >
                  <option value="shopper">Shopper</option>
                  <option value="farmer">Farmer</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700">Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700">Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex items-center justify-between pt-3">
                {activeUser ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="text-xs font-medium text-red-600 hover:underline"
                  >
                    Logout
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAuthModal(false)}
                    className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-700"
                  >
                    Save
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};