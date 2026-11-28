import { useEffect, useState } from 'react'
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
import type { AuthUser, UserRole } from '../features/types'

function RequireUser({ role }: { role?: UserRole }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getCurrentUser().then((currentUser) => {
      if (active) setUser(currentUser)
    }).catch((loadError: unknown) => {
      if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to verify your account.')
    }).finally(() => {
      if (active) setLoaded(true)
    })
    return () => { active = false }
  }, [])

  if (!loaded) return <p className="empty-state" aria-live="polite">Checking your account…</p>
  if (error) return <p className="form-error" role="alert">{error}</p>
  if (!user || (role && user.role !== role)) return <Navigate to="/" replace />
  return <Outlet />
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
        element: <RequireUser role="farmer" />,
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
