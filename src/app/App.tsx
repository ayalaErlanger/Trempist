import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useApp } from './context'

const baseNavigation = [
  { to: '/dashboard', label: 'לוח הבית', icon: '⌂' },
  { to: '/rides', label: 'חיפוש נסיעה', icon: '↔' },
  { to: '/rides/new', label: 'פרסום נסיעה', icon: '+' },
  { to: '/my-rides', label: 'הנסיעות שלי', icon: '▤' },
  { to: '/parcels', label: 'משלוחים', icon: '□' },
  { to: '/parcels/new', label: 'בקשת משלוח', icon: '↗' },
  { to: '/my-parcels', label: 'החבילות שלי', icon: '▧' },
  { to: '/delivery-offers', label: 'הצעות הובלה', icon: '⇢' },
  { to: '/communities', label: 'הקהילות שלי', icon: '◎' },
  { to: '/notifications', label: 'התראות', icon: '◉' },
]

export function App() {
  const { state, user, activeCommunity, dispatch, logout } = useApp()
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()
  const unreadCount = state.notifications.filter(
    (notice) => notice.userId === user?.id && !notice.read,
  ).length
  const navigation = [
    ...baseNavigation,
    ...(user?.role === 'community_admin' || user?.role === 'platform_admin'
      ? [{ to: '/admin/community', label: 'ניהול קהילה', icon: '⌘' }]
      : []),
    ...(user?.role === 'platform_admin'
      ? [{ to: '/admin/platform', label: 'ניהול מערכת', icon: '⚙' }]
      : []),
    { to: '/profile', label: 'הפרופיל שלי', icon: '○' },
  ]

  function signOut() {
    void logout().then(() => navigate('/login'))
  }

  return (
    <div className="app-shell" dir="rtl">
      <a className="skip-link" href="#main-content">
        דילוג לתוכן
      </a>
      <header className="topbar">
        <button
          className="mobile-menu-button"
          type="button"
          aria-label="פתיחת ניווט"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <span />
          <span />
        </button>
        <Link className="brand" to="/dashboard" aria-label="TRAMPIST, לוח הבית">
          <span className="brand-mark" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="brand-word">TRAMPIST</span>
        </Link>
        <div className="topbar-tools">
          <label className="community-switcher">
            <span>הקהילה שלי</span>
            <select
              aria-label="בחירת קהילה"
              value={state.activeCommunityId}
              onChange={(event) =>
                dispatch({
                  type: 'set-community',
                  communityId: event.target.value,
                })
              }
            >
              {!state.activeCommunityId && (
                <option value="">אין קהילה זמינה</option>
              )}
              {state.communities
                .filter(
                  (community) =>
                    community.active &&
                    state.memberships.some(
                      (membership) =>
                        membership.userId === user?.id &&
                        membership.communityId === community.id &&
                        membership.status === 'approved',
                    ),
                )
                .map((community) => (
                  <option key={community.id} value={community.id}>
                    {community.name}
                  </option>
                ))}
            </select>
          </label>
          <Link
            className="notification-button"
            to="/notifications"
            aria-label={`התראות, ${unreadCount} חדשות`}
          >
            <span aria-hidden="true">◉</span>
            {unreadCount > 0 && <b>{unreadCount}</b>}
          </Link>
          <span className="account-switcher">
            <span className="avatar">{user?.name.slice(0, 1) ?? '?'}</span>
            <strong>{user?.name}</strong>
          </span>
          <button className="logout-button" type="button" onClick={signOut}>
            יציאה
          </button>
        </div>
      </header>

      <div className="app-frame">
        {menuOpen && (
          <button
            className="nav-scrim"
            type="button"
            aria-label="סגירת ניווט"
            onClick={() => setMenuOpen(false)}
          />
        )}
        <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
          <div className="sidebar-community">
            <span className="community-pulse" />
            <span>
              <small>נוסעים יחד ב</small>
              <strong>{activeCommunity?.name ?? 'בחירת קהילה'}</strong>
            </span>
          </div>
          <nav className="side-nav" aria-label="ניווט ראשי">
            <span className="nav-caption">הדרך שלך</span>
            {navigation.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={['/rides', '/parcels', '/communities'].includes(item.to)}
                className={({ isActive }) =>
                  `side-link ${isActive ? 'side-link-active' : ''}`
                }
                onClick={() => setMenuOpen(false)}
              >
                <span className="side-icon" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
                {item.to === '/notifications' && unreadCount > 0 && (
                  <b className="nav-count">{unreadCount}</b>
                )}
              </NavLink>
            ))}
          </nav>
          <div className="sidebar-bottom">
            <span className="avatar avatar-large">
              {user?.name.slice(0, 1) ?? '?'}
            </span>
            <span className="profile-summary">
              <strong>{user?.name ?? 'אורח/ת'}</strong>
              <small>
                {user?.role === 'platform_admin'
                  ? 'מנהלת מערכת'
                  : user?.role === 'community_admin'
                    ? 'מנהלת קהילה'
                    : 'חברת קהילה'}
              </small>
            </span>
            <Link
              to="/profile"
              className="profile-arrow"
              aria-label="מעבר לפרופיל"
            >
              ↙
            </Link>
          </div>
        </aside>
        <main id="main-content" className="main-content">
          <div className="mobile-community-line">
            {activeCommunity?.name ?? 'קהילות'}
          </div>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
