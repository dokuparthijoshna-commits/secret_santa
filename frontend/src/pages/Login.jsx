import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, KeyRound, MailCheck, ShieldCheck } from 'lucide-react';
import {
  demoSignIn,
  getDemoProfiles,
  signIn,
  signUp,
  verifyEmail,
} from '../services/auth';

export default function Login() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('login'); // 'login' | 'signup' | 'verify'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const demoProfiles = getDemoProfiles();

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      const res = await signIn({ email, password });
      if (res.requiresVerification) {
        setMode('verify');
        setInfo('Enter the 6-digit verification code sent to your email (Demo code: 123456).');
      } else {
        navigate('/dashboard');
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
      setMode('verify');
      setInfo(
        `Welcome, ${res.user.name}! Enter your verification code to activate your account (Demo code: ${res.verificationCodeHint}).`
      );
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
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDemoUser = async (userId) => {
    setError('');
    await demoSignIn(userId);
    navigate('/dashboard');
  };

  return (
    <div className="container-narrow">
      <div className="page-head">
        <div>
          <h1>
            {mode === 'login' && 'Welcome Back'}
            {mode === 'signup' && 'Create Your Account'}
            {mode === 'verify' && 'Verify Your Email'}
          </h1>
          <p>
            Sign in to create groups, manage your wishlist, and unwrap your private Secret Santa match.
          </p>
        </div>
      </div>

      <div className="card mb-3">
        <div className="flex-wrap mb-3" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`btn btn-sm ${mode === 'login' ? 'btn-primary' : 'btn-secondary'}`}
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
            className={`btn btn-sm ${mode === 'signup' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => {
              setMode('signup');
              setError('');
            }}
          >
            Create Account
          </button>
        </div>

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
          <form className="form-stack" onSubmit={handleLoginSubmit} method="POST">
            <div className="field">
              <label htmlFor="login-email" className="field-label">
                Email <span className="required-star" aria-hidden="true">*</span>
              </label>
              <span id="login-email-hint" className="field-hint">
                Format: you@example.com
              </span>
              <input
                id="login-email"
                name="email"
                type="email"
                className="input"
                required
                autocomplete="username"
                autocorrect="off"
                autocapitalize="none"
                spellCheck="false"
                aria-describedby="login-email-hint"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <div className="error-msg">Enter a valid email address.</div>
            </div>

            <div className="field">
              <label htmlFor="login-password" className="field-label">
                Password <span className="required-star" aria-hidden="true">*</span>
              </label>
              <div className="input-with-action">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  required
                  minLength={8}
                  autocomplete="current-password"
                  placeholder="Enter your password"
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
                  {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
              <div className="error-msg">Password must be at least 8 characters.</div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={busy}>
              <KeyRound size={17} aria-hidden="true" />
              <span>{busy ? 'Signing in...' : 'Sign In'}</span>
            </button>
          </form>
        )}

        {mode === 'signup' && (
          <form className="form-stack" onSubmit={handleSignupSubmit} method="POST">
            <div className="field">
              <label htmlFor="signup-name" className="field-label">
                Full Name <span className="required-star" aria-hidden="true">*</span>
              </label>
              <input
                id="signup-name"
                name="name"
                type="text"
                className="input"
                required
                autocomplete="name"
                placeholder="e.g., Joshna"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <div className="error-msg">Please enter your name.</div>
            </div>

            <div className="field">
              <label htmlFor="signup-email" className="field-label">
                Email <span className="required-star" aria-hidden="true">*</span>
              </label>
              <span id="signup-email-hint" className="field-hint">
                Used for group invitations and keeping your assignment private.
              </span>
              <input
                id="signup-email"
                name="email"
                type="email"
                className="input"
                required
                autocomplete="email"
                autocorrect="off"
                autocapitalize="none"
                spellCheck="false"
                aria-describedby="signup-email-hint"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <div className="error-msg">Enter an email address in the format you@example.com.</div>
            </div>

            <div className="field">
              <label htmlFor="signup-password" className="field-label">
                New Password <span className="required-star" aria-hidden="true">*</span>
              </label>
              <span id="signup-pw-hint" className="field-hint">
                At least 8 characters.
              </span>
              <div className="input-with-action">
                <input
                  id="signup-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  required
                  minLength={8}
                  autocomplete="new-password"
                  aria-describedby="signup-pw-hint"
                  placeholder="Create a password"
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
                  {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
              <div className="error-msg">Password must be at least 8 characters.</div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={busy}>
              <ShieldCheck size={17} aria-hidden="true" />
              <span>{busy ? 'Creating account...' : 'Create Account'}</span>
            </button>
          </form>
        )}

        {mode === 'verify' && (
          <form className="form-stack" onSubmit={handleVerifySubmit} method="POST">
            <div className="field">
              <label htmlFor="verify-code" className="field-label">
                Email Verification Code <span className="required-star" aria-hidden="true">*</span>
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
              <button type="submit" className="btn btn-gold" disabled={busy}>
                <MailCheck size={17} aria-hidden="true" />
                <span>Verify &amp; Continue</span>
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setMode('signup')}
              >
                Back
              </button>
            </div>
          </form>
        )}
      </div>

      <section className="card card-highlight" aria-labelledby="demo-accounts-heading">
        <h2 id="demo-accounts-heading" style={{ fontSize: '1.25rem', marginBottom: '0.35rem' }}>
          Try Instant Guest Access
        </h2>
        <p style={{ fontSize: '0.9rem', marginBottom: '1rem' }}>
          Want to explore right away? Pick a sample participant to test wishlists, private reveals,
          anonymous Santa questions, and gift ideas.
        </p>

        <div className="flex-wrap">
          {demoProfiles.map((profile) => (
            <button
              key={profile.id}
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => handleDemoUser(profile.id)}
            >
              <span className="avatar-dot" aria-hidden="true">
                {profile.name.charAt(0).toUpperCase()}
              </span>
              <span>Continue as {profile.name}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
