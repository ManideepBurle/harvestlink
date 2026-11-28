import { Link, useParams } from 'react-router-dom'
import { getBookingById } from '../services/bookingService'
import { getHarvestById } from '../services/harvestService'

export function BookingStatus() {
  const { bookingId = '' } = useParams()
  const booking = getBookingById(bookingId)
  if (!booking) return <section className="empty-state"><h1>Booking not found</h1><Link className="text-link" to="/">Back to marketplace</Link></section>

  const harvest = getHarvestById(booking.harvestId)
  return (
    <section className="confirmation">
      <span className="confirmation-icon" aria-hidden="true">✓</span>
      <span className="eyebrow">RESERVATION REQUESTED</span>
      <h1>You’re one step closer to fresh.</h1>
      <p>Thanks, {booking.buyerName}. Your request for {booking.quantity} {harvest?.unit ?? 'items'} of {harvest?.name ?? 'this harvest'} is in.</p>
      <div className="booking-summary"><span>Booking reference</span><strong>{booking.id}</strong><span>Pickup date</span><strong>{booking.pickupDate}</strong><span>Status</span><strong className="status-pill">{booking.status}</strong></div>
      <Link className="button button--primary" to="/">Back to the marketplace</Link>
    </section>
  )
}
