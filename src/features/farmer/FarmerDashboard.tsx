import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getBookings } from '../services/bookingService'
import { getCurrentUser } from '../services/authService'
import { getListingsByFarmer } from '../services/harvestService'
import type { AuthUser, Booking, HarvestListing } from '../types'

export function FarmerDashboard() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [listings, setListings] = useState<HarvestListing[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getCurrentUser().then(async (currentUser) => {
      if (!active) return
      setUser(currentUser)
      if (!currentUser) return
      const [currentListings, currentBookings] = await Promise.all([
        getListingsByFarmer(currentUser.id),
        getBookings(),
      ])
      if (!active) return
      setListings(currentListings)
      setBookings(currentBookings.filter((booking) => booking.farmerId === currentUser.id))
    }).catch((loadError: unknown) => {
      if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load the farmer dashboard.')
    }).finally(() => {
      if (active) setLoaded(true)
    })
    return () => { active = false }
  }, [])

  if (!loaded) return <section className="empty-state" aria-live="polite">Loading farmer dashboard…</section>

  return (
    <section className="dashboard">
      <div className="dashboard-heading">
        <div>
          <span className="eyebrow">YOUR FARM, YOUR WAY</span>
          <h1>Farmer dashboard</h1>
          <p>Welcome, {user?.name}. Manage your harvests and community pre-orders.</p>
        </div>
        <Link className="button button--primary" to="/farmer/harvest/new">+ Add a harvest</Link>
      </div>
      <div className="dashboard-stats">
        <div><span>Upcoming harvests</span><strong>{listings.length}</strong></div>
        <div><span>Incoming pre-orders</span><strong>{bookings.length}</strong></div>
        <div><span>Pending requests</span><strong>{bookings.filter((booking) => booking.status === 'pending').length}</strong></div>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="section-heading">
        <div><span className="eyebrow">WHAT’S GROWING</span><h2>Your listings</h2></div>
        <Link className="text-link" to="/farmer/voice-listing">Create with your voice →</Link>
      </div>
      <div className="dashboard-list">
        {listings.length ? listings.map((listing) => (
          <article className="dashboard-item" key={listing.id}>
            <img src={listing.photoUrl ?? '/favicon.svg'} alt="" />
            <div><strong>{listing.cropName}</strong><span>{listing.availableKg} kg available · {listing.location}</span></div>
            <strong>₹{listing.pricePerKg} / kg</strong>
          </article>
        )) : <p className="empty-state">No listings yet. Add your first harvest to get started.</p>}
      </div>

      <div className="section-heading booking-heading">
        <div><span className="eyebrow">CUSTOMER REQUESTS</span><h2>Incoming pre-orders</h2></div>
        <Link className="text-link" to="/bookings">Manage bookings →</Link>
      </div>
      <div className="dashboard-list">
        {bookings.length ? bookings.map((booking) => (
          <article className="dashboard-item booking-dashboard-item" key={booking.id}>
            <div>
              <strong>{booking.cropName} · {booking.quantityKg} kg</strong>
              <span>{booking.buyerName} · ₹{booking.totalPrice} · {booking.status}</span>
            </div>
          </article>
        )) : <p className="empty-state">No pre-orders yet.</p>}
      </div>
    </section>
  )
}
