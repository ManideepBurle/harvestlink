import { Link, useParams } from 'react-router-dom'
import { BookingForm } from '../bookings/BookingForm'
import { getFarmerById, getHarvestById } from '../services/harvestService'

export function ProductDetails() {
  const { productId = '' } = useParams()
  const harvest = getHarvestById(productId)

  if (!harvest) return <section className="empty-state"><h1>Harvest not found</h1><Link className="text-link" to="/">Back to marketplace</Link></section>

  const farmer = getFarmerById(harvest.farmerId)
  return (
    <section className="detail-layout">
      <img className="detail-image" src={harvest.imageUrl} alt={harvest.name} />
      <div className="detail-content">
        <span className="eyebrow">{harvest.category} · AVAILABLE {harvest.availableFrom.toUpperCase()}</span>
        <h1>{harvest.name}</h1>
        <p className="detail-price">${harvest.price} <span>/ {harvest.unit}</span></p>
        <p>{harvest.description}</p>
        <p className="product-location">{harvest.quantity} {harvest.unit} available · {harvest.location}</p>
        {farmer && <Link className="farmer-inline" to={`/farmers/${farmer.id}`}><img src={farmer.avatarUrl} alt="" /><span>Grown by <strong>{farmer.name}</strong></span></Link>}
        <BookingForm harvest={harvest} />
      </div>
    </section>
  )
}
