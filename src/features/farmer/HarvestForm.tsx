import { useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { addHarvest } from '../services/harvestService'
import type { Harvest } from '../types'

export function HarvestForm() {
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState('')
  const initialDescription = typeof location.state?.description === 'string' ? location.state.description : ''

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const price = Number(data.get('price'))
    const quantity = Number(data.get('quantity'))
    const name = String(data.get('name')).trim()
    const description = String(data.get('description')).trim()
    const locationName = String(data.get('location')).trim()
    if (!name || !description || !locationName) {
      setError('Complete the harvest name, description, and farm location.')
      return
    }
    if (!Number.isFinite(price) || price <= 0 || !Number.isInteger(quantity) || quantity < 1) {
      setError('Enter a price greater than zero and a whole-number quantity.')
      return
    }

    const harvest: Harvest = {
      id: `harvest-${Date.now()}`,
      name,
      description,
      category: String(data.get('category')),
      price,
      unit: String(data.get('unit')),
      quantity,
      location: locationName,
      farmerId: 'maria-garcia',
      imageUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=85',
      availableFrom: 'Today',
    }
    addHarvest(harvest)
    navigate('/farmer')
  }

  return (
    <section className="form-page">
      <span className="eyebrow">SHARE WHAT’S GROWING</span><h1>List a harvest</h1><p>Tell your neighbors what’s fresh and ready to pick up.</p>
      <form className="booking-form listing-form" onSubmit={handleSubmit}>
        <label>Harvest name<input name="name" placeholder="e.g. Heirloom tomatoes" required /></label>
        <label>Description<textarea name="description" rows={3} defaultValue={initialDescription} placeholder="What makes this harvest special?" required /></label>
        <div className="form-row">
          <label>Category<select name="category" defaultValue="Vegetables"><option>Vegetables</option><option>Fruit</option><option>Herbs</option><option>Flowers</option><option>Other</option></select></label>
          <label>Unit<select name="unit" defaultValue="lb"><option>lb</option><option>bunch</option><option>basket</option><option>dozen</option></select></label>
        </div>
        <div className="form-row">
          <label>Price per unit ($)<input name="price" type="number" min="0.01" step="0.01" required /></label>
          <label>Quantity available<input name="quantity" type="number" min="1" step="1" required /></label>
        </div>
        <label>Farm location<input name="location" placeholder="City, State" required /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <Button type="submit">Publish harvest <span aria-hidden="true">→</span></Button>
      </form>
    </section>
  )
}
