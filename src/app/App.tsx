import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Navbar } from '../components/Navbar'
import { getCurrentUser } from '../features/services/authService'
import type { AuthUser } from '../features/types'

export function App() {
  const [user, setUser] = useState<AuthUser | null>(() => getCurrentUser())

  return (
    <>
      <Navbar user={user} onUserChange={setUser} />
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
