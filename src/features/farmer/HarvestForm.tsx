import { useEffect, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button } from '../../components/Button'
import { getCurrentUser } from '../services/authService'
import { addListing } from '../services/harvestService'

type VoiceParsedListing = {
  cropName?: string
  yieldKg?: string | number
  pricePerKg?: string | number
  harvestDate?: string
  category?: string
  location?: string
  notes?: string
}

type VoiceRouteState = {
  description?: string
  parsedListing?: VoiceParsedListing
  photoDataUrl?: string
}

function localDateString(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function normalizeCategory(category?: string): string {
  switch (category?.toLowerCase().trim()) {
    case 'fruit':
    case 'fruits':
      return 'Fruit'

    case 'grain':
    case 'grains':
    case 'grains & corn':
      return 'Grains & Corn'

    case 'vegetable':
    case 'vegetables':
      return 'Vegetables'

    case 'herb':
    case 'herbs':
      return 'Herbs'

    default:
      return 'Other'
  }
}

export function HarvestForm() {
  const navigate = useNavigate()
  const location = useLocation()
  const [user, setUser] = useState<Awaited<ReturnType<typeof getCurrentUser>>>(null)
  const [error, setError] = useState('')

  // Receive voice listing information.
  const routeState = location.state as VoiceRouteState | null
  const parsedListing = routeState?.parsedListing

  const initialDescription =
    typeof routeState?.description === 'string'
      ? routeState.description
      : ''

  const initialCropName =
    typeof parsedListing?.cropName === 'string'
      ? parsedListing.cropName
      : ''

  const initialYield =
    parsedListing?.yieldKg != null
      ? String(parsedListing.yieldKg)
      : ''

  const initialPrice =
    parsedListing?.pricePerKg != null
      ? String(parsedListing.pricePerKg)
      : ''

  const initialHarvestDate =
    typeof parsedListing?.harvestDate === 'string'
      ? parsedListing.harvestDate.slice(0, 10)
      : ''

  const initialCategory = normalizeCategory(parsedListing?.category)

  const initialLocation =
    typeof parsedListing?.location === 'string' &&
    parsedListing.location.trim()
      ? parsedListing.location
      : user?.location ?? ''

  const initialNotes =
    typeof parsedListing?.notes === 'string' &&
    parsedListing.notes.trim()
      ? parsedListing.notes
      : initialDescription

  const initialPhotoUrl =
    typeof routeState?.photoDataUrl === 'string'
      ? routeState.photoDataUrl
      : ''

  const today = localDateString(new Date())

  const maxDate = new Date()
  maxDate.setDate(maxDate.getDate() + 7)

  useEffect(() => {
    getCurrentUser().then(setUser).catch((loadError: unknown) => {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load your account.')
    })
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (!user || user.role !== 'farmer' || !user.farmName) {
      setError(
        'Save a farmer profile with your farm name before publishing a listing.'
      )
      return
    }

    const data = new FormData(event.currentTarget)

    const cropName = String(data.get('cropName') ?? '').trim()
    const notes = String(data.get('notes') ?? '').trim()
    const locationName = String(data.get('location') ?? '').trim()
    const yieldKg = Number(data.get('yieldKg'))
    const pricePerKg = Number(data.get('pricePerKg'))
    const harvestDate = String(data.get('harvestDate') ?? '')
    const category = String(data.get('category') ?? 'Other')

    if (
      !cropName ||
      !notes ||
      !locationName ||
      !Number.isInteger(yieldKg) ||
      yieldKg < 1 ||
      !Number.isFinite(pricePerKg) ||
      pricePerKg <= 0 ||
      !harvestDate
    ) {
      setError(
        'Enter the crop, notes, location, a whole-number yield, a valid price, and harvest date.'
      )
      return
    }

    if (harvestDate < today || harvestDate > localDateString(maxDate)) {
      setError('Please select a harvest date within the next 7 days.')
      return
    }

    try {
      await addListing({
        farmerId: user.id,
        farmerName: user.name,
        farmName: user.farmName,
        location: locationName,
        cropName,
        category,
        yieldKg,
        pricePerKg,
        harvestDate: new Date(
          `${harvestDate}T12:00:00`
        ).toISOString(),

        photoUrl:
          initialPhotoUrl ||
          'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=85',

        notes,
      })

      navigate('/farmer')
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Unable to publish this harvest.'
      )
    }
  }

  return (
    <section className="form-page">
      <span className="eyebrow">SHARE WHAT'S GROWING</span>

      <h1>List a harvest</h1>

      <p>Tell your neighbors what's fresh and ready to pick up.</p>

      <form
        className="booking-form listing-form"
        onSubmit={handleSubmit}
      >
        <label>
          Crop name
          <input
            name="cropName"
            placeholder="e.g. Heirloom tomatoes"
            defaultValue={initialCropName}
            required
          />
        </label>

        <label>
          Harvest notes
          <textarea
            name="notes"
            rows={3}
            defaultValue={initialNotes}
            placeholder="What makes this harvest special?"
            required
          />
        </label>

        <div className="form-row">
          <label>
            Category
            <select
              name="category"
              defaultValue={initialCategory}
            >
              <option>Vegetables</option>
              <option>Fruit</option>
              <option>Grains & Corn</option>
              <option>Herbs</option>
              <option>Other</option>
            </select>
          </label>

          <label>
            Harvest date
            <input
              name="harvestDate"
              type="date"
              min={today}
              max={localDateString(maxDate)}
              defaultValue={initialHarvestDate}
              required
            />
          </label>
        </div>

        <div className="form-row">
          <label>
            Total yield (kg)
            <input
              name="yieldKg"
              type="number"
              min="1"
              step="1"
              defaultValue={initialYield}
              required
            />
          </label>

          <label>
            Price per kg (₹)
            <input
              name="pricePerKg"
              type="number"
              min="0.01"
              step="0.01"
              defaultValue={initialPrice}
              required
            />
          </label>
        </div>

        <label>
          Farm location
          <input
            name="location"
            defaultValue={initialLocation}
            placeholder="Village, district or city"
            required
          />
        </label>

        {initialPhotoUrl && (
          <div className="space-y-2">
            <p>Your crop photo</p>

            <img
              src={initialPhotoUrl}
              alt="Selected harvest"
              className="h-40 w-40 rounded-xl object-cover"
            />
          </div>
        )}

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <Button type="submit">
          Publish harvest <span aria-hidden="true">→</span>
        </Button>
      </form>
    </section>
  )
}
