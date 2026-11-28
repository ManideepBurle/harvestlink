import { Link } from 'react-router-dom'
import type { HarvestListing } from '../features/types'

export function ProductCard({ listing }: { listing: HarvestListing }) {
  const harvestDate = new Date(listing.harvestDate)
  const formattedDate = Number.isNaN(harvestDate.getTime())
    ? 'Date to be confirmed'
    : harvestDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

  return (
    <article className="product-card">
      <Link className="product-image-link" to={`/products/${listing.id}`} aria-label={`View ${listing.cropName}`}>
        <img className="product-image" src={listing.photoUrl ?? '/favicon.svg'} alt={listing.cropName} />
        <span className="image-tag">{listing.category ?? 'Harvest'}</span>
      </Link>
      <div className="product-card-body">
        <div className="product-title-row">
          <h3><Link to={`/products/${listing.id}`}>{listing.cropName}</Link></h3>
          <span className="product-price">₹{listing.pricePerKg}<small> / kg</small></span>
        </div>
        <p className="product-location">{listing.location} · Harvest {formattedDate}</p>
        <p className="product-description">{listing.notes ?? `${listing.availableKg} kg available from ${listing.farmName}.`}</p>
        <Link className="text-link" to={`/farmers/${listing.farmerId}`}>Meet {listing.farmerName} <span aria-hidden="true">→</span></Link>
      </div>
    </article>
  )
}
