import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { HarvestListing } from '../features/types'

type ProductCardProps = {
  listing: HarvestListing
}

export function ProductCard({ listing }: ProductCardProps) {
  const [showJourney, setShowJourney] = useState(false)

  const harvestDate = new Date(listing.harvestDate)
  const isValidDate = !Number.isNaN(harvestDate.getTime())

  const daysLeft = isValidDate
    ? Math.max(
        0,
        Math.ceil(
          (harvestDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
        )
      )
    : null

  const formattedDate = isValidDate
    ? harvestDate.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      })
    : 'Date to be confirmed'

  const journeySteps = [
    {
      step: 1,
      title: 'Product harvested at farm',
      detail: `Harvested fresh at ${listing.farmName} in ${listing.location} (${formattedDate}).`,
      status: 'Completed',
    },
    {
      step: 2,
      title: 'Product collected from farmer',
      detail: `Collected directly from grower ${listing.farmerName} with freshness verification.`,
      status: 'Completed',
    },
    {
      step: 3,
      title: 'Product processed or packed',
      detail: `Sorted, weighed (${listing.availableKg} kg batch), and packed cleanly for market.`,
      status: 'Completed',
    },
    {
      step: 4,
      title: 'Product transported',
      detail: `In local transit from ${listing.location} to your neighborhood hub.`,
      status: 'In Progress',
    },
    {
      step: 5,
      title: 'Product delivered to consumer',
      detail: 'Delivered fresh to your doorstep or local pickup point upon order.',
      status: 'Next',
    },
  ]

  return (
    <>
      <article className="product-card">
        <div className="product-image-wrapper">
          <Link
            className="product-image-link"
            to={`/products/${listing.id}`}
            aria-label={`View ${listing.cropName}`}
          >
            {listing.photoUrl ? (
              <img
                className="product-image"
                src={listing.photoUrl}
                alt={listing.cropName}
              />
            ) : (
              <div className="product-image-placeholder">
                No image available
              </div>
            )}

            <span className="image-tag">
              {listing.category || 'Fresh Produce'}
            </span>
          </Link>

          <button
            type="button"
            className="journey-corner-btn"
            title="View Farm-to-Consumer Journey"
            aria-label={`View farm to consumer journey for ${listing.cropName}`}
            onClick={() => setShowJourney(true)}
          >
            <span aria-hidden="true">🌱</span> Journey
          </button>
        </div>

        <div className="product-card-body">
          <div className="product-title-row">
            <h3>
              <Link to={`/products/${listing.id}`}>{listing.cropName}</Link>
            </h3>

            <span className="product-price">
              ₹{listing.pricePerKg}
              <small> / kg</small>
            </span>
          </div>

          <p className="product-location">
            {listing.location} · Harvest {formattedDate}
          </p>

          {listing.notes && (
            <p className="product-description">{listing.notes}</p>
          )}

          <div className="product-meta-row">
            <span>Farmer: {listing.farmerName}</span>
            <span>{listing.availableKg} kg left</span>
          </div>

          {daysLeft !== null && (
            <p className="harvest-countdown">
              {daysLeft === 0 ? 'Harvest today' : `Harvest in ${daysLeft} days`}
            </p>
          )}

          <div className="product-card-footer">
            <Link className="text-link" to={`/products/${listing.id}`}>
              View details <span aria-hidden="true">→</span>
            </Link>
            <button
              type="button"
              className="journey-inline-link"
              onClick={() => setShowJourney(true)}
            >
              Trace origin
            </button>
          </div>
        </div>
      </article>

      {showJourney && (
        <div
          className="auth-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`journey-title-${listing.id}`}
          onClick={() => setShowJourney(false)}
        >
          <div
            className="auth-dialog journey-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="journey-dialog-header">
              <div>
                <span className="eyebrow">FARM-TO-CONSUMER TRACEABILITY</span>
                <h2 id={`journey-title-${listing.id}`}>{listing.cropName}</h2>
              </div>
              <button
                type="button"
                className="journey-close-btn"
                aria-label="Close journey popup"
                onClick={() => setShowJourney(false)}
              >
                ✕
              </button>
            </div>

            <p className="auth-note">
              Grown by <strong>{listing.farmerName}</strong> at{' '}
              <strong>{listing.farmName}</strong> ({listing.location})
            </p>

            <ol className="journey-timeline">
              {journeySteps.map((item) => (
                <li
                  key={item.step}
                  className={`journey-step ${
                    item.status === 'Completed'
                      ? 'is-completed'
                      : item.status === 'In Progress'
                        ? 'is-active'
                        : ''
                  }`}
                >
                  <div className="journey-step-marker">
                    {item.status === 'Completed' ? '✓' : item.step}
                  </div>
                  <div className="journey-step-content">
                    <div className="journey-step-top">
                      <strong>
                        {item.step}. {item.title}
                      </strong>
                      <span className="journey-step-badge">{item.status}</span>
                    </div>
                    <p>{item.detail}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="auth-actions">
              <button
                type="button"
                className="button button--primary"
                onClick={() => setShowJourney(false)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}