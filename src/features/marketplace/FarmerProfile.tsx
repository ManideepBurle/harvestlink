import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ProductCard } from '../../components/ProductCard'
import { getFarmerById, getListingsByFarmer } from '../services/harvestService'
import type { Farmer, HarvestListing } from '../types'

export function FarmerProfile() {
  const { farmerId = '' } = useParams()
  const [farmer, setFarmer] = useState<Farmer>()
  const [listings, setListings] = useState<HarvestListing[]>([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoaded(false)
    setError('')
    getFarmerById(farmerId).then(async (result) => {
      if (!active) return
      setFarmer(result)
      setListings(result ? await getListingsByFarmer(result.id) : [])
    }).catch((loadError: unknown) => {
      if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load this farmer.')
    }).finally(() => {
      if (active) setLoaded(true)
    })
    return () => { active = false }
  }, [farmerId])

  if (error) {
    return <section className="empty-state"><p className="form-error" role="alert">{error}</p><Link className="text-link" to="/">Back to marketplace</Link></section>
  }
  if (!loaded) return <section className="empty-state" aria-live="polite">Loading farmer…</section>
  if (!farmer) {
    return <section className="empty-state"><h1>Farmer not found</h1><Link className="text-link" to="/">Back to marketplace</Link></section>
  }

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
