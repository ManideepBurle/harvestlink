import { useEffect, useState, type FormEvent } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { loginUser, logoutUser, updateUserDetails } from '../features/services/authService'
import type { AuthUser, UserRole } from '../features/types'

interface NavbarProps {
  user: AuthUser | null
  onUserChange: (user: AuthUser | null) => void
}

export function Navbar({ user, onUserChange }: NavbarProps) {
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [now, setNow] = useState<Date>(() => new Date())
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<UserRole>('shopper')
  const [phone, setPhone] = useState('')
  const [location, setLocation] = useState('')
  const [farmName, setFarmName] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  function openProfile() {
    setName(user?.name ?? '')
    setEmail(user?.email ?? '')
    setRole(user?.role ?? 'shopper')
    setPhone(user?.phone ?? '')
    setLocation(user?.location ?? '')
    setFarmName(user?.farmName ?? '')
    setError('')
    setShowAuthModal(true)
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    try {
      const saved = user
        ? updateUserDetails({ name, email, role, phone, location, farmName })
        : loginUser({ name, email, role, phone, location, farmName })
      if (!saved) throw new Error('Your saved session expired. Please sign in again.')
      onUserChange(saved)
      setShowAuthModal(false)
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save your account details.')
    }
  }

  function handleLogout() {
    logoutUser()
    onUserChange(null)
    setShowAuthModal(false)
  }

  return (
    <>
      <header className="site-header">
        <Link className="brand" to="/" aria-label="HarvestLink home">
          <span className="brand-mark" aria-hidden="true">H</span>
          <span>harvest<span className="brand-accent">link</span></span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/" end>Marketplace</NavLink>
          {user?.role === 'farmer' && (
            <>
              <NavLink to="/farmer">Farmer dashboard</NavLink>
              <NavLink to="/farmer/voice-listing">Voice listing</NavLink>
            </>
          )}
          {user && <NavLink to="/bookings">Bookings</NavLink>}
        </nav>
        <div className="header-right-group">
          <span className="location-pill market-clock" title="Live market date and time">
            <span aria-hidden="true">🕒</span>
            {now.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
            {' · '}
            {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </span>
          <button className="header-cta" type="button" onClick={openProfile}>
            {user ? `${user.name} · Profile` : 'Login / Save details'}
          </button>
        </div>
      </header>

      {showAuthModal && (
        <div className="auth-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setShowAuthModal(false)
        }}>
          <section className="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-title">
            <h2 id="auth-title">{user ? 'Update your details' : 'Save your details'}</h2>
            <p className="auth-note">Demo profile only. This does not verify your identity or password.</p>
            <form className="auth-form" onSubmit={handleSave}>
              <label>Full name<input value={name} onChange={(event) => setName(event.target.value)} required autoComplete="name" /></label>
              <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" /></label>
              <label>Account type
                <select value={role} onChange={(event) => setRole(event.target.value === 'farmer' ? 'farmer' : 'shopper')}>
                  <option value="shopper">Shopper</option>
                  <option value="farmer">Farmer</option>
                </select>
              </label>
              {role === 'farmer' && (
                <label>Farm name<input value={farmName} onChange={(event) => setFarmName(event.target.value)} required /></label>
              )}
              <label>Phone<input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" /></label>
              <label>Location<input value={location} onChange={(event) => setLocation(event.target.value)} autoComplete="address-level2" /></label>
              {error && <p className="form-error" role="alert">{error}</p>}
              <div className="auth-actions">
                {user && <button className="button button--secondary" type="button" onClick={handleLogout}>Log out</button>}
                <button className="button button--secondary" type="button" onClick={() => setShowAuthModal(false)}>Cancel</button>
                <button className="button button--primary" type="submit">Save</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  )
}