import { Link } from 'react-router-dom'
import { getHarvests } from '../services/harvestService'
import { getBookings } from '../services/bookingService'

export function FarmerDashboard() {
  const listings = getHarvests()
  const bookings = getBookings()
  return (
    <section className="dashboard">
      <div className="dashboard-heading">
        <div><span className="eyebrow">YOUR FARM, YOUR WAY</span><h1>Farmer dashboard</h1><p>Share what’s growing and connect with your community.</p></div>
        <Link className="button button--primary" to="/farmer/harvest/new">+ Add a harvest</Link>
      </div>
      <div className="dashboard-stats"><div><span>Active harvests</span><strong>{listings.length}</strong></div><div><span>Community bookings</span><strong>{bookings.length}</strong></div><div><span>Local reach</span><strong>12 mi</strong></div></div>
      <div className="section-heading"><div><span className="eyebrow">WHAT’S GROWING</span><h2>Your listings</h2></div><Link className="text-link" to="/farmer/voice-listing">Create with your voice →</Link></div>
      <div className="dashboard-list">{listings.map((harvest) => <article className="dashboard-item" key={harvest.id}><img src={harvest.imageUrl} alt="" /><div><strong>{harvest.name}</strong><span>{harvest.quantity} {harvest.unit} · {harvest.location}</span></div><strong>${harvest.price} / {harvest.unit}</strong></article>)}</div>
    </section>
  )
}
