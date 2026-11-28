import { bookings } from '../data/mockData'
import type { Booking } from '../types'

export function getBookingById(id: string): Booking | undefined {
  return bookings.find((booking) => booking.id === id)
}

export function createBooking(input: Omit<Booking, 'id' | 'status'>): Booking {
  const booking: Booking = {
    ...input,
    id: `HL-${Date.now().toString().slice(-6)}`,
    status: 'pending',
  }
  bookings.unshift(booking)
  return booking
}
