import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Calendar, Search, UserPlus, Users } from 'lucide-react';
import { demoSignIn } from '../services/auth';
import { formatCurrency, getEventByCode, joinEvent } from '../services/api';

export default function JoinGroup({ user }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [code, setCode] = useState(() => searchParams.get('code') || 'AWSHACK6');
  const [previewEvent, setPreviewEvent] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function lookup() {
      const clean = code.trim();
      if (clean.length < 4) {
        if (active) setPreviewEvent(null);
        return;
      }
      const found = await getEventByCode(clean);
      if (active) setPreviewEvent(found);
    }
    lookup();
    return () => {
      active = false;
    };
  }, [code]);

  const handleJoin = async (e) => {
    e.preventDefault();
    setError('');
    if (!user) {
      setError('Please sign in first to join a Secret Santa event.');
      return;
    }
    setBusy(true);
    try {
      const joined = await joinEvent(code, user);
      navigate(`/wishlist?eventId=${encodeURIComponent(joined.id)}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container-narrow">
      <div className="page-head">
        <div>
          <h1>Join a Secret Santa Group</h1>
          <p>Enter the joining code from your organiser (try <code>AWSHACK6</code> or <code>WINTER26</code>).</p>
        </div>
      </div>

      {!user && (
        <div className="status-banner info mb-2">
          <div>
            <strong>Sign in required to join:</strong>{' '}
            <Link to="/login">Login / Sign Up</Link> or{' '}
            <button
              type="button"
              className="btn btn-gold btn-sm"
              style={{ marginLeft: '0.5rem' }}
              onClick={() => demoSignIn('user-joshna')}
            >
              Demo as Joshna
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="status-banner error mb-2" role="alert">
          <span>{error}</span>
        </div>
      )}

      <form className="card form-stack mb-3" onSubmit={handleJoin} method="POST">
        <div className="field">
          <label htmlFor="invite-code" className="field-label">
            Event Joining Code <span className="required-star" aria-hidden="true">*</span>
          </label>
          <span id="invite-code-hint" className="field-hint">
            Codes are case-insensitive (e.g., AWSHACK6).
          </span>
          <input
            id="invite-code"
            name="joinCode"
            type="text"
            className="input"
            style={{ fontFamily: 'var(--font-mono)', textTransform: 'uppercase' }}
            required
            minLength={4}
            aria-describedby="invite-code-hint"
            placeholder="e.g., AWSHACK6"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={busy || !previewEvent}>
          <UserPlus size={17} aria-hidden="true" />
          <span>{busy ? 'Joining...' : 'Join Event & Set Wishlist'}</span>
        </button>
      </form>

      {previewEvent ? (
        <section className="card card-highlight" aria-labelledby="event-preview-heading">
          <div className="card-header">
            <div>
              <span className="badge badge-gold mb-1">Event Found</span>
              <h2 id="event-preview-heading" style={{ fontSize: '1.4rem', marginBottom: '0.2rem' }}>
                {previewEvent.name}
              </h2>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Organised by {previewEvent.organizerName}
              </span>
            </div>
            <span className="badge badge-emerald">{previewEvent.status}</span>
          </div>

          <p>{previewEvent.description}</p>

          <div className="chip-row">
            <span className="chip">
              <Calendar size={14} aria-hidden="true" />
              <span>Exchange: {previewEvent.exchangeDate}</span>
            </span>
            <span className="chip">
              Budget: {formatCurrency(previewEvent.budget, previewEvent.currency)}
            </span>
            <span className="chip">
              <Users size={14} aria-hidden="true" />
              <span>{previewEvent.members.length} participants joined</span>
            </span>
          </div>
        </section>
      ) : (
        code.trim().length >= 4 && (
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Search size={18} aria-hidden="true" />
            <p style={{ margin: 0 }}>No event matches &ldquo;{code.trim()}&rdquo; yet. Check the code with your organiser.</p>
          </div>
        )
      )}
    </div>
  );
}
