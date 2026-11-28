import { Link, useParams } from 'react-router-dom'
import { ProductCard } from '../../components/ProductCard'
import { getFarmerById, getHarvestsByFarmer } from '../services/harvestService'

export function FarmerProfile() {
  const { farmerId = '' } = useParams()
  const farmer = getFarmerById(farmerId)
  if (!farmer) return <section className="empty-state"><h1>Farmer not found</h1><Link className="text-link" to="/">Back to marketplace</Link></section>

  const listings = getHarvestsByFarmer(farmer.id)
  return (
    <section className="profile-page">
      <div className="profile-intro">
        <img src={farmer.avatarUrl} alt={farmer.name} />
        <div><span className="eyebrow">YOUR LOCAL GROWER</span><h1>{farmer.name}</h1><p>{farmer.location}</p><p>{farmer.bio}</p></div>
      </div>
      <div className="section-heading"><div><span className="eyebrow">FRESH FROM THE FARM</span><h2>Available harvests</h2></div></div>
      <div className="product-grid">{listings.map((harvest) => <ProductCard key={harvest.id} harvest={harvest} />)}</div>
    </section>
  )
}
