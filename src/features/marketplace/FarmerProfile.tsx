import { Link, useParams } from 'react-router-dom'
import { ProductCard } from '../../components/ProductCard'
import { getFarmerById, getListingsByFarmer } from '../services/harvestService'

export function FarmerProfile() {
  const { farmerId = '' } = useParams()
  const farmer = getFarmerById(farmerId)
  if (!farmer) {
    return <section className="empty-state"><h1>Farmer not found</h1><Link className="text-link" to="/">Back to marketplace</Link></section>
  }

  const listings = getListingsByFarmer(farmer.id)
  return (
    <section className="profile-page">
      <div className="profile-intro">
        {farmer.avatarUrl && <img src={farmer.avatarUrl} alt={farmer.name} />}
        <div>
          <span className="eyebrow">YOUR LOCAL GROWER</span>
          <h1>{farmer.name}</h1>
          <p>{farmer.farmName} · {farmer.location}</p>
          <p>{farmer.bio}</p>
          {farmer.rating && <p>Farmer rating: {farmer.rating} / 5</p>}
        </div>
      </div>
      {farmer.landPhotoUrls.length > 0 && (
        <div className="farmer-gallery" aria-label="Farm photos">
          {farmer.landPhotoUrls.map((photoUrl) => <img key={photoUrl} src={photoUrl} alt={`${farmer.farmName} land`} />)}
        </div>
      )}
      <div className="section-heading"><div><span className="eyebrow">FRESH FROM THE FARM</span><h2>Available harvests</h2></div></div>
      <div className="product-grid">
        {listings.length
          ? listings.map((listing) => <ProductCard key={listing.id} listing={listing} />)
          : <p className="empty-state">This farmer has no current listings.</p>}
      </div>
    </section>
  )
}
