import { useState } from 'react'
import { Link } from 'react-router-dom'

type SpeechRecognitionLike = {
  lang: string
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start: () => void
}

export function VoiceListing() {
  const [description, setDescription] = useState('')
  const [listening, setListening] = useState(false)
  const supported = typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)

  function startListening() {
    const speechWindow = window as Window & {
      SpeechRecognition?: new () => SpeechRecognitionLike
      webkitSpeechRecognition?: new () => SpeechRecognitionLike
    }
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition
    if (!Recognition) return
    const recognition = new Recognition()
    recognition.lang = 'en-US'
    recognition.onresult = (event) => {
      setDescription((current) => `${current} ${event.results[0][0].transcript}`.trim())
      setListening(false)
    }
    recognition.onerror = () => setListening(false)
    recognition.onend = () => setListening(false)
    recognition.start()
    setListening(true)
  }

  return (
    <section className="form-page voice-page">
      <span className="eyebrow">A QUICKER WAY TO LIST</span><h1>Tell us what you’ve harvested.</h1>
      <p>Use your voice to capture the details, then finish your listing when you’re ready.</p>
      <label className="voice-input">Harvest description<textarea rows={5} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe what’s fresh on your farm today..." /></label>
      {supported ? <button className={`voice-button ${listening ? 'is-listening' : ''}`} onClick={startListening} type="button"><span aria-hidden="true">{listening ? '◉' : '🎙'}</span>{listening ? 'Listening…' : 'Start speaking'}</button> : <p className="voice-hint">Voice input isn’t available in this browser. You can type your description above.</p>}
      <Link className="button button--primary" to="/farmer/harvest/new" state={{ description }}>Continue to listing details <span aria-hidden="true">→</span></Link>
    </section>
  )
}
