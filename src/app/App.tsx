import { useEffect, useRef, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Navbar } from '../components/Navbar'
import { getCurrentUser } from '../features/services/authService'
import { supabase } from '../features/services/supabaseClient'
import type { AuthUser } from '../features/types'

export function App() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [authError, setAuthError] = useState('')
  const [passwordRecovery, setPasswordRecovery] = useState(false)
  const passwordRecoveryRef = useRef(false)

  useEffect(() => {
    let active = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        passwordRecoveryRef.current = true
        setPasswordRecovery(true)
        setUser(null)
        setAuthError('')
      } else if (event === 'SIGNED_OUT') {
        setUser(null)
      }
    })
    getCurrentUser().then((currentUser) => {
      if (active && !passwordRecoveryRef.current) setUser(currentUser)
    }).catch((loadError: unknown) => {
      if (active && !passwordRecoveryRef.current) {
        setAuthError(loadError instanceof Error ? loadError.message : 'Unable to load your account.')
      }
    })
    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  return (
    <>
      <Navbar
        user={user}
        onUserChange={setUser}
        passwordRecovery={passwordRecovery}
        onPasswordRecoveryComplete={() => {
          passwordRecoveryRef.current = false
          setPasswordRecovery(false)
        }}
      />
      {authError && <p className="form-error" role="alert">{authError}</p>}
      <main className="page-shell">
        <Outlet />
      </main>
      <footer className="site-footer">
        <span>HarvestLink</span>
        <span>Good food grows closer.</span>
      </footer>
    </>
  )
}
