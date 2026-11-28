import { useEffect, useState } from 'react'
import { getBookings, updateBookingStatus } from '../services/bookingService'
import { getCurrentUser } from '../services/authService'
import type { AuthUser, Booking, BookingStatus as BookingStatusType } from '../types'

export function BookingStatus() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([getCurrentUser(), getBookings()]).then(([currentUser, currentBookings]) => {
      if (!active) return
      setUser(currentUser)
      setBookings(currentBookings)
    }).catch((loadError: unknown) => {
      if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load bookings.')
    }).finally(() => {
      if (active) setLoaded(true)
    })
    return () => { active = false }
  }, [])

  const isFarmer = user?.role === 'farmer'
  const filtered = bookings.filter((booking) => isFarmer
    ? booking.farmerId === user.id
    : booking.buyerId === user?.id || booking.buyerEmail.toLowerCase() === user?.email.toLowerCase())

  async function changeStatus(id: string, status: BookingStatusType) {
    setError('')
    try {
      await updateBookingStatus(id, status)
      setBookings(await getBookings())
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : 'Unable to update this booking.')
    }
  }

  if (!loaded) return <section className="empty-state" aria-live="polite">Loading bookings…</section>
  if (error && bookings.length === 0) {
    return <section className="empty-state"><p className="form-error" role="alert">{error}</p></section>
  }
  if (!filtered.length) {
    return <section className="empty-state"><h1>No bookings yet</h1><p>Your booking requests will appear here.</p></section>
  }

  return (
    <section className="booking-page">
      <span className="eyebrow">{isFarmer ? 'INCOMING REQUESTS' : 'YOUR PRE-ORDERS'}</span>
      <h1>Bookings</h1>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="booking-list">
        {filtered.map((booking) => (
          <article key={booking.id} className="booking-item">
            <div className="booking-item-details">
              <strong>{booking.cropName} · {booking.quantityKg} kg · ₹{booking.totalPrice.toFixed(2)}</strong>
              <span>Ref {booking.id} · {isFarmer ? `Buyer: ${booking.buyerName} (${booking.buyerEmail})` : `Farmer: ${booking.farmerName}`}</span>
              {booking.pickupOrDeliveryNote && <span>Note: {booking.pickupOrDeliveryNote}</span>}
              <span>Requested {new Date(booking.createdAt).toLocaleDateString()}</span>
            </div>
            <div className="booking-actions">
              <span className={`status-pill status-pill--${booking.status}`}>{booking.status}</span>
              {isFarmer && booking.status === 'pending' && (
                <button className="button button--primary" type="button" onClick={() => changeStatus(booking.id, 'confirmed')}>Confirm</button>
              )}
              {isFarmer && booking.status === 'confirmed' && (
                <button className="button button--secondary" type="button" onClick={() => changeStatus(booking.id, 'completed')}>Complete</button>
              )}
              {(booking.status === 'pending' || booking.status === 'confirmed') && (
                <button className="button button--secondary" type="button" onClick={() => changeStatus(booking.id, 'cancelled')}>Cancel</button>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
