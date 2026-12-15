import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, RefreshCw, ShieldAlert, Sparkles, X } from 'lucide-react';
import { createEvent } from '../services/api';
import { demoSignIn } from '../services/auth';

function randomJoinCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `SANTA-${suffix}`;
}

export default function CreateGroup({ user }) {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [exchangeDate, setExchangeDate] = useState('2026-12-25');
  const [budget, setBudget] = useState('1000');
  const [currency, setCurrency] = useState('INR');
  const [joinCode, setJoinCode] = useState(() => randomJoinCode());
  const [minParticipants, setMinParticipants] = useState('4');

  const [giverName, setGiverName] = useState('');
  const [receiverName, setReceiverName] = useState('');
  const [exclusions, setExclusions] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleAddExclusion = () => {
    const g = giverName.trim();
    const r = receiverName.trim();
    if (!g || !r || g.toLowerCase() === r.toLowerCase()) return;
    setExclusions((prev) => [
      ...prev,
      {
        giverId: `name-${g.toLowerCase()}`,
        giverName: g,
        receiverId: `name-${r.toLowerCase()}`,
        receiverName: r,
      },
    ]);
    setGiverName('');
    setReceiverName('');
  };

  const removeExclusion = (idx) => {
    setExclusions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!user) {
      setError('Please sign in first before creating an event.');
      return;
    }
    setBusy(true);
    try {
      const created = await createEvent(
        {
          name,
          description,
          exchangeDate,
          budget,
          currency,
          joinCode,
          minParticipants,
          exclusions,
        },
        user
      );
      navigate(`/wishlist?eventId=${encodeURIComponent(created.id)}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return (
      <div className="container-narrow">
        <div className="card card-highlight" style={{ textAlign: 'center' }}>
          <h1>Create a Secret Santa Event</h1>
          <p className="mb-2">Sign in first so you are registered as the event organiser.</p>
          <div className="flex-wrap" style={{ justifyContent: 'center' }}>
            <Link to="/login" className="btn btn-primary">Login / Sign Up</Link>
            <button type="button" className="btn btn-gold" onClick={() => demoSignIn('user-joshna')}>
              Demo Sign In as Joshna
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-narrow">
      <div className="page-head">
        <div>
          <h1>Create Secret Santa Event</h1>
          <p>Configure your gift exchange rules, budget cap, invite code, and exclusions.</p>
        </div>
      </div>

      {error && (
        <div className="status-banner error mb-2" role="alert">
          <span>{error}</span>
        </div>
      )}

      <form className="card form-stack" onSubmit={handleSubmit} method="POST">
        <div className="field">
          <label htmlFor="event-name" className="field-label">
            Event Name <span className="required-star" aria-hidden="true">*</span>
          </label>
          <input
            id="event-name"
            name="name"
            type="text"
            className="input"
            required
            placeholder="e.g., Christmas Secret Santa 2026"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <div className="error-msg">Please enter an event name.</div>
        </div>

        <div className="field">
          <label htmlFor="event-desc" className="field-label">
            Description
          </label>
          <textarea
            id="event-desc"
            name="description"
            className="textarea"
            placeholder="Share gift exchange theme, meetup time, or delivery instructions..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="grid-2">
          <div className="field">
            <label htmlFor="exchange-date" className="field-label">
              Gift Exchange Date <span className="required-star" aria-hidden="true">*</span>
            </label>
            <input
              id="exchange-date"
              name="exchangeDate"
              type="date"
              className="input"
              required
              value={exchangeDate}
              onChange={(e) => setExchangeDate(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="min-participants" className="field-label">
              Minimum Participants <span className="required-star" aria-hidden="true">*</span>
            </label>
            <input
              id="min-participants"
              name="minParticipants"
              type="number"
              min="3"
              max="50"
              className="input"
              required
              value={minParticipants}
              onChange={(e) => setMinParticipants(e.target.value)}
            />
          </div>
        </div>

        <div className="grid-2">
          <div className="field">
            <label htmlFor="event-budget" className="field-label">
              Maximum Budget <span className="required-star" aria-hidden="true">*</span>
            </label>
            <input
              id="event-budget"
              name="budget"
              type="number"
              min="1"
              className="input"
              required
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="event-currency" className="field-label">
              Currency
            </label>
            <select
              id="event-currency"
              name="currency"
              className="select"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>
        </div>

        <div className="field">
          <label htmlFor="join-code" className="field-label">
            Joining Code <span className="required-star" aria-hidden="true">*</span>
          </label>
          <span id="join-code-hint" className="field-hint">
            Share this code or invite URL with participants.
          </span>
          <div className="flex-wrap">
            <input
              id="join-code"
              name="joinCode"
              type="text"
              className="input"
              style={{ flex: 1, fontFamily: 'var(--font-mono)', textTransform: 'uppercase' }}
              required
              minLength={4}
              aria-describedby="join-code-hint"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setJoinCode(randomJoinCode())}
            >
              <RefreshCw size={16} aria-hidden="true" />
              <span>Regenerate</span>
            </button>
          </div>
        </div>

        <fieldset className="fieldset-box">
          <legend>
            <ShieldAlert size={14} style={{ verticalAlign: 'middle', marginRight: '0.35rem' }} aria-hidden="true" />
            Exclusion Rules (Optional)
          </legend>
          <p className="field-hint mb-2">
            Prevent specific pairings (e.g., Rahul cannot give a gift to Priya).
          </p>

          <div className="grid-2 mb-2">
            <div className="field">
              <label htmlFor="excl-giver" className="field-label">Giver Name</label>
              <input
                id="excl-giver"
                type="text"
                className="input"
                placeholder="e.g., Rahul"
                value={giverName}
                onChange={(e) => setGiverName(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="excl-receiver" className="field-label">Cannot Give To</label>
              <input
                id="excl-receiver"
                type="text"
                className="input"
                placeholder="e.g., Priya"
                value={receiverName}
                onChange={(e) => setReceiverName(e.target.value)}
              />
            </div>
          </div>

          <button type="button" className="btn btn-secondary btn-sm mb-2" onClick={handleAddExclusion}>
            <Plus size={15} aria-hidden="true" />
            <span>Add Exclusion Rule</span>
          </button>

          {exclusions.length > 0 && (
            <div className="chip-row">
              {exclusions.map((rule, idx) => (
                <span key={`${rule.giverName}-${rule.receiverName}-${idx}`} className="chip">
                  <span>{rule.giverName} &rarr; &times; {rule.receiverName}</span>
                  <button
                    type="button"
                    className="chip-remove"
                    onClick={() => removeExclusion(idx)}
                    aria-label={`Remove rule ${rule.giverName} cannot give to ${rule.receiverName}`}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </fieldset>

        <div className="flex-between">
          <Link to="/dashboard" className="btn btn-ghost">Cancel</Link>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            <Sparkles size={17} aria-hidden="true" />
            <span>{busy ? 'Creating Event...' : 'Create Event & Add Wishlist'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
