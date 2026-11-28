import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { createBooking } from '../services/bookingService'
import type { Harvest } from '../types'

export function BookingForm({ harvest }: { harvest: Harvest }) {
  const navigate = useNavigate()
  const [message, setMessage] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const quantity = Number(formData.get('quantity'))
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > harvest.quantity) {
      setMessage(`Choose a whole number between 1 and ${harvest.quantity}.`)
      return
    }

    const booking = createBooking({
      harvestId: harvest.id,
      buyerName: String(formData.get('buyerName')).trim(),
      quantity,
      pickupDate: String(formData.get('pickupDate')),
    })
    navigate(`/bookings/${booking.id}`)
  }

  return (
    <form className="booking-form" onSubmit={handleSubmit}>
      <h2>Reserve your harvest</h2>
      <label>Your name<input name="buyerName" required autoComplete="name" /></label>
      <div className="form-row">
        <label>Quantity<input name="quantity" type="number" min="1" max={harvest.quantity} defaultValue="1" required /></label>
        <label>Pickup date<input name="pickupDate" type="date" min={new Date().toISOString().slice(0, 10)} required /></label>
      </div>
      {message && <p className="form-error" role="alert">{message}</p>}
      <Button type="submit">Request this harvest <span aria-hidden="true">→</span></Button>
    </form>
  )
}
