import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  UserPlus,
  HeartHandshake,
  Eye,
  Sparkles,
  Snowflake,
  Menu,
  X,
  LogOut,
  LogIn,
} from 'lucide-react';
import { signOut } from '../services/auth';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/create', label: 'Create', icon: PlusCircle },
  { to: '/join', label: 'Join', icon: UserPlus },
  { to: '/wishlist', label: 'Wishlist', icon: HeartHandshake },
  { to: '/reveal', label: 'Reveal', icon: Eye },
  { to: '/recommendations', label: 'Gift Finder', icon: Sparkles },
];

const PUBLIC_NAV_ITEMS = [
  { to: '/#how-it-works', label: 'How It Works' },
  { to: '/#features', label: 'Features' },
  { to: '/#faq', label: 'FAQ' },
];

export default function Navbar({
  user,
  snowRunning,
  onToggleSnow,
  christmasTheme = 'light',
  isThemeableRoute = false,
  onToggleTheme,
}) {
  const navigate = useNavigate();
  const { search } = useLocation();
  const drawerRef = useRef(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const isPublicHeader = !user;
  const isDarkTheme = isThemeableRoute && christmasTheme === 'dark';
  const includeSelf = new URLSearchParams(search).get('includeSelf');
  const createDestination = includeSelf === 'false' ? '/create?includeSelf=false' : '/create';

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;
    if (drawerOpen && !dialog.open) {
      dialog.showModal();
    } else if (!drawerOpen && dialog.open) {
      dialog.close();
    }
  }, [drawerOpen]);

  const handleLogout = async () => {
    await signOut();
    setDrawerOpen(false);
    navigate('/', { replace: true });
  };

  return (
    <header className={`site-header site-header-consistent${isPublicHeader ? ' site-header-public' : ''}`}>
      <div className="nav-inner">
        <Link to={user ? '/dashboard' : '/'} className="brand-link">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
              <rect x="4" y="11" width="20" height="13" rx="3" fill="#ebd39f" stroke="#996e3b" strokeWidth="1.6" />
              <rect x="3" y="8" width="22" height="5" rx="2" fill="#f5e3b9" stroke="#996e3b" strokeWidth="1.6" />
              <rect x="12" y="8" width="4" height="16" fill="#c72c38" />
              <rect x="4" y="16" width="20" height="3.5" fill="#c72c38" />
              <path d="M14 8 C11 3, 7 4, 8.5 7.5 C9.5 8.5, 12 8.2, 14 8 Z" fill="#dc3545" />
              <path d="M14 8 C17 3, 21 4, 19.5 7.5 C18.5 8.5, 16 8.2, 14 8 Z" fill="#b82330" />
            </svg>
          </span>
          <span>
            <span className="brand-title">Secret Santa, Sorted 🎄</span>
            <span className="brand-sub">Private Gift Exchange</span>
          </span>
        </Link>

        <nav aria-label="Main navigation">
          <ul className="nav-links">
            {isPublicHeader
              ? PUBLIC_NAV_ITEMS.map(({ to, label }) => (
                  <li key={to}>
                    <Link to={to} className="nav-link">{label}</Link>
                  </li>
                ))
              : NAV_ITEMS.map(({ to, label }) => (
                  <li key={to}>
                    <NavLink
                      to={to === '/create' ? createDestination : to}
                      className="nav-link"
                      onClick={(event) => event.currentTarget.blur()}
                    >
                      <span>{label}</span>
                    </NavLink>
                  </li>
                ))}
          </ul>
        </nav>

        <div className="nav-actions">
          {!isPublicHeader && (
            <button
              type="button"
              className={`btn btn-ghost btn-sm nav-snow-toggle${isDarkTheme ? ' is-dark-active' : ''}`}
              onClick={isThemeableRoute ? onToggleTheme : onToggleSnow}
              aria-pressed={isThemeableRoute ? isDarkTheme : snowRunning}
              aria-label={
                isThemeableRoute
                  ? isDarkTheme
                    ? 'Switch to Light Christmas Theme'
                    : 'Switch to Dark Christmas Theme'
                  : snowRunning
                    ? 'Pause background snowfall'
                    : 'Play background snowfall'
              }
              title={
                isThemeableRoute
                  ? isDarkTheme
                    ? 'Switch to Light Christmas Theme'
                    : 'Switch to Dark Christmas Theme'
                  : snowRunning
                    ? 'Pause snowfall'
                    : 'Play snowfall'
              }
            >
              <Snowflake size={17} aria-hidden="true" />
              <span className="visually-hidden">
                {isThemeableRoute
                  ? isDarkTheme
                    ? 'Switch to Light Christmas Theme'
                    : 'Switch to Dark Christmas Theme'
                  : snowRunning
                    ? 'Pause snowfall'
                    : 'Play snowfall'}
              </span>
            </button>
          )}

          <div className="nav-desktop-auth">
            {isPublicHeader ? (
              <div className="nav-public-auth">
                <Link to="/login" className="nav-public-login">Login</Link>
                <Link to="/login?mode=signup" className="btn btn-primary btn-sm">Sign Up</Link>
              </div>
            ) : user ? (
              <>
                <span className="chip nav-user-chip" title={`Signed in as ${user.email}`}>
                  <span className="avatar-dot" aria-hidden="true">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                  <span>{user.name}</span>
                </span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
                  <LogOut size={16} aria-hidden="true" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <Link to="/login" className="btn btn-primary btn-sm">
                <LogIn size={15} aria-hidden="true" />
                <span>Sign In</span>
              </Link>
            )}
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm mobile-menu-btn"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
          >
            <Menu size={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      <dialog
        ref={drawerRef}
        className={`festive-dialog${isPublicHeader ? ' public-home-menu' : ''}`}
        aria-labelledby="mobile-nav-title"
        onClose={() => setDrawerOpen(false)}
      >
        <div className="flex-between mb-2">
          <h2 id="mobile-nav-title" style={{ fontSize: '1.25rem', margin: 0 }}>
            Menu
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Mobile navigation">
          <ul
            style={{
              listStyle: 'none',
              padding: 0,
              margin: '0 0 1.25rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.4rem',
            }}
          >
            {isPublicHeader
              ? PUBLIC_NAV_ITEMS.map(({ to, label }) => (
                  <li key={to}>
                    <Link
                      to={to}
                      className="nav-link"
                      onClick={() => setDrawerOpen(false)}
                    >
                      {label}
                    </Link>
                  </li>
                ))
              : NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                  <li key={to}>
                    <NavLink
                      to={to === '/create' ? createDestination : to}
                      className="nav-link"
                      onClick={() => setDrawerOpen(false)}
                    >
                      <Icon size={17} aria-hidden="true" />
                      <span>{label}</span>
                    </NavLink>
                  </li>
                ))}
          </ul>
        </nav>

        <div className={`flex-between${isPublicHeader ? ' public-home-menu-auth' : ''}`} style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1rem' }}>
          {isPublicHeader ? (
            <div className="public-home-menu-buttons">
              <Link
                to="/login"
                className="btn btn-secondary"
                onClick={() => setDrawerOpen(false)}
              >
                Login
              </Link>
              <Link
                to="/login?mode=signup"
                className="btn btn-primary"
                onClick={() => setDrawerOpen(false)}
              >
                Sign Up
              </Link>
            </div>
          ) : user ? (
            <>
              <span className="chip">
                <span className="avatar-dot" aria-hidden="true">
                  {user.name.charAt(0).toUpperCase()}
                </span>
                <span>{user.name}</span>
              </span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
                <LogOut size={15} aria-hidden="true" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={() => setDrawerOpen(false)}
            >
              <LogIn size={16} aria-hidden="true" />
              <span>Sign In / Get Started</span>
            </Link>
          )}
        </div>
      </dialog>
    </header>
  );
}
