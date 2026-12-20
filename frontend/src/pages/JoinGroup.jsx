import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Calendar, Leaf, Search, UserPlus, Users } from 'lucide-react';
import { demoSignIn } from '../services/auth';
import { isAwsBackendConfigured, isCloudAmplifyConfigured } from '../services/awsBackend.js';
import { formatCurrency, getEventByCode, joinEvent } from '../services/api';

const SAMPLE_CODES = ['ECOSWAP6', 'WINTER26'];

export default function JoinGroup({ user }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const requestedCode = searchParams.get('code') || '';
  const [code, setCode] = useState(() => requestedCode || 'ECOSWAP6');
  const requestedParticipantId =
    requestedCode.toUpperCase() === code.trim().toUpperCase()
      ? searchParams.get('participant') || ''
      : '';
  const [participantId, setParticipantId] = useState(requestedParticipantId);
  const [previewEvent, setPreviewEvent] = useState(null);
  const [error, setError] = useState('');
  const [invalidInvite, setInvalidInvite] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function lookup() {
      const clean = code.trim();
      if (isAwsBackendConfigured() && !user) {
        if (active) setPreviewEvent(null);
        return;
      }
      if (clean.length < 4) {
        if (active) setPreviewEvent(null);
        return;
      }
      try {
        const found = await getEventByCode(clean);
        if (active) {
          setPreviewEvent(found);
          const requestedInvite = requestedParticipantId
            ? found?.members?.find(
                (member) => member.id === requestedParticipantId && member.id.startsWith('guest-')
              )
            : null;
          if (requestedParticipantId && found && !requestedInvite) {
            setParticipantId('');
            setInvalidInvite(true);
            setError('This name-specific invitation has already been claimed or is no longer available.');
            return;
          }
          setInvalidInvite(false);
          setError('');
          const availableInvite = requestedInvite || found?.members?.find(
            (member) => member.id.startsWith('guest-') || member.id === user?.id
          );
          setParticipantId(availableInvite?.id || '');
        }
      } catch (lookupError) {
        if (active) setError(lookupError.message);
      }
    }
    lookup();
    return () => {
      active = false;
    };
  }, [code, requestedParticipantId, user]);

  const handleJoin = async (e) => {
    e.preventDefault();
    setError('');
    if (!user) {
      setError('Please sign in first to join a Secret Santa event.');
      return;
    }
    setBusy(true);
    try {
      const joined = await joinEvent(code, user, participantId);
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
          <p>Enter the invite code shared by your organiser to view the group and add your wishlist.</p>
        </div>
      </div>

      {!user && (
        <div className="status-banner info mb-2">
          <div>
            <strong>Sign in to join a group:</strong>{' '}
            <Link to={`/login?next=${encodeURIComponent(`${location.pathname}${location.search}`)}`}>
              Sign In / Create Account
            </Link>
            {!isCloudAmplifyConfigured() && <> or{' '}
            <button
              type="button"
              className="btn btn-gold btn-sm"
              style={{ marginLeft: '0.5rem' }}
              onClick={() => demoSignIn('user-joshna')}
            >
              Try as Guest (Joshna)
            </button></>}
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
            Codes are not case-sensitive. Click a sample code below or type your own.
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
            placeholder="e.g., ECOSWAP6"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
          />
          <div className="chip-row mt-1">
            {SAMPLE_CODES.map((sample) => (
              <button
                key={sample}
                type="button"
                className="chip chip-btn"
                aria-pressed={code.trim().toUpperCase() === sample}
                onClick={() => setCode(sample)}
              >
                Sample: {sample}
              </button>
            ))}
          </div>
        </div>

        {previewEvent && (
          <div className="field">
            <label htmlFor="participant-slot" className="field-label">I&apos;m joining as</label>
            <select
              id="participant-slot"
              className="select"
              value={participantId}
              onChange={(event) => setParticipantId(event.target.value)}
            >
              <option value="">A new participant</option>
              {previewEvent.members
                .filter((member) => member.id.startsWith('guest-') || member.id === user?.id)
                .map((member) => (
                  <option key={member.id} value={member.id}>{member.name}</option>
                ))}
            </select>
          </div>
        )}

        <button
          type="submit"
          className="btn btn-primary"
          disabled={busy || !previewEvent || invalidInvite}
        >
          <UserPlus size={17} aria-hidden="true" />
          <span>{busy ? 'Joining...' : 'Join Event & Set Wishlist'}</span>
        </button>
      </form>

      {previewEvent ? (
        <section className="card card-highlight" aria-labelledby="event-preview-heading">
          <div className="card-header">
            <div>
              <span className="badge badge-gold mb-1">Group Found</span>
              <h2 id="event-preview-heading" style={{ fontSize: '1.4rem', marginBottom: '0.2rem' }}>
                {previewEvent.name}
              </h2>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Organised by {previewEvent.organizerName}
              </span>
            </div>
            <div className="flex-wrap" style={{ gap: '0.4rem' }}>
              {previewEvent.sustainableDefault && (
                <span className="badge badge-emerald">
                  <Leaf size={12} aria-hidden="true" />
                  <span>Eco Mode</span>
                </span>
              )}
              <span className="badge badge-emerald">{previewEvent.status}</span>
            </div>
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
        code.trim().length >= 4 && !(isAwsBackendConfigured() && !user) && (
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Search size={18} aria-hidden="true" />
            <p style={{ margin: 0 }}>No event matches &ldquo;{code.trim()}&rdquo; yet. Check the code with your organiser.</p>
          </div>
        )
      )}
    </div>
  );
}
