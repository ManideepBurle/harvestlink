import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ProductCard } from '../../components/ProductCard'
import { getListings } from '../services/harvestService'
import type { HarvestListing } from '../types'

export function Marketplace() {
  const [listings, setListings] = useState<HarvestListing[]>([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getListings().then((items) => {
      if (active) setListings(items)
    }).catch((loadError: unknown) => {
      if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load harvests.')
    }).finally(() => {
      if (active) setLoaded(true)
    })
    return () => { active = false }
  }, [])

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-dot" /> FRESH FROM YOUR COMMUNITY</span>
          <h1>Good food<br />starts <em>close to home.</em></h1>
          <p>Meet the growers behind your food. Find fresh, seasonal harvests from farms in your neighborhood.</p>
          <Link className="button button--primary" to="#harvests">Explore this week’s harvest <span aria-hidden="true">↓</span></Link>
          <div className="hero-note"><span className="avatar-stack" aria-hidden="true"><i>M</i><i>J</i><i>A</i></span><span>Grown with care, shared with neighbors</span></div>
        </div>
        <div className="hero-art">
          <img src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1100&q=85" alt="Fresh produce at a local market" />
          <span className="art-note"><span aria-hidden="true">✳</span> Picked with purpose</span>
        </div>
      </section>
      <section className="market-section" id="harvests">
        <div className="section-heading">
          <div><span className="eyebrow">IN SEASON, NEAR YOU</span><h2>This week’s harvest</h2></div>
          <span className="location-pill"><span aria-hidden="true">⌖</span> Bay Area, California</span>
        </div>
        <div className="product-grid">
          {error
            ? <p className="form-error" role="alert">{error}</p>
            : !loaded
              ? <p className="empty-state" aria-live="polite">Loading harvests…</p>
            : listings.length
            ? listings.map((listing) => <ProductCard key={listing.id} listing={listing} />)
            : <p className="empty-state">No harvests are listed yet. Check back soon.</p>}
        </div>
      </section>
    </>
  )
}
