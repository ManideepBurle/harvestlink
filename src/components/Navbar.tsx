import { useEffect, useState, type FormEvent } from 'react'
import { Link, NavLink } from 'react-router-dom'
import {
  AccountProfileMissingError,
  completeMissingAccountProfile,
  logoutUser,
  sendPasswordResetEmail,
  signUpWithEmailPassword,
  signInWithEmailPassword,
  updatePassword,
} from '../features/services/authService'
import type { AuthUser, UserRole } from '../features/types'

interface NavbarProps {
  user: AuthUser | null
  onUserChange: (user: AuthUser | null) => void
  passwordRecovery: boolean
  onPasswordRecoveryComplete: () => void
}

export function Navbar({ user, onUserChange, passwordRecovery, onPasswordRecoveryComplete }: NavbarProps) {
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [now, setNow] = useState<Date>(() => new Date())
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [role, setRole] = useState<UserRole>('shopper')
  const [phone, setPhone] = useState('')
  const [location, setLocation] = useState('')
  const [farmName, setFarmName] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [passwordResetDone, setPasswordResetDone] = useState(false)
  const [profileSetupRequired, setProfileSetupRequired] = useState(false)

  useEffect(() => {
    if (passwordRecovery) {
      setPasswordResetDone(false)
      setPassword('')
      setConfirmPassword('')
      setError('')
      setMessage('')
      setShowAuthModal(true)
    }
  }, [passwordRecovery])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  function openProfile() {
    setMode('signin')
    setName('')
    setEmail(user?.email ?? '')
    setPassword('')
    setConfirmPassword('')
    setRole('shopper')
    setPhone('')
    setLocation('')
    setFarmName('')
    setMessage('')
    setError('')
    setShowAuthModal(true)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')
    setBusy(true)
    try {
      if (passwordRecovery && !passwordResetDone) {
        if (password !== confirmPassword) throw new Error('Passwords do not match.')
        await updatePassword(password)
        setPasswordResetDone(true)
        onPasswordRecoveryComplete()
        setMessage('Your password has been updated. Sign in with your new password.')
      } else if (profileSetupRequired) {
        const completedUser = await completeMissingAccountProfile({ name, email, role, phone, location, farmName })
        onUserChange(completedUser)
        setShowAuthModal(false)
      } else if (mode === 'signup') {
        if (password !== confirmPassword) throw new Error('Passwords do not match.')
        const newUser = await signUpWithEmailPassword(
          { name, email, role, phone, location, farmName },
          password,
        )
        onUserChange(newUser)
        setShowAuthModal(false)
      } else {
        const signedInUser = await signInWithEmailPassword(email, password)
        onUserChange(signedInUser)
        setShowAuthModal(false)
      }
    } catch (submitError) {
      if (submitError instanceof AccountProfileMissingError) {
        setProfileSetupRequired(true)
        setPassword('')
        setName('')
        setRole('shopper')
        setPhone('')
        setLocation('')
        setFarmName('')
        setMessage('Your password is correct. Complete your account profile to continue.')
        return
      }
      const errorMessage = submitError instanceof Error ? submitError.message : 'Unable to authenticate.'
      setError(mode === 'signup' && /already (?:been )?(?:registered|exists)|user already/i.test(errorMessage)
        ? 'An account already exists for this email. Switch to Sign in, then use Forgot password if you have not set a password yet.'
        : errorMessage)
    } finally {
      setBusy(false)
    }
  }

  async function handlePasswordReset() {
    setError('')
    setMessage('')
    setBusy(true)
    try {
      await sendPasswordResetEmail(email)
      setMessage('Password reset instructions have been sent to your email.')
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : 'Unable to send password reset email.')
    } finally {
      setBusy(false)
    }
  }

  async function handleLogout() {
    setError('')
    setBusy(true)
    try {
      await logoutUser()
      onUserChange(null)
      setShowAuthModal(false)
      setProfileSetupRequired(false)
    } catch (logoutError) {
      setError(logoutError instanceof Error ? logoutError.message : 'Unable to log out.')
    } finally {
      setBusy(false)
    }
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
            {user ? `${user.name} · Profile` : 'Login / Sign up'}
          </button>
        </div>
      </header>

      {showAuthModal && (
        <div className="auth-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setShowAuthModal(false)
        }}>
          <section className="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-title">
            <h2 id="auth-title">
              {passwordResetDone
                ? 'Password updated'
                : passwordRecovery
                  ? 'Set a new password'
                  : profileSetupRequired
                    ? 'Complete your account'
                    : user
                      ? 'Your account'
                      : mode === 'signup'
                        ? 'Create your account'
                        : 'Sign in'}
            </h2>
            {passwordResetDone ? (
              <>
                <p className="form-success" role="status">{message}</p>
                <div className="auth-actions">
                  <button
                    className="button button--primary"
                    type="button"
                    onClick={() => {
                      setPasswordResetDone(false)
                      setPassword('')
                      setConfirmPassword('')
                      setMode('signin')
                      setMessage('Password updated. Sign in with your new password.')
                    }}
                  >
                    Sign in with new password
                  </button>
                </div>
              </>
            ) : user ? (
              <>
                <p className="auth-note">Signed in as {user.email}</p>
                {error && <p className="form-error" role="alert">{error}</p>}
                <div className="auth-actions">
                  <button className="button button--secondary" type="button" onClick={() => setShowAuthModal(false)}>Close</button>
                  <button className="button button--secondary" type="button" onClick={handleLogout} disabled={busy}>Log out</button>
                </div>
              </>
            ) : (
              <>
                <p className="auth-note">
                  {passwordRecovery
                    ? 'Choose a new password for your account.'
                    : profileSetupRequired
                      ? 'Your existing account is signed in. Add the details needed to finish setting up your profile.'
                      : mode === 'signup'
                      ? 'Create an account to book harvests or list your farm produce.'
                      : 'Use your email and password to continue.'}
                </p>
                <form className="auth-form" onSubmit={handleSubmit}>
                  {!passwordRecovery && (mode === 'signup' || profileSetupRequired) && (
                    <>
                      <label>Full name<input value={name} onChange={(event) => setName(event.target.value)} required autoComplete="name" /></label>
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
                    </>
                  )}
                  {!passwordRecovery && !profileSetupRequired && (
                    <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" /></label>
                  )}
                  {profileSetupRequired && <p>Email: <strong>{email}</strong></p>}
                  {!profileSetupRequired && (passwordRecovery || mode === 'signin' || mode === 'signup') && (
                    <>
                      <label>{passwordRecovery || mode === 'signup' ? 'Create password' : 'Password'}
                        <input
                          type="password"
                          value={password}
                          onChange={(event) => setPassword(event.target.value)}
                          minLength={8}
                          required
                          autoComplete={mode === 'signin' && !passwordRecovery ? 'current-password' : 'new-password'}
                        />
                      </label>
                      {(passwordRecovery || mode === 'signup') && (
                        <label>Confirm password
                          <input
                            type="password"
                            value={confirmPassword}
                            onChange={(event) => setConfirmPassword(event.target.value)}
                            minLength={8}
                            required
                            autoComplete="new-password"
                          />
                        </label>
                      )}
                    </>
                  )}
                  {error && <p className="form-error" role="alert">{error}</p>}
                  {message && <p className="form-success" role="status">{message}</p>}
                  <div className="auth-actions">
                    {!passwordRecovery && (
                      <button
                        className="button button--secondary"
                        type="button"
                        onClick={profileSetupRequired ? handleLogout : () => setShowAuthModal(false)}
                        disabled={busy}
                      >
                        {profileSetupRequired ? 'Sign out' : 'Cancel'}
                      </button>
                    )}
                    <button className="button button--primary" type="submit" disabled={busy}>
                      {busy
                        ? 'Please wait…'
                        : passwordRecovery
                          ? 'Update password'
                          : profileSetupRequired
                            ? 'Save profile'
                            : mode === 'signin'
                              ? 'Sign in'
                              : 'Create account'}
                    </button>
                  </div>
                  {!passwordRecovery && !profileSetupRequired && mode === 'signin' && (
                    <button className="text-link" type="button" onClick={handlePasswordReset} disabled={busy}>
                      Forgot password?
                    </button>
                  )}
                  {!passwordRecovery && !profileSetupRequired && <button
                    className="text-link"
                    type="button"
                    onClick={() => {
                      setMode(mode === 'signup' ? 'signin' : 'signup')
                      setPassword('')
                      setConfirmPassword('')
                      setMessage('')
                      setError('')
                    }}
                  >
                    {mode === 'signup' ? 'Already have an account? Sign in' : 'Need an account? Sign up'}
                  </button>}
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </>
  )
}