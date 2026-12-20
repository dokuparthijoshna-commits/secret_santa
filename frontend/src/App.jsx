import { useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import CreateGroup from './pages/CreateGroup';
import JoinGroup from './pages/JoinGroup';
import Wishlist from './pages/Wishlist';
import Reveal from './pages/Reveal';
import Recommendations from './pages/Recommendations';
import { getCurrentUser, refreshCurrentUser } from './services/auth';

const SNOWFLAKES = [
  { x: '6%', size: '0.85rem', duration: '14s', delay: '-2s', sway: '16px', opacity: 0.45 },
  { x: '13%', size: '1.1rem', duration: '18s', delay: '-9s', sway: '-20px', opacity: 0.35 },
  { x: '22%', size: '0.75rem', duration: '12s', delay: '-5s', sway: '14px', opacity: 0.5 },
  { x: '31%', size: '1rem', duration: '16s', delay: '-11s', sway: '-18px', opacity: 0.35 },
  { x: '40%', size: '0.8rem', duration: '13s', delay: '-3s', sway: '22px', opacity: 0.45 },
  { x: '49%', size: '1.15rem', duration: '19s', delay: '-7s', sway: '-14px', opacity: 0.3 },
  { x: '58%', size: '0.85rem', duration: '15s', delay: '-12s', sway: '18px', opacity: 0.48 },
  { x: '67%', size: '1.05rem', duration: '17s', delay: '-4s', sway: '-22px', opacity: 0.36 },
  { x: '76%', size: '0.78rem', duration: '12.5s', delay: '-8s', sway: '14px', opacity: 0.5 },
  { x: '84%', size: '1.1rem', duration: '16.5s', delay: '-1s', sway: '-16px', opacity: 0.38 },
  { x: '92%', size: '0.9rem', duration: '14.5s', delay: '-6s', sway: '12px', opacity: 0.44 },
  { x: '97%', size: '0.75rem', duration: '13.5s', delay: '-10s', sway: '-12px', opacity: 0.4 },
];

function ScrollToTop() {
  const { pathname, search, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, search, hash]);

  return null;
}

function RequireAuth({ user, children }) {
  const location = useLocation();
  if (!user) {
    const next = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />;
  }
  return children;
}

const THEME_STORAGE_KEY = 'sss_christmas_theme_v1';
const THEMEABLE_ROUTES = new Set([
  '/dashboard',
  '/create',
  '/join',
  '/wishlist',
  '/recommendations',
]);

function readInitialTheme() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export default function App() {
  const { pathname } = useLocation();
  const isLoginRoute = pathname === '/login';
  const isThemeableRoute = THEMEABLE_ROUTES.has(pathname);
  const [user, setUser] = useState(() => getCurrentUser());
  const [snowRunning, setSnowRunning] = useState(true);
  const [christmasTheme, setChristmasTheme] = useState(readInitialTheme);

  const toggleChristmasTheme = () => {
    setChristmasTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // ignore storage restrictions
      }
      return next;
    });
  };

  useEffect(() => {
    const syncAuth = () => setUser(getCurrentUser());
    window.addEventListener('sss-auth-change', syncAuth);
    window.addEventListener('storage', syncAuth);
    refreshCurrentUser()
      .then(setUser)
      .catch((error) => console.error('Unable to restore the signed-in user.', error));
    return () => {
      window.removeEventListener('sss-auth-change', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  return (
    <div
      className={`app-shell${pathname === '/' ? ' app-shell-home' : ''}${pathname === '/reveal' ? ' app-shell-reveal' : ''}`}
      data-christmas-theme={isThemeableRoute ? christmasTheme : undefined}
    >
      <ScrollToTop />
      <div className="snow-layer" data-running={snowRunning ? 'true' : 'false'} aria-hidden="true">
        {SNOWFLAKES.map((flake, idx) => (
          <span
            key={idx}
            className="snowflake"
            style={{
              '--flake-x': flake.x,
              '--flake-size': flake.size,
              '--flake-duration': flake.duration,
              '--flake-delay': flake.delay,
              '--flake-sway': flake.sway,
              '--flake-opacity': flake.opacity,
            }}
          >
            ❄
          </span>
        ))}
      </div>

      {!isLoginRoute && (
        <Navbar
          user={user}
          snowRunning={snowRunning}
          onToggleSnow={() => setSnowRunning((prev) => !prev)}
          christmasTheme={christmasTheme}
          isThemeableRoute={isThemeableRoute}
          onToggleTheme={toggleChristmasTheme}
        />
      )}

      <main className={isLoginRoute ? 'main-content-full' : 'main-content'}>
        <Routes>
          <Route
            path="/"
            element={user ? <Navigate to="/dashboard" replace /> : <Home user={null} />}
          />
          <Route path="/login" element={<Login />} />
          <Route
            path="/dashboard"
            element={
              <RequireAuth user={user}>
                <Dashboard user={user} />
              </RequireAuth>
            }
          />
          <Route
            path="/create"
            element={
              <RequireAuth user={user}>
                <CreateGroup user={user} />
              </RequireAuth>
            }
          />
          <Route
            path="/join"
            element={
              <RequireAuth user={user}>
                <JoinGroup user={user} />
              </RequireAuth>
            }
          />
          <Route
            path="/wishlist"
            element={
              <RequireAuth user={user}>
                <Wishlist user={user} />
              </RequireAuth>
            }
          />
          <Route
            path="/reveal"
            element={
              <RequireAuth user={user}>
                <Reveal user={user} />
              </RequireAuth>
            }
          />
          <Route path="/recommendations" element={<Recommendations user={user} />} />
          <Route path="*" element={<Navigate to={user ? '/dashboard' : '/'} replace />} />
        </Routes>
      </main>

      {!isLoginRoute && (
        <footer className="site-footer">
          <div className="footer-inner">
            <div>
              <strong style={{ color: 'var(--text-snow)', fontFamily: 'var(--font-display)' }}>
                Secret Santa, Sorted
              </strong>
              <span style={{ marginLeft: '0.6rem' }}>
                — The joy of giving. The magic of surprises. The secret stays safe.
              </span>
            </div>

            <nav className="footer-links" aria-label="Footer navigation">
              <Link to="/create">Create Event</Link>
              <Link to="/join">Join Group</Link>
              <Link to="/wishlist">Wishlist</Link>
              <Link to="/reveal">Reveal</Link>
              <Link to="/recommendations">Gift Finder</Link>
            </nav>
          </div>
        </footer>
      )}
    </div>
  );
}
