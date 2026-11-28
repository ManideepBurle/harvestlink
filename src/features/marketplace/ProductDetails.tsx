import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BookingForm } from '../bookings/BookingForm'
import { getFarmerById, getListingById } from '../services/harvestService'
import type { Farmer, HarvestListing } from '../types'

export function ProductDetails() {
  const { productId = '' } = useParams()
  const [listing, setListing] = useState<HarvestListing | undefined>()
  const [farmer, setFarmer] = useState<Farmer | undefined>()
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoaded(false)
    setError('')
    getListingById(productId).then(async (result) => {
      if (!active) return
      setListing(result)
      setFarmer(result ? await getFarmerById(result.farmerId) : undefined)
    }).catch((loadError: unknown) => {
      if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load this harvest.')
    }).finally(() => {
      if (active) setLoaded(true)
    })
    return () => { active = false }
  }, [productId])

  if (error) {
    return <section className="empty-state"><p className="form-error" role="alert">{error}</p><Link className="text-link" to="/">Back to marketplace</Link></section>
  }
  if (!loaded) return <section className="empty-state" aria-live="polite">Loading harvest…</section>
  if (!listing) {
    return (
      <section className="empty-state">
        <h1>Harvest not found</h1>
        <Link className="text-link" to="/">
          Back to marketplace
        </Link>
      </section>
    )
  }

  const harvestDate = new Date(listing.harvestDate)
  const isValidDate = !Number.isNaN(harvestDate.getTime())

  const daysUntilHarvest = isValidDate
    ? Math.max(
        0,
        Math.ceil(
          (new Date(
            harvestDate.getFullYear(),
            harvestDate.getMonth(),
            harvestDate.getDate(),
          ).getTime() -
            new Date(
              new Date().getFullYear(),
              new Date().getMonth(),
              new Date().getDate(),
            ).getTime()) /
            (24 * 60 * 60 * 1000),
        ),
      )
    : null

  const formattedDate = isValidDate
    ? harvestDate.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      })
    : 'Date to be confirmed'

  const journeySteps = [
    `1. Product harvested at ${listing.farmName} (${listing.location})`,
    `2. Product collected from farmer ${listing.farmerName}`,
    `3. Product processed & packed (${listing.category ?? 'Fresh Produce'})`,
    `4. Product transported via local fresh-chain`,
    `5. Product delivered to consumer`,
  ]

  return (
    <section className="detail-layout">
      <div>
        {listing.photoUrl ? (
          <img
            className="detail-image"
            src={listing.photoUrl}
            alt={listing.cropName}
          />
        ) : (
          <div className="detail-image-placeholder">No image available</div>
        )}

        <div className="detail-journey-box">
          <span className="eyebrow">FARM-TO-CONSUMER JOURNEY</span>
          <h3>How this harvest reaches you</h3>
          <ul className="detail-journey-list">
            {journeySteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="detail-content">
        <Link className="text-link" to="/">
          ← Back to marketplace
        </Link>
        <div style={{ marginTop: '14px' }}>
          <span className="eyebrow">
            {listing.category ?? 'HARVEST'} ·{' '}
            {daysUntilHarvest !== null
              ? daysUntilHarvest > 0
                ? `${daysUntilHarvest} DAYS UNTIL HARVEST`
                : 'READY TO HARVEST'
              : 'FRESH HARVEST'}
          </span>
        </div>
        <h1>{listing.cropName}</h1>
        <p className="detail-price">
          ₹{listing.pricePerKg} <span>/ kg</span>
        </p>
        <p>
          {listing.notes ??
            `Fresh ${listing.cropName.toLowerCase()} from ${listing.farmName}.`}
        </p>
        <p className="product-location">
          {listing.availableKg} kg available of {listing.yieldKg} kg ·{' '}
          {listing.location} · Harvest {formattedDate}
        </p>
        {farmer && (
          <Link className="farmer-inline" to={`/farmers/${farmer.id}`}>
            {farmer.avatarUrl && <img src={farmer.avatarUrl} alt="" />}
            <span>
              Grown by <strong>{farmer.name}</strong> · {farmer.farmName}
            </span>
          </Link>
        )}
        <BookingForm listing={listing} />
      </div>
    </section>
  )
}