import { Link, NavLink, Outlet } from 'react-router-dom'

const navigation = [
  { to: '/', label: 'ראשי', end: true },
  { to: '/rides', label: 'נסיעות' },
  { to: '/parcels', label: 'משלוחים' },
  { to: '/community', label: 'הקהילה' },
]

export function App() {
  return (
    <div className="site-shell">
      <a className="skip-link" href="#main-content">
        דילוג לתוכן
      </a>
      <header className="site-header">
        <div className="header-inner page-width">
          <Link className="brand" to="/" aria-label="TRAMPIST — עמוד הבית">
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 42 42" fill="none">
                <path d="M7 31.5 31.5 7" />
                <path d="M13 36 36 13" />
                <path d="M5 24 24 5" />
                <circle cx="7.5" cy="33.5" r="2.5" />
                <circle cx="34.5" cy="7.5" r="2.5" />
              </svg>
            </span>
            <span className="brand-word">TRAMPIST</span>
          </Link>

          <nav className="main-nav" aria-label="ניווט ראשי">
            {navigation.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  isActive ? 'nav-link nav-link-active' : 'nav-link'
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <Link className="header-cta" to="/login">
            <span>מתחילים יחד</span>
            <span aria-hidden="true">←</span>
          </Link>
        </div>
      </header>

      <main id="main-content" className="site-main">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="page-width footer-inner">
          <Link className="footer-brand" to="/">
            TRAMPIST
          </Link>
          <p>דרך טובה יותר מגיעה כשנוסעים יחד.</p>
          <span>נבנה לקהילה, בתנועה.</span>
        </div>
      </footer>
    </div>
  )
}
