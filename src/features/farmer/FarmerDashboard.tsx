import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

import { getBookings, updateBookingStatus } from '../services/bookingService'
import { getCurrentUser } from '../services/authService'

import {
  getListingsByFarmer,
  deleteListing,
  restoreListing,
  updateListing,
} from '../services/harvestService'

import type {
  Booking,
  BookingStatus,
  AuthUser,
  HarvestListing,
} from '../types'

type StockFilter = 'all' | 'available' | 'low' | 'out'

export function FarmerDashboard() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [listings, setListings] = useState<HarvestListing[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loaded, setLoaded] = useState(false)

  const [search, setSearch] = useState('')
  const [stockFilter, setStockFilter] = useState<StockFilter>('all')

  const [deletingListing, setDeletingListing] =
    useState<HarvestListing | null>(null)

  const [editingListing, setEditingListing] =
    useState<HarvestListing | null>(null)

  const [editDraft, setEditDraft] =
    useState<HarvestListing | null>(null)

  const [recentlyDeleted, setRecentlyDeleted] =
    useState<HarvestListing | null>(null)

  const [toast, setToast] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadDashboard() {
      try {
        const currentUser = await getCurrentUser()
        if (!active) return
        setUser(currentUser)
        if (currentUser) {
          const [currentListings, currentBookings] = await Promise.all([
            getListingsByFarmer(currentUser.id),
            getBookings(),
          ])
          if (!active) return
          setListings(currentListings)
          setBookings(currentBookings.filter((booking) => booking.farmerId === currentUser.id))
        }
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Unable to load the farmer dashboard.')
        }
      } finally {
        if (active) setLoaded(true)
      }
    }

    void loadDashboard()
    return () => {
      active = false
    }
  }, [])

  // -----------------------------
  // Dashboard calculations
  // -----------------------------

  const pendingBookings = bookings.filter(
    (booking) => booking.status === 'pending',
  )

  const confirmedBookings = bookings.filter(
    (booking) => booking.status === 'confirmed',
  )

  const completedBookings = bookings.filter(
    (booking) => booking.status === 'completed',
  )

  const totalAvailableKg = listings.reduce(
    (total, listing) => total + listing.availableKg,
    0,
  )

  const completedRevenue = completedBookings.reduce(
    (total, booking) => total + booking.totalPrice,
    0,
  )

  const pendingBookingValue = pendingBookings.reduce(
    (total, booking) => total + booking.totalPrice,
    0,
  )

  const formatCurrency = (amount: number) =>
    `₹${amount.toLocaleString('en-IN', {
      maximumFractionDigits: 2,
    })}`

  const getStockStatus = (quantity: number) => {
    if (quantity <= 0) {
      return {
        label: 'Out of stock',
        className: 'stock-badge stock-badge--out',
      }
    }

    if (quantity <= 10) {
      return {
        label: 'Low stock',
        className: 'stock-badge stock-badge--low',
      }
    }

    return {
      label: 'In stock',
      className: 'stock-badge stock-badge--available',
    }
  }

  // -----------------------------
  // Search and filters
  // -----------------------------

  const filteredListings = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()

    return listings.filter((listing) => {
      const matchesSearch =
        listing.cropName.toLowerCase().includes(normalizedSearch) ||
        listing.location.toLowerCase().includes(normalizedSearch) ||
        (listing.category || '').toLowerCase().includes(normalizedSearch)

      const matchesFilter =
        stockFilter === 'all' ||
        (stockFilter === 'available' && listing.availableKg > 10) ||
        (stockFilter === 'low' &&
          listing.availableKg > 0 &&
          listing.availableKg <= 10) ||
        (stockFilter === 'out' && listing.availableKg <= 0)

      return matchesSearch && matchesFilter
    })
  }, [listings, search, stockFilter])

  // -----------------------------
  // Delete listing
  // -----------------------------

  const handleDeleteListing = async () => {
    if (!user || !deletingListing) return

    const hasBookingHistory = bookings.some(
      (booking) => booking.listingId === deletingListing.id,
    )

    if (hasBookingHistory) {
      setError(
        'This listing has booking history and cannot be deleted.',
      )
      setDeletingListing(null)
      return
    }

    try {
      await deleteListing(deletingListing.id, user.id)

      setListings((current) =>
        current.filter(
          (listing) => listing.id !== deletingListing.id,
        ),
      )

      setRecentlyDeleted(deletingListing)
      setToast(`${deletingListing.cropName} listing deleted. You can undo this action.`)
      setDeletingListing(null)
      setError('')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to delete listing.',
      )
      setDeletingListing(null)
    }
  }

  // -----------------------------
  // Undo deletion
  // -----------------------------

  const handleUndoDelete = async () => {
    if (!user || !recentlyDeleted) return

    try {
      const restored = await restoreListing(recentlyDeleted, user.id)

      setListings((current) => [restored, ...current])
      setRecentlyDeleted(null)
      setToast(`${restored.cropName} listing restored successfully.`)
      setError('')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to restore listing.',
      )
    }
  }

  // -----------------------------
  // Edit listing
  // -----------------------------

  const openEditModal = (listing: HarvestListing) => {
    setEditingListing(listing)
    setEditDraft({ ...listing })
    setError('')
  }

  const handleSaveEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!user || !editingListing || !editDraft) return

    try {
      const updated = await updateListing(
        editingListing.id,
        user.id,
        {
          cropName: editDraft.cropName,
          category: editDraft.category,
          yieldKg: Number(editDraft.yieldKg),
          availableKg: Number(editDraft.availableKg),
          pricePerKg: Number(editDraft.pricePerKg),
          harvestDate: editDraft.harvestDate,
          location: editDraft.location,
          notes: editDraft.notes,
          photoUrl: editDraft.photoUrl,
        },
      )

      setListings((current) =>
        current.map((listing) =>
          listing.id === updated.id ? updated : listing,
        ),
      )

      setEditingListing(null)
      setEditDraft(null)
      setToast('Harvest listing updated successfully.')
      setError('')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update listing.',
      )
    }
  }

  // -----------------------------
  // Booking management
  // -----------------------------

  const handleBookingStatus = async (
    bookingId: string,
    status: BookingStatus,
  ) => {
    try {
      const updated = await updateBookingStatus(bookingId, status)

      if (!updated) {
        throw new Error('Booking not found.')
      }

      setBookings((current) =>
        current.map((booking) =>
          booking.id === updated.id ? updated : booking,
        ),
      )

      // Refresh quantities because cancellation restores stock.
      if (user) {
        setListings(await getListingsByFarmer(user.id))
      }

      setToast(`Booking ${status} successfully.`)
      setError('')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update booking.',
      )
    }
  }

  // -----------------------------
  // Recent activity
  // -----------------------------

  const recentActivity = [...bookings]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime(),
    )
    .slice(0, 6)

  const formatDate = (date: string) => {
    const parsed = new Date(date)

    if (Number.isNaN(parsed.getTime())) return 'Date unavailable'

    return parsed.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  // -----------------------------
  // Analytics chart
  // -----------------------------

  const bookingStats = [
    { label: 'Pending', count: pendingBookings.length, className: 'analytics-bar--pending' },
    { label: 'Confirmed', count: confirmedBookings.length, className: 'analytics-bar--confirmed' },
    { label: 'Completed', count: completedBookings.length, className: 'analytics-bar--completed' },
    {
      label: 'Cancelled',
      count: bookings.filter((b) => b.status === 'cancelled').length,
      className: 'analytics-bar--cancelled',
    },
  ]

  const maxBookingCount = Math.max(
    1,
    ...bookingStats.map((item) => item.count),
  )

  const getStatusClass = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending':
        return 'dashboard-status dashboard-status--pending'
      case 'confirmed':
        return 'dashboard-status dashboard-status--confirmed'
      case 'completed':
        return 'dashboard-status dashboard-status--completed'
      case 'cancelled':
        return 'dashboard-status dashboard-status--cancelled'
      default:
        return 'dashboard-status'
    }
  }

  if (!loaded) return <section className="empty-state" aria-live="polite">Loading farmer dashboard…</section>

  return (
    <section className="dashboard">

      {/* Welcome */}
      <div className="dashboard-welcome">
        <div>
          <span className="eyebrow">
            <span className="eyebrow-dot" />
            YOUR FARM, YOUR WAY
          </span>

          <h1>
            Welcome back{user?.name ? `, ${user.name}` : ''}!
          </h1>

          <p>
            Manage your harvests, inventory and customer orders
            from one place.
          </p>
        </div>
        <Link
          className="button button--primary"
          to="/farmer/harvest/new"
        >
          + Add a harvest
        </Link>
      </div>

      {/* Notifications */}
      {error && (
        <div className="dashboard-alert" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')}>
            ×
          </button>
        </div>
      )}

      {toast && (
        <div className="dashboard-toast" role="status">
          <span>{toast}</span>

          {recentlyDeleted && (
            <button
              type="button"
              onClick={handleUndoDelete}
            >
              Undo
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setToast('')
              setRecentlyDeleted(null)
            }}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="dashboard-stats dashboard-stats--professional">

        <article className="dashboard-stat-card">
          <div className="dashboard-stat-top">
            <span>Active listings</span>
            <span className="dashboard-stat-icon">🌱</span>
          </div>
          <strong>{listings.length}</strong>
          <small>Your published harvests</small>
        </article>

        <article className="dashboard-stat-card">
          <div className="dashboard-stat-top">
            <span>Available harvest</span>
            <span className="dashboard-stat-icon">📦</span>
          </div>
          <strong>{totalAvailableKg.toLocaleString('en-IN')} kg</strong>
          <small>Total available quantity</small>
        </article>

        <article className="dashboard-stat-card">
          <div className="dashboard-stat-top">
            <span>Incoming pre-orders</span>
            <span className="dashboard-stat-icon">🛒</span>
          </div>
          <strong>{bookings.length}</strong>
          <small>All booking requests</small>
        </article>

        <article className="dashboard-stat-card">
          <div className="dashboard-stat-top">
            <span>Pending requests</span>
            <span className="dashboard-stat-icon">⏳</span>
          </div>
          <strong>{pendingBookings.length}</strong>
          <small>Awaiting your action</small>
        </article>

      </div>

      {/* Quick actions */}
      <div className="dashboard-panel">
        <div className="section-heading">
          <div>
            <span className="eyebrow">GET THINGS DONE</span>
            <h2>Quick actions</h2>
          </div>
        </div>

        <div className="dashboard-quick-actions">

          <Link to="/farmer/harvest/new" className="dashboard-action-card">
            <span className="dashboard-action-icon">➕</span>
            <span>
              <strong>Add harvest</strong>
              <small>Create a new crop listing</small>
            </span>
            <span className="dashboard-action-arrow">→</span>
          </Link>

          <Link to="/farmer/voice-listing" className="dashboard-action-card">
            <span className="dashboard-action-icon">🎙️</span>
            <span>
              <strong>Voice listing</strong>
              <small>Create a listing by speaking</small>
            </span>
            <span className="dashboard-action-arrow">→</span>
          </Link>

          <Link to="/bookings" className="dashboard-action-card">
            <span className="dashboard-action-icon">📋</span>
            <span>
              <strong>Manage bookings</strong>
              <small>View customer requests</small>
            </span>
            <span className="dashboard-action-arrow">→</span>
          </Link>

        </div>
      </div>

      {/* Sales analytics */}
      <div className="dashboard-panel">
        <div className="section-heading">
          <div>
            <span className="eyebrow">BUSINESS PERFORMANCE</span>
            <h2>Sales analytics</h2>
          </div>
        </div>

        <div className="analytics-summary">

          <article>
            <span>Completed booking revenue</span>
            <strong>{formatCurrency(completedRevenue)}</strong>
            <small>Based on completed bookings</small>
          </article>

          <article>
            <span>Pending booking value</span>
            <strong>{formatCurrency(pendingBookingValue)}</strong>
            <small>Not yet earned revenue</small>
          </article>

          <article>
            <span>Completed orders</span>
            <strong>{completedBookings.length}</strong>
            <small>Successfully completed</small>
          </article>

        </div>

        <h3 className="analytics-heading">Booking status overview</h3>

        <div className="analytics-chart">
          {bookingStats.map((item) => (
            <div className="analytics-row" key={item.label}>
              <span>{item.label}</span>

              <div className="analytics-track">
                <div
                  className={`analytics-bar ${item.className}`}
                  style={{
                    width: `${(item.count / maxBookingCount) * 100}%`,
                  }}
                />
              </div>

              <strong>{item.count}</strong>
            </div>
          ))}
        </div>
      </div>

      {/* Harvest listings */}
      <div className="dashboard-panel">

        <div className="section-heading">
          <div>
            <span className="eyebrow">WHAT'S GROWING</span>
            <h2>Your harvest listings</h2>
          </div>

          <Link className="text-link" to="/farmer/voice-listing">
            Create with your voice →
          </Link>
        </div>

        {/* Search */}
        <div className="listing-toolbar">

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search crop, category or location..."
            aria-label="Search harvest listings"
          />

          <select
            value={stockFilter}
            onChange={(event) =>
              setStockFilter(event.target.value as StockFilter)
            }
            aria-label="Filter listings by stock"
          >
            <option value="all">All listings</option>
            <option value="available">In stock</option>
            <option value="low">Low stock</option>
            <option value="out">Out of stock</option>
          </select>

        </div>

        {filteredListings.length > 0 ? (
          <div className="dashboard-list">

            {filteredListings.map((listing) => {
              const stock = getStockStatus(listing.availableKg)

              return (
                <article
                  className="dashboard-item dashboard-listing-item"
                  key={listing.id}
                >

                  <img
                    src={listing.photoUrl || '/favicon.svg'}
                    alt={listing.cropName}
                  />

                  <div className="dashboard-listing-info">
                    <strong>{listing.cropName}</strong>

                    <span>
                      {listing.availableKg} kg available · {listing.location}
                    </span>

                    <span className={stock.className}>
                      {stock.label}
                    </span>
                  </div>

                  <div className="dashboard-listing-price">
                    <strong>
                      {formatCurrency(listing.pricePerKg)}
                    </strong>
                    <span>per kg</span>
                  </div>

                  <div className="listing-actions">
                    <button
                      type="button"
                      className="button button--edit"
                      onClick={() => openEditModal(listing)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="button button--danger"
                      onClick={() => setDeletingListing(listing)}
                    >
                      Delete
                    </button>
                  </div>

                </article>
              )
            })}

          </div>
        ) : (
          <div className="dashboard-empty">
            <span>🌾</span>

            <h3>
              {listings.length
                ? 'No matching harvests'
                : 'Your first harvest starts here'}
            </h3>

            <p>
              {listings.length
                ? 'Try another search term or stock filter.'
                : 'You have not created any listings yet. Add your harvest so customers can discover your crops.'}
            </p>

            {listings.length === 0 && (
              <Link
                to="/farmer/harvest/new"
                className="button button--primary"
              >
                Add your first harvest
              </Link>
            )}
          </div>
        )}

      </div>

      {/* Booking management */}
      <div className="dashboard-panel">

        <div className="section-heading">
          <div>
            <span className="eyebrow">CUSTOMER REQUESTS</span>
            <h2>Incoming pre-orders</h2>
          </div>

          <Link className="text-link" to="/bookings">
            View all bookings →
          </Link>
        </div>

        {bookings.length > 0 ? (
          <div className="dashboard-list">

            {[...bookings]
              .sort(
                (a, b) =>
                  new Date(b.createdAt).getTime() -
                  new Date(a.createdAt).getTime(),
              )
              .slice(0, 10)
              .map((booking) => (
                <article
                  className="dashboard-item dashboard-booking-item"
                  key={booking.id}
                >

                  <div className="dashboard-booking-info">
                    <strong>
                      {booking.cropName} · {booking.quantityKg} kg
                    </strong>

                    <span>
                      Buyer: {booking.buyerName}
                    </span>

                    <span>
                      {formatDate(booking.createdAt)}
                    </span>
                  </div>

                  <div className="dashboard-booking-value">
                    <strong>
                      {formatCurrency(booking.totalPrice)}
                    </strong>

                    <span className={getStatusClass(booking.status)}>
                      {booking.status}
                    </span>
                  </div>

                  <div className="booking-actions">

                    {booking.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          className="button button--edit"
                          onClick={() =>
                            handleBookingStatus(booking.id, 'confirmed')
                          }
                        >
                          Confirm
                        </button>

                        <button
                          type="button"
                          className="button button--danger"
                          onClick={() =>
                            handleBookingStatus(booking.id, 'cancelled')
                          }
                        >
                          Cancel
                        </button>
                      </>
                    )}

                    {booking.status === 'confirmed' && (
                      <>
                        <button
                          type="button"
                          className="button button--primary"
                          onClick={() =>
                            handleBookingStatus(booking.id, 'completed')
                          }
                        >
                          Complete
                        </button>

                        <button
                          type="button"
                          className="button button--danger"
                          onClick={() =>
                            handleBookingStatus(booking.id, 'cancelled')
                          }
                        >
                          Cancel
                        </button>
                      </>
                    )}

                  </div>

                </article>
              ))}

          </div>
        ) : (
          <div className="dashboard-empty dashboard-empty--small">
            <span>🛒</span>
            <h3>No pre-orders yet</h3>
            <p>
              Customer booking requests will appear here when someone
              orders your harvest.
            </p>
          </div>
        )}

      </div>

      {/* Recent activity */}
      <div className="dashboard-panel">
        <div className="section-heading">
          <div>
            <span className="eyebrow">YOUR FARM UPDATES</span>
            <h2>Recent activity</h2>
          </div>
        </div>

        {recentActivity.length > 0 ? (
          <div className="activity-list">

            {recentActivity.map((booking) => (
              <article className="activity-item" key={booking.id}>
                <span className="activity-icon">
                  {booking.status === 'completed'
                    ? '✅'
                    : booking.status === 'cancelled'
                      ? '❌'
                      : booking.status === 'confirmed'
                        ? '📦'
                        : '🛒'}
                </span>

                <div>
                  <strong>
                    {booking.cropName} booking {booking.status}
                  </strong>

                  <span>
                    {booking.buyerName} · {booking.quantityKg} kg
                  </span>

                  <small>{formatDate(booking.createdAt)}</small>
                </div>
              </article>
            ))}

          </div>
        ) : (
          <div className="dashboard-empty dashboard-empty--small">
            <span>📅</span>
            <h3>No recent activity</h3>
            <p>Your booking activity will appear here.</p>
          </div>
        )}
      </div>

      {/* Booking summary */}
      <div className="dashboard-summary">
        <div>
          <span className="eyebrow">BOOKING OVERVIEW</span>
          <h2>Total booking value</h2>
          <p>
            Combined value of all recorded bookings, including
            pending, confirmed, completed and cancelled orders.
          </p>
        </div>

        <strong>
          {formatCurrency(
            bookings.reduce(
              (total, booking) => total + booking.totalPrice,
              0,
            ),
          )}
        </strong>
      </div>

      {/* Delete confirmation modal */}
      {deletingListing && (
        <div
          className="dashboard-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setDeletingListing(null)
            }
          }}
        >
          <div
            className="dashboard-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-modal-title"
          >
            <div className="modal-icon modal-icon--danger">!</div>

            <h2 id="delete-modal-title">Delete harvest listing?</h2>

            <p>
              Are you sure you want to delete
              {' '}
              <strong>{deletingListing.cropName}</strong>?
              This action can be undone using the Undo notification.
            </p>

            <div className="modal-actions">
              <button
                type="button"
                className="button button--secondary"
                onClick={() => setDeletingListing(null)}
              >
                Keep listing
              </button>

              <button
                type="button"
                className="button button--danger"
                onClick={handleDeleteListing}
              >
                Delete listing
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit listing modal */}
      {editingListing && editDraft && (
        <div className="dashboard-modal-overlay">
          <form
            className="dashboard-modal dashboard-edit-modal"
            onSubmit={handleSaveEdit}
          >
            <h2>Edit harvest listing</h2>

            <p>Update your harvest information below.</p>

            <label>
              Crop name
              <input
                required
                value={editDraft.cropName}
                onChange={(event) =>
                  setEditDraft({
                    ...editDraft,
                    cropName: event.target.value,
                  })
                }
              />
            </label>

            <label>
              Category
              <input
                value={editDraft.category || ''}
                onChange={(event) =>
                  setEditDraft({
                    ...editDraft,
                    category: event.target.value,
                  })
                }
              />
            </label>

            <div className="edit-form-grid">
              <label>
                Total yield (kg)
                <input
                  required
                  type="number"
                  min="1"
                  step="any"
                  value={editDraft.yieldKg}
                  onChange={(event) =>
                    setEditDraft({
                      ...editDraft,
                      yieldKg: Number(event.target.value),
                    })
                  }
                />
              </label>

              <label>
                Available quantity (kg)
                <input
                  required
                  type="number"
                  min="0"
                  step="any"
                  value={editDraft.availableKg}
                  onChange={(event) =>
                    setEditDraft({
                      ...editDraft,
                      availableKg: Number(event.target.value),
                    })
                  }
                />
              </label>
            </div>

            <div className="edit-form-grid">
              <label>
                Price per kg (₹)
                <input
                  required
                  type="number"
                  min="0.01"
                  step="any"
                  value={editDraft.pricePerKg}
                  onChange={(event) =>
                    setEditDraft({
                      ...editDraft,
                      pricePerKg: Number(event.target.value),
                    })
                  }
                />
              </label>

              <label>
                Harvest date
                <input
                  required
                  type="date"
                  value={editDraft.harvestDate}
                  onChange={(event) =>
                    setEditDraft({
                      ...editDraft,
                      harvestDate: event.target.value,
                    })
                  }
                />
              </label>
            </div>

            <label>
              Location
              <input
                required
                value={editDraft.location}
                onChange={(event) =>
                  setEditDraft({
                    ...editDraft,
                    location: event.target.value,
                  })
                }
              />
            </label>

            <label>
              Notes
              <textarea
                rows={3}
                value={editDraft.notes || ''}
                onChange={(event) =>
                  setEditDraft({
                    ...editDraft,
                    notes: event.target.value,
                  })
                }
              />
            </label>

            <div className="modal-actions">
              <button
                type="button"
                className="button button--secondary"
                onClick={() => {
                  setEditingListing(null)
                  setEditDraft(null)
                }}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="button button--primary"
              >
                Save changes
              </button>
            </div>
          </form>
        </div>
      )}

    </section>
  )
}
