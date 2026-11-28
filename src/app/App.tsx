import { Outlet } from 'react-router-dom'
import { Navbar } from '../components/Navbar'

export function App() {
  return (
    <>
      <Navbar />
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
