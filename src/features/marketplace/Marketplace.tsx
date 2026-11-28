import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ProductCard } from '../../components/ProductCard'
import { getBookings } from '../services/bookingService'
import { getListings } from '../services/harvestService'
import type { Booking, HarvestListing } from '../types'

const ORDER_STEPS = [
  'Order placed',
  'Order confirmed',
  'Preparing',
  'Shipped',
  'Delivered',
] as const

function getInitialStepIndex(booking: Booking): number {
  if (booking.status === 'completed') return 4
  if (booking.status === 'confirmed') return 2
  return 0
}

export function Marketplace() {
  const [listings, setListings] = useState<HarvestListing[]>(() => getListings())
  const [bookings, setBookings] = useState<Booking[]>(() => getBookings())
  const [now, setNow] = useState<Date>(() => new Date())

  // Floating bubble notification when a farmer adds a new product
  const [newProductAlert, setNewProductAlert] = useState<HarvestListing | null>(
    null,
  )
  const knownIdsRef = useRef<Set<string>>(
    new Set(getListings().map((item) => item.id)),
  )

  // Order Tracking state (maps booking.id -> step index 0..4)
  const [showTracker, setShowTracker] = useState(false)
  const [customSteps, setCustomSteps] = useState<Record<string, number>>({})

  // Live clock updating every second
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  // Detect newly added products from Farmer side (same tab or cross-tab localStorage)
  useEffect(() => {
    function syncListings() {
      const latest = getListings()
      setListings(latest)

      const added = latest.find((item) => !knownIdsRef.current.has(item.id))
      knownIdsRef.current = new Set(latest.map((item) => item.id))

      if (added) {
        setNewProductAlert(added)
      }
    }

    syncListings()
    window.addEventListener('storage', syncListings)
    window.addEventListener('focus', syncListings)
    return () => {
      window.removeEventListener('storage', syncListings)
      window.removeEventListener('focus', syncListings)
    }
  }, [])

  // Auto-hide the floating bubble after 6 seconds
  useEffect(() => {
    if (!newProductAlert) return
    const timeout = window.setTimeout(() => setNewProductAlert(null), 6000)
    return () => window.clearTimeout(timeout)
  }, [newProductAlert])

  function advanceOrderStep(booking: Booking) {
    const currentStep =
      customSteps[booking.id] ?? getInitialStepIndex(booking)
    const nextStep = Math.min(ORDER_STEPS.length - 1, currentStep + 1)
    setCustomSteps((prev) => ({ ...prev, [booking.id]: nextStep }))
  }

  const activeOrders = bookings.filter((b) => b.status !== 'cancelled')

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">
            <span className="eyebrow-dot" /> FRESH FROM YOUR COMMUNITY
          </span>
          <h1>
            Good food
            <br />
            starts <em>close to home.</em>
          </h1>
          <p>
            Meet the growers behind your food. Find fresh, seasonal harvests
            from farms in your neighborhood.
          </p>
          <div className="hero-actions-row">
            <Link className="button button--primary" to="#harvests">
              Explore this week’s harvest <span aria-hidden="true">↓</span>
            </Link>
            <button
              type="button"
              className="button button--secondary"
              onClick={() => {
                setBookings(getBookings())
                setShowTracker((prev) => !prev)
              }}
            >
              {showTracker
                ? 'Hide Order Tracker'
                : `Track My Orders (${activeOrders.length})`}
            </button>
          </div>
          <div className="hero-note">
            <span className="avatar-stack" aria-hidden="true">
              <i>M</i>
              <i>J</i>
              <i>A</i>
            </span>
            <span>Grown with care, shared with neighbors</span>
          </div>
        </div>
        <div className="hero-art">
          <img
            src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1100&q=85"
            alt="Fresh produce at a local market"
          />
          <span className="art-note">
            <span aria-hidden="true">✳</span> Picked with purpose
          </span>
        </div>
      </section>

      <section className="market-section" id="harvests">
        <div className="section-heading">
          <div>
            <span className="eyebrow">IN SEASON, NEAR YOU</span>
            <h2>This week’s harvest</h2>
          </div>

          <div className="market-toolbar">
            <span
              className="location-pill market-clock"
              title="Live market time"
            >
              <span aria-hidden="true">🕒</span>
              {now.toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              })}{' '}
              ·{' '}
              {now.toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </span>

            <button
              type="button"
              className="button button--secondary"
              onClick={() => {
                setBookings(getBookings())
                setShowTracker((prev) => !prev)
              }}
            >
              {showTracker
                ? 'Hide Order Tracker'
                : `Track Orders (${activeOrders.length})`}
            </button>
          </div>
        </div>

        {showTracker && (
          <div className="order-tracker-panel">
            <div className="order-tracker-header">
              <div>
                <span className="eyebrow">LIVE DELIVERY STATUS</span>
                <h3>Your Order Tracking</h3>
              </div>
              <span className="order-tracker-time">
                Updated at{' '}
                {now.toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>

            {activeOrders.length === 0 ? (
              <p className="empty-tracker-text">
                No active orders yet. Open any product and place a pre-order to
                track its delivery progress here!
              </p>
            ) : (
              <div className="order-tracker-list">
                {activeOrders.map((order) => {
                  const stepIndex =
                    customSteps[order.id] ?? getInitialStepIndex(order)
                  const currentLabel = ORDER_STEPS[stepIndex]

                  return (
                    <div key={order.id} className="order-tracker-card">
                      <div className="order-tracker-top">
                        <div>
                          <strong>
                            {order.cropName} ({order.quantityKg} kg)
                          </strong>
                          <p>
                            Order #{order.id.slice(-6).toUpperCase()} · Farmer:{' '}
                            {order.farmerName} · Placed{' '}
                            {new Date(order.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>

                        <div className="order-tracker-controls">
                          <span className="status-badge">{currentLabel}</span>
                          {stepIndex < ORDER_STEPS.length - 1 && (
                            <button
                              type="button"
                              className="button button--secondary"
                              onClick={() => advanceOrderStep(order)}
                            >
                              Next Stage →
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="progress-steps">
                        {ORDER_STEPS.map((label, idx) => {
                          const isDone = idx <= stepIndex
                          const isCurrent = idx === stepIndex
                          return (
                            <div
                              key={label}
                              className={`progress-step ${isDone ? 'is-done' : ''} ${isCurrent ? 'is-current' : ''}`}
                            >
                              <div className="progress-dot">
                                {idx < stepIndex ? '✓' : idx + 1}
                              </div>
                              <span>{label}</span>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        <div className="product-grid">
          {listings.length ? (
            listings.map((listing) => (
              <ProductCard key={listing.id} listing={listing} />
            ))
          ) : (
            <p className="empty-state">
              No harvests are listed yet. Check back soon.
            </p>
          )}
        </div>
      </section>

      {newProductAlert && (
        <div
          className="new-product-bubble"
          role="status"
          aria-live="polite"
        >
          <span className="new-product-bubble-icon" aria-hidden="true">
            🌱
          </span>
          <div className="new-product-bubble-body">
            <span className="new-product-bubble-tag">NEW HARVEST LISTED</span>
            <strong>
              {newProductAlert.cropName} · ₹{newProductAlert.pricePerKg}/kg
            </strong>
            <span>
              Fresh from {newProductAlert.farmerName} ({newProductAlert.location})
            </span>
          </div>
          <Link
            to={`/products/${newProductAlert.id}`}
            className="button button--primary new-product-bubble-btn"
            onClick={() => setNewProductAlert(null)}
          >
            View
          </Link>
          <button
            type="button"
            className="new-product-bubble-close"
            aria-label="Dismiss notification"
            onClick={() => setNewProductAlert(null)}
          >
            ✕
          </button>
        </div>
      )}
    </>
  )
}