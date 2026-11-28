import { Link, useParams } from 'react-router-dom'
import { BookingForm } from '../bookings/BookingForm'
import { getFarmerById, getListingById } from '../services/harvestService'

export function ProductDetails() {
  const { productId = '' } = useParams()
  const listing = getListingById(productId)

  if (!listing) {
    return <section className="empty-state"><h1>Harvest not found</h1><Link className="text-link" to="/">Back to marketplace</Link></section>
  }

  const farmer = getFarmerById(listing.farmerId)
  const harvestDate = new Date(listing.harvestDate)
  const daysUntilHarvest = Math.ceil(
    (new Date(harvestDate.getFullYear(), harvestDate.getMonth(), harvestDate.getDate()).getTime() -
      new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()).getTime()) /
      (24 * 60 * 60 * 1000),
  )

  return (
    <section className="detail-layout">
      <img className="detail-image" src={listing.photoUrl ?? '/favicon.svg'} alt={listing.cropName} />
      <div className="detail-content">
        <span className="eyebrow">{listing.category ?? 'HARVEST'} · {daysUntilHarvest > 0 ? `${daysUntilHarvest} DAYS UNTIL HARVEST` : 'READY TO HARVEST'}</span>
        <h1>{listing.cropName}</h1>
        <p className="detail-price">₹{listing.pricePerKg} <span>/ kg</span></p>
        <p>{listing.notes ?? `Fresh ${listing.cropName.toLowerCase()} from ${listing.farmName}.`}</p>
        <p className="product-location">{listing.availableKg} kg available of {listing.yieldKg} kg · {listing.location}</p>
        {farmer && (
          <Link className="farmer-inline" to={`/farmers/${farmer.id}`}>
            {farmer.avatarUrl && <img src={farmer.avatarUrl} alt="" />}
            <span>Grown by <strong>{farmer.name}</strong> · {farmer.farmName}</span>
          </Link>
        )}
        <BookingForm listing={listing} />
      </div>
    </section>
  )
}
