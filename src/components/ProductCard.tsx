import { Link } from 'react-router-dom'
import type { HarvestListing } from '../features/types'

type ProductCardProps = {
  listing: HarvestListing
}

export function ProductCard({ listing }: ProductCardProps) {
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

  return (
    <article className="product-card">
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

        <p>Farmer: {listing.farmerName}</p>
        <p>Available: {listing.availableKg} kg</p>

        {daysLeft !== null && (
          <p className="harvest-countdown">
            {daysLeft === 0 ? 'Harvest today' : `Harvest in ${daysLeft} days`}
          </p>
        )}

        <Link className="text-link" to={`/farmers/${listing.farmerId}`}>
          Meet {listing.farmerName} <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  )
}