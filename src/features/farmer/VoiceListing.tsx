
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'

type ParsedListing = {
  cropName: string
  yieldKg: string
  pricePerKg: string
  harvestDate: string
  category: string
  location: string
  notes: string
}

type SpeechResult = {
  transcript: string
}

type SpeechRecognitionEventLike = {
  resultIndex?: number
  results: ArrayLike<ArrayLike<SpeechResult>>
}

type SpeechRecognitionLike = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike
  webkitSpeechRecognition?: new () => SpeechRecognitionLike
}

const LANGUAGES = [
  { label: 'English (India)', value: 'en-IN' },
  { label: 'Hindi', value: 'hi-IN' },
  { label: 'Telugu', value: 'te-IN' },
  { label: 'Tamil', value: 'ta-IN' },
  { label: 'Kannada', value: 'kn-IN' },
]

const EMPTY_LISTING: ParsedListing = {
  cropName: '',
  yieldKg: '',
  pricePerKg: '',
  harvestDate: '',
  category: 'Other',
  location: '',
  notes: '',
}

const REQUIRED_FIELDS: Array<keyof ParsedListing> = [
  'cropName',
  'yieldKg',
  'pricePerKg',
  'harvestDate',
  'location',
]

function localDateString(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function getCategory(text: string) {
  const value = text.toLowerCase()

  if (
    /tomato|potato|onion|carrot|cabbage|spinach|brinjal|chilli|pepper|cauliflower|vegetable/.test(
      value,
    )
  ) {
    return 'Vegetables'
  }

  if (
    /mango|apple|banana|orange|grape|papaya|guava|watermelon|fruit/.test(
      value,
    )
  ) {
    return 'Fruit'
  }

  if (/rice|wheat|corn|maize|millet|paddy|grain/.test(value)) {
    return 'Grains & Corn'
  }

  if (/mint|coriander|basil|herb|parsley/.test(value)) {
    return 'Herbs'
  }

  return 'Other'
}

function parseHarvestDescription(text: string): ParsedListing {
  const result: ParsedListing = {
    ...EMPTY_LISTING,
    notes: text.trim(),
  }

  // Extract quantity, for example: 50 kg
  const yieldMatch = text.match(
    /(\d+(?:\.\d+)?)\s*(?:kg|kilograms?)/i,
  )

  if (yieldMatch) {
    result.yieldKg = yieldMatch[1]
  }

  // Extract price, for example: ₹30 or 30 rupees per kg
  const priceMatch =
    text.match(/(?:₹|rs\.?|rupees?)\s*(\d+(?:\.\d+)?)/i) ||
    text.match(/(\d+(?:\.\d+)?)\s*(?:rupees?\s*)?(?:per|\/)\s*kg/i)

  if (priceMatch) {
    result.pricePerKg = priceMatch[1]
  }

  // Extract an explicit date
  const isoDateMatch = text.match(/\b\d{4}-\d{2}-\d{2}\b/)

  if (isoDateMatch) {
    result.harvestDate = isoDateMatch[0]
  } else {
    const lowerText = text.toLowerCase()
    const today = new Date()

    if (/\btoday\b/.test(lowerText)) {
      result.harvestDate = localDateString(today)
    } else if (/\btomorrow\b/.test(lowerText)) {
      today.setDate(today.getDate() + 1)
      result.harvestDate = localDateString(today)
    } else {
      const daysMatch = lowerText.match(/\bin\s+(\d+)\s+days?\b/)

      if (daysMatch) {
        today.setDate(today.getDate() + Number(daysMatch[1]))
        result.harvestDate = localDateString(today)
      }
    }
  }

  // Detect category
  result.category = getCategory(text)

  // Try to identify a location after "in", "at", or "near"
  const locationMatch = text.match(
    /\b(?:in|at|near)\s+([A-Z][a-zA-Z]+(?:[\s,]+[A-Z][a-zA-Z]+)*)/,
  )

  if (locationMatch) {
    result.location = locationMatch[1].trim()
  }

  // Remove common listing details to get a possible crop name
  let cropText = text
    .replace(/(?:₹|rs\.?|rupees?)\s*\d+(?:\.\d+)?/gi, '')
    .replace(/\d+(?:\.\d+)?\s*(?:kg|kilograms?)/gi, '')
    .replace(/\d+(?:\.\d+)?\s*(?:rupees?\s*)?(?:per|\/)\s*kg/gi, '')
    .replace(/\b(?:today|tomorrow|in\s+\d+\s+days?)\b/gi, '')
    .replace(/\b\d{4}-\d{2}-\d{2}\b/g, '')
    .replace(/\b(?:ready|available|harvest|harvesting|fresh|my farm|farm)\b/gi, '')
    .replace(/\b(?:in|at|near)\s+[A-Z][a-zA-Z]+(?:[\s,]+[A-Z][a-zA-Z]+)*/g, '')
    .replace(/\s+/g, ' ')
    .trim()

  // Remove common introductory phrases
  cropText = cropText.replace(
    /^(?:i have|we have|i am selling|we are selling|selling|my crop is|the crop is)\s+/i,
    '',
  )

  if (cropText) {
    result.cropName = cropText
      .split(/[,.]/)[0]
      .trim()
      .replace(/\b\w/g, (letter) => letter.toUpperCase())
  }

  return result
}

function getMissingFields(listing: ParsedListing) {
  const labels: Record<keyof ParsedListing, string> = {
    cropName: 'Crop name',
    yieldKg: 'Quantity',
    pricePerKg: 'Price per kg',
    harvestDate: 'Harvest date',
    category: 'Category',
    location: 'Farm location',
    notes: 'Description',
  }

  return REQUIRED_FIELDS
    .filter((field) => !String(listing[field]).trim())
    .map((field) => labels[field])
}

export function VoiceListing() {
  const navigate = useNavigate()

  const [description, setDescription] = useState('')
  const [language, setLanguage] = useState('en-IN')
  const [listening, setListening] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [parsed, setParsed] = useState<ParsedListing | null>(null)
  const [error, setError] = useState('')
  const [photoDataUrl, setPhotoDataUrl] = useState('')
  const [photoName, setPhotoName] = useState('')

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const mediaStreamRef = useRef<MediaStream | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const animationRef = useRef<number | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)

  const [waveform, setWaveform] = useState<number[]>(
    Array(24).fill(5),
  )

  const missingFields = parsed ? getMissingFields(parsed) : []

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as SpeechWindow).SpeechRecognition ||
        (window as SpeechWindow).webkitSpeechRecognition,
    )

  // Stop waveform and release microphone resources
  function stopWaveform() {
    if (animationRef.current !== null) {
      cancelAnimationFrame(animationRef.current)
      animationRef.current = null
    }

    mediaStreamRef.current?.getTracks().forEach((track) => {
      track.stop()
    })

    mediaStreamRef.current = null

    if (audioContextRef.current) {
      void audioContextRef.current.close()
      audioContextRef.current = null
    }

    analyserRef.current = null
    setWaveform(Array(24).fill(5))
  }

  // Create a live microphone waveform
  async function startWaveform() {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        return
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      })

      mediaStreamRef.current = stream

      const audioContext = new AudioContext()
      audioContextRef.current = audioContext

      const analyser = audioContext.createAnalyser()
      analyser.fftSize = 64
      analyser.smoothingTimeConstant = 0.8

      const source = audioContext.createMediaStreamSource(stream)
      source.connect(analyser)

      analyserRef.current = analyser

      const data = new Uint8Array(analyser.frequencyBinCount)

      const updateWaveform = () => {
        if (!analyserRef.current) return

        analyserRef.current.getByteFrequencyData(data)

        const bars = Array.from(data).map((value) =>
          Math.max(5, Math.min(48, value / 2)),
        )

        setWaveform(bars.slice(0, 24))

        animationRef.current = requestAnimationFrame(updateWaveform)
      }

      updateWaveform()
    } catch (err) {
      console.warn('Waveform microphone access unavailable:', err)
      // Speech recognition can still work without the visual waveform.
    }
  }

  // Clean up when leaving the page
  useEffect(() => {
    return () => {
      recognitionRef.current?.stop()
      stopWaveform()
    }
  }, [])

  function startListening() {
    setError('')

    if (!speechSupported) {
      setError(
        'Speech recognition is not supported in this browser. Please use Google Chrome or enter the description manually.',
      )
      return
    }

    const SpeechRecognitionConstructor =
      (window as SpeechWindow).SpeechRecognition ||
      (window as SpeechWindow).webkitSpeechRecognition

    if (!SpeechRecognitionConstructor) return

    try {
      const recognition = new SpeechRecognitionConstructor()

      recognition.lang = language
      recognition.continuous = false
      recognition.interimResults = false

      recognition.onresult = (event) => {
        const startIndex = event.resultIndex ?? 0
        let transcript = ''

        for (let i = startIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript
        }

        setDescription((previous) =>
          `${previous} ${transcript}`.trim(),
        )
      }

      recognition.onerror = (event) => {
        const messages: Record<string, string> = {
          'not-allowed':
            'Microphone permission denied. Please allow microphone access in your browser.',
          'no-speech':
            'No speech detected. Please speak clearly and try again.',
          'audio-capture':
            'No microphone was found. Check your microphone connection.',
          network:
            'Your browser could not connect to its speech recognition service. This service requires internet access and may be unavailable even when other sites load. Try again in Chrome or Edge on HTTPS or localhost, check your connection, and allow microphone access. You can also type your description below.',
          aborted: 'Voice recording was cancelled.',
        }

        setError(
          messages[event.error] ||
            `Speech recognition error: ${event.error}`,
        )

        setListening(false)
        stopWaveform()
      }

      recognition.onend = () => {
        setListening(false)
        stopWaveform()
      }

      recognitionRef.current = recognition
      recognition.start()
      setListening(true)

      void startWaveform()
    } catch (err) {
      console.error(err)
      setListening(false)
      stopWaveform()
      setError('Unable to start recording. Please try again.')
    }
  }

  function stopListening() {
    recognitionRef.current?.stop()
    setListening(false)
    stopWaveform()
  }

  // Local extraction is used if no AI endpoint is configured.
  async function analyzeDescription() {
    if (!description.trim()) {
      setError('Please enter or record a harvest description first.')
      return
    }

    setError('')
    setAnalyzing(true)

    try {
      const endpoint = import.meta.env.VITE_HARVEST_AI_ENDPOINT

      if (endpoint) {
        try {
          const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              description,
              language,
            }),
          })

          if (!response.ok) {
            throw new Error('AI extraction request failed')
          }

          const data = await response.json()

          const extracted = data.parsedListing || data

          const localResult = parseHarvestDescription(description)

          setParsed({
            cropName: String(
              extracted.cropName ?? localResult.cropName,
            ),
            yieldKg: String(
              extracted.yieldKg ?? localResult.yieldKg,
            ),
            pricePerKg: String(
              extracted.pricePerKg ?? localResult.pricePerKg,
            ),
            harvestDate: String(
              extracted.harvestDate ?? localResult.harvestDate,
            ),
            category: String(
              extracted.category ?? localResult.category,
            ),
            location: String(
              extracted.location ?? localResult.location,
            ),
            notes: String(extracted.notes ?? description),
          })

          return
        } catch (aiError) {
          console.warn(
            'AI extraction unavailable. Using local extraction.',
            aiError,
          )
        }
      }

      setParsed(parseHarvestDescription(description))
    } catch (err) {
      console.error(err)
      setError('Unable to analyze the description. Please try again.')
    } finally {
      setAnalyzing(false)
    }
  }

  function updateParsed(
    field: keyof ParsedListing,
    value: string,
  ) {
    setParsed((previous) =>
      previous
        ? {
            ...previous,
            [field]: value,
          }
        : previous,
    )
  }

  // Upload and preview crop photo
  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]

    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Photo size must be less than 5 MB.')
      return
    }

    const reader = new FileReader()

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result)
        setPhotoName(file.name)
        setError('')
      }
    }

    reader.onerror = () => {
      setError('Unable to read this image. Please try another photo.')
    }

    reader.readAsDataURL(file)
  }

  function removePhoto() {
    setPhotoDataUrl('')
    setPhotoName('')

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  function continueToForm() {
    if (!parsed) {
      setError('Please analyze your description first.')
      return
    }

    const missing = getMissingFields(parsed)

    if (missing.length > 0) {
      setError(
        `Please complete these fields: ${missing.join(', ')}`,
      )
      return
    }

    const yieldValue = Number(parsed.yieldKg)
    const priceValue = Number(parsed.pricePerKg)

    if (!Number.isFinite(yieldValue) || yieldValue <= 0) {
      setError('Please enter a valid quantity greater than zero.')
      return
    }

    if (!Number.isFinite(priceValue) || priceValue <= 0) {
      setError('Please enter a valid price greater than zero.')
      return
    }

    navigate('/farmer/harvest/new', {
      state: {
        description,
        parsedListing: parsed,
        photoDataUrl,
      },
    })
  }

  return (
    <section className="voice-listing-page">
      <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-8">
        {/* Header */}
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-green-700">
            HarvestLink Farmer Tools
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            Create Listing with Your Voice
          </h1>

          <p className="mt-2 text-gray-600">
            Speak naturally about your harvest. Review the extracted
            details and publish your listing.
          </p>
        </div>

        {/* Voice input card */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm md:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold text-gray-900">
              1. Describe Your Harvest
            </h2>

            <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
              Voice enabled
            </span>
          </div>

          <label
            htmlFor="voice-language"
            className="mt-5 block text-sm font-medium text-gray-700"
          >
            Select your speaking language
          </label>

          <select
            id="voice-language"
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
            disabled={listening}
            className="mt-2 w-full rounded-lg border border-gray-300 bg-white p-3 outline-none focus:border-green-600"
          >
            {LANGUAGES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <label
            htmlFor="harvest-description"
            className="mt-5 block text-sm font-medium text-gray-700"
          >
            Your harvest description
          </label>

          <textarea
            id="harvest-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Example: I have 50 kg of fresh tomatoes at 30 rupees per kg, ready tomorrow. My farm is in Hyderabad."
            rows={5}
            className="mt-2 w-full resize-y rounded-xl border border-gray-300 p-4 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
          />

          {/* Recording controls */}
          <div className="mt-4 flex flex-wrap gap-3">
            {!listening ? (
              <button
                type="button"
                onClick={startListening}
                className="rounded-lg bg-green-700 px-5 py-3 font-semibold text-white transition hover:bg-green-800"
              >
                🎙️ Start Speaking
              </button>
            ) : (
              <button
                type="button"
                onClick={stopListening}
                className="rounded-lg bg-red-600 px-5 py-3 font-semibold text-white transition hover:bg-red-700"
              >
                ⏹ Stop Recording
              </button>
            )}

            <button
              type="button"
              onClick={analyzeDescription}
              disabled={analyzing || listening || !description.trim()}
              className="rounded-lg border border-green-700 px-5 py-3 font-semibold text-green-800 transition hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {analyzing ? 'Analyzing...' : '✨ Analyze Description'}
            </button>
          </div>

          {/* Live waveform */}
          {listening && (
            <div className="mt-6 rounded-xl bg-green-50 p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-green-800">
                  Listening to your voice...
                </p>

                <span className="flex items-center gap-2 text-xs font-medium text-red-600">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
                  LIVE
                </span>
              </div>

              <div className="mt-4 flex h-14 items-center justify-center gap-1">
                {waveform.map((height, index) => (
                  <div
                    key={index}
                    className="w-1.5 rounded-full bg-green-600 transition-all duration-100"
                    style={{ height: `${height}px` }}
                  />
                ))}
              </div>

              <p className="mt-2 text-center text-xs text-green-700">
                Speak clearly. Press Stop Recording when finished.
              </p>
            </div>
          )}

          {!speechSupported && (
            <p className="mt-4 rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800">
              Voice recognition is not supported in this browser.
              You can still type your description manually.
            </p>
          )}

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>
          )}
        </div>

        {/* Photo upload */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm md:p-7">
          <h2 className="text-xl font-semibold text-gray-900">
            2. Add Crop Photo
          </h2>

          <p className="mt-2 text-sm text-gray-600">
            Upload a clear photo of your harvested crop. Maximum size: 5 MB.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            className="hidden"
          />

          {!photoDataUrl ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 w-full rounded-xl border-2 border-dashed border-gray-300 p-8 text-center transition hover:border-green-600 hover:bg-green-50"
            >
              <span className="text-3xl">📷</span>
              <span className="mt-2 block font-semibold text-gray-800">
                Upload Crop Photo
              </span>
              <span className="mt-1 block text-sm text-gray-500">
                JPG, PNG or other image formats
              </span>
            </button>
          ) : (
            <div className="mt-4 rounded-xl border border-gray-200 p-3">
              <img
                src={photoDataUrl}
                alt="Selected crop preview"
                className="max-h-64 w-full rounded-lg object-cover"
              />

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-gray-600">
                  {photoName}
                </p>

                <button
                  type="button"
                  onClick={removePhoto}
                  className="text-sm font-semibold text-red-600 hover:text-red-700"
                >
                  Remove Photo
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Extracted listing */}
        {parsed && (
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm md:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-semibold text-gray-900">
                3. Review Extracted Details
              </h2>

              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                Editable
              </span>
            </div>

            <p className="mt-2 text-sm text-gray-600">
              Check the information below and correct anything that
              was not recognized properly.
            </p>

            {missingFields.length > 0 ? (
              <div className="mt-4 rounded-lg bg-yellow-50 p-4">
                <p className="font-semibold text-yellow-800">
                  Missing information
                </p>

                <ul className="mt-2 list-inside list-disc text-sm text-yellow-700">
                  {missingFields.map((field) => (
                    <li key={field}>{field}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="mt-4 rounded-lg bg-green-50 p-3 text-sm font-medium text-green-800">
                ✓ All required fields have been filled.
              </div>
            )}

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Crop Name
                </label>
                <input
                  value={parsed.cropName}
                  onChange={(event) =>
                    updateParsed('cropName', event.target.value)
                  }
                  placeholder="Example: Tomato"
                  className="mt-1 w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-green-600"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">
                  Category
                </label>
                <select
                  value={parsed.category}
                  onChange={(event) =>
                    updateParsed('category', event.target.value)
                  }
                  className="mt-1 w-full rounded-lg border border-gray-300 bg-white p-3 outline-none focus:border-green-600"
                >
                  <option value="Vegetables">Vegetables</option>
                  <option value="Fruit">Fruit</option>
                  <option value="Grains & Corn">Grains & Corn</option>
                  <option value="Herbs">Herbs</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">
                  Quantity (kg)
                </label>
                <input
                  type="number"
                  min="1"
                  value={parsed.yieldKg}
                  onChange={(event) =>
                    updateParsed('yieldKg', event.target.value)
                  }
                  placeholder="Example: 50"
                  className="mt-1 w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-green-600"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">
                  Price per kg (₹)
                </label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={parsed.pricePerKg}
                  onChange={(event) =>
                    updateParsed('pricePerKg', event.target.value)
                  }
                  placeholder="Example: 30"
                  className="mt-1 w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-green-600"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">
                  Harvest Date
                </label>
                <input
                  type="date"
                  value={parsed.harvestDate}
                  onChange={(event) =>
                    updateParsed('harvestDate', event.target.value)
                  }
                  className="mt-1 w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-green-600"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">
                  Farm Location
                </label>
                <input
                  value={parsed.location}
                  onChange={(event) =>
                    updateParsed('location', event.target.value)
                  }
                  placeholder="Example: Hyderabad"
                  className="mt-1 w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-green-600"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-sm font-medium text-gray-700">
                  Additional Notes
                </label>
                <textarea
                  value={parsed.notes}
                  onChange={(event) =>
                    updateParsed('notes', event.target.value)
                  }
                  rows={3}
                  className="mt-1 w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-green-600"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={continueToForm}
              className="mt-6 w-full rounded-xl bg-green-700 px-6 py-4 font-semibold text-white transition hover:bg-green-800"
            >
              Continue to Harvest Form →
            </button>
          </div>
        )}

        <p className="text-center text-xs text-gray-500">
          Please review all extracted details before publishing your harvest.
        </p>
      </div>
    </section>
  )
}
