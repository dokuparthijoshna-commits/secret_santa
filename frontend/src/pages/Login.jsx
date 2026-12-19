import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Mail, MailCheck, ShieldCheck } from 'lucide-react';
import {
  demoSignIn,
  ensureGuestUser,
  getDemoProfiles,
  signIn,
  signUp,
  verifyEmail,
} from '../services/auth';

function EnvelopeHeroSvg() {
  return (
    <svg className="login-envelope-svg" viewBox="0 0 360 300" aria-hidden="true">
      <defs>
        <radialGradient id="sealGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fde08d" stopOpacity="0.62" />
          <stop offset="45%" stopColor="#f4b952" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#f4b952" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="envBody" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#b5202e" />
          <stop offset="100%" stopColor="#7f121d" />
        </linearGradient>
        <linearGradient id="envFlap" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#cc2837" />
          <stop offset="100%" stopColor="#941623" />
        </linearGradient>
        <linearGradient id="waxGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffe599" />
          <stop offset="55%" stopColor="#e5ae42" />
          <stop offset="100%" stopColor="#b77b1a" />
        </linearGradient>
      </defs>

      {/* Warm golden aura */}
      <circle cx="180" cy="148" r="118" fill="url(#sealGlow)" />

      {/* Festive pine sprigs */}
      <g stroke="#4e8f6b" strokeWidth="2.2" strokeLinecap="round" opacity="0.85">
        <path d="M58 212 Q78 190 95 170" fill="none" />
        <path d="M68 202 L58 190 M76 193 L65 181 M84 184 L74 172 M72 197 L84 203 M80 188 L91 195" />
        <path d="M302 96 Q282 118 268 140" fill="none" />
        <path d="M294 105 L305 117 M286 116 L297 128 M278 127 L289 139 M288 111 L276 104 M280 122 L268 116" />
      </g>

      {/* Snowflakes & stars */}
      <g stroke="#f0c869" strokeWidth="1.8" strokeLinecap="round" fill="none">
        <path d="M78 106 V134 M66 113 L90 127 M90 113 L66 127" />
        <path d="M286 164 V188 M276 170 L296 182 M296 170 L276 182" />
        <path d="M272 204 V232 M260 211 L284 225 M284 211 L260 225" />
      </g>
      <g stroke="#a3c7b4" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.72">
        <path d="M40 72 V90 M32 76 L48 86 M48 76 L32 86" />
        <path d="M225 54 V70 M218 58 L232 66 M232 58 L218 66" />
        <path d="M326 126 V138 M321 129 L331 135 M331 129 L321 135" />
      </g>
      <path d="M112 92 L114 99 L121 101 L114 103 L112 110 L110 103 L103 101 L110 99 Z" fill="#ffe296" />
      <path d="M245 215 L247 221 L253 223 L247 225 L245 231 L243 225 L237 223 L243 221 Z" fill="#ffe296" />
      <path d="M97 226 L98.5 231 L103.5 232.5 L98.5 234 L97 239 L95.5 234 L90.5 232.5 L95.5 231 Z" fill="#ffe296" />

      {/* Crimson Envelope tilted gently */}
      <g transform="rotate(-8 180 150)">
        <rect
          x="74"
          y="96"
          width="212"
          height="130"
          rx="12"
          fill="url(#envBody)"
          stroke="#5c0b13"
          strokeWidth="2"
        />
        <path d="M76 222 L152 156 M284 222 L208 156" stroke="#6d0e17" strokeWidth="2" />
        <path
          d="M78 100 L180 174 L282 100"
          fill="url(#envFlap)"
          stroke="#6d0e17"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Golden wax seal with keyhole */}
        <circle cx="180" cy="158" r="28" fill="#8f5c10" opacity="0.45" />
        <path
          d="M180 130 C191 129, 200 136, 206 144 C210 154, 207 166, 201 174 C194 183, 182 187, 171 184 C160 181, 152 171, 153 159 C153 145, 165 131, 180 130 Z"
          fill="url(#waxGold)"
          stroke="#9e6714"
          strokeWidth="2"
        />
        <circle cx="180" cy="158" r="19" fill="none" stroke="#fff3c4" strokeWidth="1.4" opacity="0.65" />
        {/* Keyhole */}
        <circle cx="180" cy="153" r="5" fill="#4f2c07" />
        <path d="M176.5 156 L183.5 156 L185.5 169 L174.5 169 Z" fill="#4f2c07" />
      </g>
    </svg>
  );
}

function StringLightsSvg() {
  return (
    <svg className="login-string-lights" viewBox="0 0 600 90" preserveAspectRatio="none" aria-hidden="true">
      <path d="M-10 12 Q130 68 290 12 Q450 68 610 10" fill="none" stroke="#1e4936" strokeWidth="2.2" />
      {[
        { x: 45, y: 29 },
        { x: 105, y: 40 },
        { x: 170, y: 38 },
        { x: 230, y: 25 },
        { x: 290, y: 12 },
        { x: 355, y: 27 },
        { x: 420, y: 39 },
        { x: 485, y: 38 },
        { x: 550, y: 24 },
      ].map((bulb, idx) => (
        <g key={idx}>
          <circle cx={bulb.x} cy={bulb.y + 6} r="14" fill="#ffd978" opacity="0.2" />
          <circle cx={bulb.x} cy={bulb.y + 6} r="5.5" fill="#fff0b3" />
          <rect x={bulb.x - 2} y={bulb.y - 1} width="4" height="4" rx="1" fill="#2c5d47" />
        </g>
      ))}
    </svg>
  );
}

function QuickProfileAvatar({ id }) {
  if (id === 'user-joshna') {
    // Joshna: dark hair + warm yellow winter beanie
    return (
      <svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
        <circle cx="32" cy="32" r="30" fill="#fbf3df" />
        <path d="M16 56 C18 44, 46 44, 48 56 Z" fill="#a82633" />
        <circle cx="32" cy="32" r="11" fill="#c68652" />
        <path d="M21 28 C21 18, 43 18, 43 28 Z" fill="#d99a26" />
        <rect x="20" y="25" width="24" height="5" rx="2.5" fill="#e6b240" />
        <circle cx="32" cy="17" r="3.5" fill="#f5d167" />
        <circle cx="28" cy="32" r="1.4" fill="#2c1d11" />
        <circle cx="36" cy="32" r="1.4" fill="#2c1d11" />
        <path d="M29 36 Q32 38.5 35 36" fill="none" stroke="#472816" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'user-rahul') {
    // Rahul: short dark hair + green sweater + red scarf
    return (
      <svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
        <circle cx="32" cy="32" r="30" fill="#eaf3ec" />
        <path d="M16 56 C18 44, 46 44, 48 56 Z" fill="#2d6d4f" />
        <rect x="24" y="42" width="16" height="6" rx="3" fill="#c93542" />
        <circle cx="32" cy="31" r="11" fill="#d9a173" />
        <path d="M21 28 C21 18, 43 18, 43 27 C39 24, 25 24, 21 28 Z" fill="#242322" />
        <circle cx="28" cy="31" r="1.4" fill="#1e1916" />
        <circle cx="36" cy="31" r="1.4" fill="#1e1916" />
        <path d="M29 35.5 Q32 38 35 35.5" fill="none" stroke="#4a2b18" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'user-priya') {
    // Priya: festive sweater, glasses, holly hair clip
    return (
      <svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
        <circle cx="32" cy="32" r="30" fill="#fae9eb" />
        <path d="M16 56 C18 44, 46 44, 48 56 Z" fill="#b82c3a" />
        <path d="M19 30 C19 17, 45 17, 45 30 L45 41 L19 41 Z" fill="#3a2318" />
        <circle cx="32" cy="32" r="10.5" fill="#d29567" />
        <circle cx="28" cy="31.5" r="3.2" fill="none" stroke="#36241b" strokeWidth="1.4" />
        <circle cx="36" cy="31.5" r="3.2" fill="none" stroke="#36241b" strokeWidth="1.4" />
        <line x1="31.2" y1="31.5" x2="32.8" y2="31.5" stroke="#36241b" strokeWidth="1.4" />
        <circle cx="28" cy="31.5" r="1.2" fill="#231610" />
        <circle cx="36" cy="31.5" r="1.2" fill="#231610" />
        <circle cx="40" cy="23" r="2.6" fill="#d93848" />
      </svg>
    );
  }
  // Ananya: cozy striped knit beanie + dark brown sweater
  return (
    <svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="#f7efe6" />
      <path d="M16 56 C18 44, 46 44, 48 56 Z" fill="#7c523b" />
      <path d="M20 31 C20 18, 44 18, 44 31 L45 42 L19 42 Z" fill="#4b2d1b" />
      <circle cx="32" cy="32" r="10.5" fill="#d89d72" />
      <path d="M21 27 C21 17, 43 17, 43 27 Z" fill="#b8987b" />
      <rect x="20" y="24" width="24" height="5" rx="2.5" fill="#f7f1e6" />
      <circle cx="32" cy="16" r="3.5" fill="#f7f1e6" />
      <circle cx="28" cy="32" r="1.4" fill="#24160e" />
      <circle cx="36" cy="32" r="1.4" fill="#24160e" />
      <path d="M29 36 Q32 38.2 35 36" fill="none" stroke="#4a2b18" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

const PROFILE_RINGS = {
  'user-joshna': { ring: '#d8a648', dot: '#287a56' },
  'user-rahul': { ring: '#79ad91', dot: '#287a56' },
  'user-priya': { ring: '#df8c96', dot: '#c83442' },
  'user-ananya': { ring: '#b89a82', dot: '#c83442' },
};

export default function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const enteredName = searchParams.get('name')?.trim() || '';
  const includeSelf = searchParams.get('includeSelf');
  const requestedDestination = searchParams.get('next');
  const defaultDashboard =
    includeSelf === 'false' ? '/dashboard?includeSelf=false' : '/dashboard';
  const destination =
    requestedDestination?.startsWith('/') &&
    !requestedDestination.startsWith('//') &&
    !requestedDestination.includes('\\')
      ? requestedDestination
      : defaultDashboard;

  const [mode, setMode] = useState(() => (
    searchParams.get('mode') === 'signup' ? 'signup' : 'login'
  ));
  const [name, setName] = useState(enteredName);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [verifyCode, setVerifyCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const allProfiles = getDemoProfiles();
  const demoProfiles = allProfiles.filter((profile) => PROFILE_RINGS[profile.id]).length > 0
    ? allProfiles.filter((profile) => PROFILE_RINGS[profile.id]).slice(0, 4)
    : allProfiles.slice(0, 4);

  const handleJoinAsGuest = async () => {
    setError('');
    setBusy(true);
    try {
      await ensureGuestUser(enteredName || name.trim() || 'Guest Santa', {
        forceSwitch: Boolean(enteredName || name.trim()),
      });
      navigate(destination);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join as guest.');
    } finally {
      setBusy(false);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      const res = await signIn({ email, password });
      if (res.requiresVerification) {
        setMode('verify');
        setInfo(
          res.verificationCodeHint
            ? `Enter the 6-digit verification code sent to your email (Demo code: ${res.verificationCodeHint}).`
            : 'Enter the verification code sent to your email.'
        );
      } else {
        navigate(destination);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      const res = await signUp({ name, email, password });
      if (res.requiresVerification === false) {
        await signIn({ email, password });
        navigate(destination);
        return;
      }
      setMode('verify');
      setInfo(res.verificationCodeHint
        ? `Welcome, ${res.user.name}! Enter the verification code to activate your account (Demo code: ${res.verificationCodeHint}).`
        : `Welcome, ${res.user.name}! Enter the verification code sent to your email.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await verifyEmail({ email, code: verifyCode });
      await signIn({ email, password });
      navigate(destination);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDemoUser = async (userId) => {
    setError('');
    await demoSignIn(userId);
    navigate(destination);
  };

  const handleForgotPassword = () => {
    setError('');
    setInfo(
      'Tip: Pick a quick user profile below or click "Join as guest" to jump right into your exchange without resetting a password.'
    );
  };

  return (
    <div className="login-split-shell">
      <aside className="login-visual-panel" aria-label="Secret Santa Sorted welcome">
        <StringLightsSvg />

        <div className="login-visual-brand">
          <Link to="/" className="login-brand-link">
            <span className="login-brand-icon" aria-hidden="true">🎁</span>
            <span>Secret Santa Sorted 🎄</span>
          </Link>
        </div>

        <div className="login-visual-center">
          <EnvelopeHeroSvg />
        </div>

        <p className="login-visual-tagline">
          The joy of giving. The magic of surprises.
          <br />
          The secret stays safe.
        </p>
      </aside>

      <section className="login-form-panel" aria-labelledby="login-heading">
        <div className="login-panel-topbar">
          <span>Don&apos;t have an event code?</span>
          <button
            type="button"
            className="login-guest-link"
            onClick={handleJoinAsGuest}
            disabled={busy}
          >
            Join as guest
          </button>
        </div>

        <div className="login-panel-inner">
          <header className="login-panel-header">
            <h1 id="login-heading">
              {mode === 'login' && 'Welcome Back'}
              {mode === 'signup' && 'Create Account'}
              {mode === 'verify' && 'Verify Your Email'}
            </h1>
            <p>
              {enteredName
                ? `Welcome, ${enteredName}! Log in, create an account, or click Join as guest to enter your Secret Santa gift exchange.`
                : 'Log in to access your Secret Santa gift exchange.'}
            </p>
          </header>

          {mode !== 'verify' && (
            <div className="login-tab-bar" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                className={`login-tab-btn${mode === 'login' ? ' is-active' : ''}`}
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                className={`login-tab-btn${mode === 'signup' ? ' is-active' : ''}`}
                onClick={() => {
                  setMode('signup');
                  setError('');
                }}
              >
                Create Account
              </button>
            </div>
          )}

          {error && (
            <div className="status-banner error mb-2" role="alert">
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="status-banner info mb-2" role="status">
              <span>{info}</span>
            </div>
          )}

          {mode === 'login' && (
            <form className="login-form-stack" onSubmit={handleLoginSubmit} method="POST">
              <div className="field">
                <label htmlFor="login-email" className="field-label">
                  Email Address
                </label>
                <div className="login-input-wrap">
                  <Mail size={16} className="login-input-icon" aria-hidden="true" />
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    className="input login-input-with-lead"
                    required
                    autoComplete="username"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck="false"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="field">
                <div className="login-label-row">
                  <label htmlFor="login-password" className="field-label">
                    Password
                  </label>
                  <button
                    type="button"
                    className="login-forgot-btn"
                    onClick={handleForgotPassword}
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="input-with-action">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    className="input"
                    required
                    minLength={8}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="input-action-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <label className="login-remember-row">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me for 30 days</span>
              </label>

              <button type="submit" className="login-submit-btn" disabled={busy}>
                <span>{busy ? 'Signing in...' : 'Sign In'}</span>
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            </form>
          )}

          {mode === 'signup' && (
            <form className="login-form-stack" onSubmit={handleSignupSubmit} method="POST">
              <div className="field">
                <label htmlFor="signup-name" className="field-label">
                  Full Name
                </label>
                <input
                  id="signup-name"
                  name="name"
                  type="text"
                  className="input"
                  required
                  autoComplete="name"
                  placeholder="e.g., Joshna"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="signup-email" className="field-label">
                  Email Address
                </label>
                <div className="login-input-wrap">
                  <Mail size={16} className="login-input-icon" aria-hidden="true" />
                  <input
                    id="signup-email"
                    name="email"
                    type="email"
                    className="input login-input-with-lead"
                    required
                    autoComplete="email"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck="false"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="signup-password" className="field-label">
                  New Password
                </label>
                <div className="input-with-action">
                  <input
                    id="signup-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    className="input"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="input-action-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <button type="submit" className="login-submit-btn" disabled={busy}>
                <ShieldCheck size={17} aria-hidden="true" />
                <span>{busy ? 'Creating account...' : 'Create Account'}</span>
              </button>
            </form>
          )}

          {mode === 'verify' && (
            <form className="login-form-stack" onSubmit={handleVerifySubmit} method="POST">
              <div className="field">
                <label htmlFor="verify-code" className="field-label">
                  Email Verification Code
                </label>
                <span id="verify-hint" className="field-hint">
                  Enter the 6-digit code sent to {email || 'your email'} (Demo code: 123456).
                </span>
                <input
                  id="verify-code"
                  name="code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  className="input"
                  required
                  minLength={4}
                  aria-describedby="verify-hint"
                  placeholder="123456"
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value)}
                />
              </div>

              <div className="flex-wrap">
                <button type="submit" className="login-submit-btn" style={{ flex: 1 }} disabled={busy}>
                  <MailCheck size={17} aria-hidden="true" />
                  <span>Verify &amp; Continue</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setMode('signup')}
                >
                  Back
                </button>
              </div>
            </form>
          )}

          {demoProfiles.length > 0 && (
            <div className="login-quick-profiles" aria-labelledby="quick-profiles-label">
              <div className="login-divider">
                <span id="quick-profiles-label">OR SELECT A QUICK USER PROFILE</span>
              </div>

              <div className="login-avatar-grid">
                {demoProfiles.map((profile) => {
                  const palette = PROFILE_RINGS[profile.id] || { ring: '#d8a648', dot: '#287a56' };
                  return (
                    <button
                      key={profile.id}
                      type="button"
                      className="login-avatar-btn"
                      onClick={() => handleDemoUser(profile.id)}
                    >
                      <span
                        className="login-avatar-ring"
                        style={{ borderColor: palette.ring }}
                      >
                        <QuickProfileAvatar id={profile.id} />
                        <span
                          className="login-avatar-dot"
                          style={{ backgroundColor: palette.dot }}
                          aria-hidden="true"
                        />
                      </span>
                      <span className="login-avatar-name">{profile.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
