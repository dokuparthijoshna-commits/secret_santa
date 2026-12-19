import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Gift,
  LayoutDashboard,
  PlusCircle,
  UserPlus,
  HeartHandshake,
  Eye,
  Sparkles,
  Snowflake,
  Pause,
  Play,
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

export default function Navbar({ user, snowRunning, onToggleSnow }) {
  const navigate = useNavigate();
  const drawerRef = useRef(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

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
    navigate('/login');
  };

  return (
    <header className="site-header">
      <div className="nav-inner">
        <Link to="/" className="brand-link">
          <span className="brand-mark" aria-hidden="true">
            <Gift size={20} />
          </span>
          <span>
            <span className="brand-title">Secret Santa, Sorted</span>
            <span className="brand-sub">Private Gift Exchange</span>
          </span>
        </Link>

        <nav aria-label="Main navigation">
          <ul className="nav-links">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink to={to} className="nav-link">
                  <Icon size={16} aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="nav-actions">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onToggleSnow}
            aria-label={snowRunning ? 'Pause background snowfall' : 'Play background snowfall'}
            title={snowRunning ? 'Pause snowfall' : 'Play snowfall'}
          >
            <Snowflake size={15} aria-hidden="true" />
            {snowRunning ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
            <span className="visually-hidden">
              {snowRunning ? 'Pause snowfall' : 'Play snowfall'}
            </span>
          </button>

          <div className="nav-desktop-auth flex-wrap" style={{ gap: '0.5rem' }}>
            {user ? (
              <>
                <span className="chip" style={{ padding: '0.28rem 0.7rem 0.28rem 0.35rem' }} title={`Signed in as ${user.email}`}>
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
        className="festive-dialog"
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
            <li>
              <NavLink
                to="/"
                className="nav-link"
                onClick={() => setDrawerOpen(false)}
              >
                Home
              </NavLink>
            </li>
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  className="nav-link"
                  onClick={() => setDrawerOpen(false)}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex-between" style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1rem' }}>
          {user ? (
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
