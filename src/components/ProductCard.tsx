
import { Link } from 'react-router-dom'
import type { HarvestListing } from '../features/types'

type ProductCardProps = {
  listing: HarvestListing
}

export function ProductCard({ listing }: ProductCardProps) {
  const daysLeft = Math.max(
    0,
    Math.ceil(
      (new Date(listing.harvestDate).getTime() - Date.now()) /
      (1000 * 60 * 60 * 24)
    )
  )

  return (
    <article className="product-card">

      <Link
        className="product-image-link"
        to={`/products/${listing.id}`}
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
            <Link to={`/products/${listing.id}`}>
              {listing.cropName}
            </Link>
          </h3>

          <span className="product-price">
            ₹{listing.pricePerKg}
            <small> / kg</small>
          </span>
        </div>

        <p className="product-location">
          {listing.location}
        </p>

        <p>
          Farmer: {listing.farmerName}
        </p>

        <p>
          Available: {listing.availableKg} kg
        </p>

        <p className="harvest-countdown">
          {daysLeft === 0
            ? 'Harvest today'
            : `Harvest in ${daysLeft} days`}
        </p>

        <Link
          className="text-link"
          to={`/farmers/${listing.farmerId}`}
        >
          Meet the farmer →
        </Link>

      </div>
    </article>
  )
}
