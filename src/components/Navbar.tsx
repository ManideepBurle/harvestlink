import { NavLink } from 'react-router-dom'

export function Navbar() {
  return (
    <header className="site-header">
      <NavLink className="brand" to="/" aria-label="HarvestLink home">
        <span className="brand-mark" aria-hidden="true">H</span>
        <span>harvest<span className="brand-accent">link</span></span>
      </NavLink>
      <nav className="main-nav" aria-label="Main navigation">
        <NavLink to="/" end>Marketplace</NavLink>
        <NavLink to="/farmer">For farmers</NavLink>
      </nav>
      <NavLink className="header-cta" to="/farmer/harvest/new">List a harvest <span aria-hidden="true">↗</span></NavLink>
    </header>
  )
}
