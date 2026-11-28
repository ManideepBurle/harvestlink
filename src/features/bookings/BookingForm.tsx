import { useEffect, useState, type FormEvent } from 'react'
import type { HarvestListing } from '../types'
import { getCurrentUser } from '../services/authService'
import { createBooking } from '../services/bookingService'

export function BookingForm({ listing }: { listing: HarvestListing }) {
  const [buyerName, setBuyerName] = useState('')
  const [buyerEmail, setBuyerEmail] = useState('')
  const [buyerId, setBuyerId] = useState<string>()
  const [accountLoaded, setAccountLoaded] = useState(false)
  const [quantityKg, setQuantityKg] = useState(1)
  const [note, setNote] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const estimatedTotal = quantityKg * listing.pricePerKg

  useEffect(() => {
    let active = true
    getCurrentUser().then((user) => {
      if (!active || !user) return
      setBuyerId(user.id)
      setBuyerName(user.name)
      setBuyerEmail(user.email)
    }).catch((loadError: unknown) => {
      if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load your account.')
    }).finally(() => {
      if (active) setAccountLoaded(true)
    })
    return () => { active = false }
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!buyerId) {
      setError('Sign in before placing a pre-order. Use Login / Sign up in the header.')
      return
    }
    try {
      const booking = await createBooking({
        listingId: listing.id,
        buyerId,
        buyerName,
        buyerEmail,
        quantityKg,
        pickupOrDeliveryNote: note,
      })
      setConfirmation(`Pre-order ${booking.id} placed for ${booking.quantityKg} kg.`)
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to place this pre-order.')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="booking-form">
      <h2>Pre-order {listing.cropName}</h2>
      <p className="booking-price">₹{listing.pricePerKg} per kg · {listing.availableKg} kg available</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      {accountLoaded && !buyerId && <p className="auth-note">Sign in to place a pre-order.</p>}
      {confirmation && <p className="form-success" role="status">{confirmation}</p>}
      <label>Your name
        <input type="text" value={buyerName} onChange={(event) => setBuyerName(event.target.value)} required autoComplete="name" />
      </label>
      <label>Email
        <input type="email" value={buyerEmail} onChange={(event) => setBuyerEmail(event.target.value)} required autoComplete="email" />
      </label>
      <label>Quantity (kg)
        <input
          type="number"
          min={1}
          max={listing.availableKg}
          step={1}
          value={quantityKg}
          onChange={(event) => setQuantityKg(Number(event.target.value))}
          required
        />
      </label>
      <label>Pickup / delivery note
        <input type="text" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Optional instructions" />
      </label>
      <div className="booking-submit-row">
        <strong>Total: ₹{estimatedTotal.toFixed(2)}</strong>
        <button className="button button--primary" type="submit" disabled={!accountLoaded || !buyerId || listing.availableKg <= 0 || Boolean(confirmation)}>
          {listing.availableKg <= 0 ? 'Sold out' : 'Confirm pre-order'}
        </button>
      </div>
    </form>
  )
}
