import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom'
import { App } from './App'
import { BookingStatus } from '../features/bookings/BookingStatus'
import { FarmerDashboard } from '../features/farmer/FarmerDashboard'
import { HarvestForm } from '../features/farmer/HarvestForm'
import { VoiceListing } from '../features/farmer/VoiceListing'
import { FarmerProfile } from '../features/marketplace/FarmerProfile'
import { Marketplace } from '../features/marketplace/Marketplace'
import { ProductDetails } from '../features/marketplace/ProductDetails'
import { getCurrentUser } from '../features/services/authService'
import type { UserRole } from '../features/types'

function RequireRole({ role }: { role: UserRole }) {
  const user = getCurrentUser()
  return user?.role === role ? <Outlet /> : <Navigate to="/" replace />
}

function RequireUser() {
  return getCurrentUser() ? <Outlet /> : <Navigate to="/" replace />
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <Marketplace /> },
      { path: 'products/:productId', element: <ProductDetails /> },
      { path: 'farmers/:farmerId', element: <FarmerProfile /> },
      {
        element: <RequireRole role="farmer" />,
        children: [
          { path: 'farmer', element: <FarmerDashboard /> },
          { path: 'farmer/harvest/new', element: <HarvestForm /> },
          { path: 'farmer/voice-listing', element: <VoiceListing /> },
        ],
      },
      {
        element: <RequireUser />,
        children: [{ path: 'bookings', element: <BookingStatus /> }],
      },
    ],
  },
])
