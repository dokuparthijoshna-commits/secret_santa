import { useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Gift,
  Leaf,
  Lock,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { createEvent } from '../services/api';
import { demoSignIn } from '../services/auth';
import { isCloudAmplifyConfigured } from '../services/awsBackend.js';

const STEPS = ['Participants', 'Restrictions', 'Details', 'Publish'];

function randomJoinCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `SANTA-${suffix}`;
}

function createParticipantId() {
  return `guest-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function getDefaultExchangeDate() {
  const now = new Date();
  const year = now.getMonth() === 11 && now.getDate() > 25
    ? now.getFullYear() + 1
    : now.getFullYear();
  return `${year}-12-25`;
}

function getLocalDate() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export default function CreateGroup({ user }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const formRef = useRef(null);
  const includeOrganizer = searchParams.get('includeSelf') !== 'false';
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [exchangeDate, setExchangeDate] = useState(getDefaultExchangeDate);
  const [budget, setBudget] = useState('1000');
  const [currency, setCurrency] = useState('INR');
  const [joinCode, setJoinCode] = useState(() => randomJoinCode());
  const [minParticipants, setMinParticipants] = useState('3');
  const [sustainableDefault, setSustainableDefault] = useState(false);
  const [participants, setParticipants] = useState([]);
  const [participantName, setParticipantName] = useState('');
  const [participantEmail, setParticipantEmail] = useState('');
  const [restrictionsEnabled, setRestrictionsEnabled] = useState(false);
  const [giverName, setGiverName] = useState('');
  const [receiverName, setReceiverName] = useState('');
  const [exclusions, setExclusions] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const participantNames = [
    ...(includeOrganizer && user ? [user.name] : []),
    ...participants.map((participant) => participant.name),
  ];

  const handleAddParticipant = () => {
    const cleanName = participantName.trim();
    const cleanEmail = participantEmail.trim();
    if (!cleanName) {
      setError('Enter a participant name first.');
      return;
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Enter a valid email address or leave the email field blank.');
      return;
    }
    const duplicateName = participantNames.some(
      (existingName) => existingName.toLowerCase() === cleanName.toLowerCase()
    );
    const duplicateEmail =
      cleanEmail &&
      participants.some(
        (participant) => participant.email?.toLowerCase() === cleanEmail.toLowerCase()
      );
    if (duplicateName || duplicateEmail) {
      setError('That participant is already on the list.');
      return;
    }

    setError('');
    setParticipants((current) => [
      ...current,
      { id: createParticipantId(), name: cleanName, email: cleanEmail },
    ]);
    setParticipantName('');
    setParticipantEmail('');
  };

  const handleRemoveParticipant = (participantId) => {
    const removed = participants.find((participant) => participant.id === participantId);
    setParticipants((current) => current.filter((participant) => participant.id !== participantId));
    if (removed) {
      setExclusions((current) =>
        current.filter(
          (rule) =>
            rule.giverName.toLowerCase() !== removed.name.toLowerCase() &&
            rule.receiverName.toLowerCase() !== removed.name.toLowerCase()
        )
      );
    }
  };

  const handleAddExclusion = () => {
    if (!giverName || !receiverName || giverName === receiverName) {
      setError('Choose two different participants for this restriction.');
      return;
    }
    if (
      exclusions.some(
        (rule) =>
          rule.giverName === giverName && rule.receiverName === receiverName
      )
    ) {
      setError('That restriction has already been added.');
      return;
    }
    setError('');
    setExclusions((current) => [
      ...current,
      {
        giverId: `name-${giverName.toLowerCase()}`,
        giverName,
        receiverId: `name-${receiverName.toLowerCase()}`,
        receiverName,
      },
    ]);
    setGiverName('');
    setReceiverName('');
  };

  const handleContinue = () => {
    setError('');
    if (step === 0) {
      const count = participants.length + (includeOrganizer && user ? 1 : 0);
      if (count < 3) {
        setError('Add at least three participants to make a Secret Santa draw.');
        return;
      }
    }
    if (step === 2 && !formRef.current.reportValidity()) return;
    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (step < STEPS.length - 1) {
      handleContinue();
      return;
    }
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
          sustainableDefault,
          participants,
          includeOrganizer,
          exclusions: restrictionsEnabled ? exclusions : [],
        },
        user
      );
      navigate(`/dashboard?eventId=${encodeURIComponent(created.id)}`);
    } catch (submitError) {
      setError(submitError.message);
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
            {!isCloudAmplifyConfigured() && (
              <button type="button" className="btn btn-gold" onClick={() => demoSignIn('user-joshna')}>
                Demo Sign In as Joshna
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="setup-wizard">
      <div className="setup-heading">
        <span className="badge badge-gold">
          <Gift size={14} aria-hidden="true" />
          Your Secret Santa
        </span>
        <h1>Set up your draw</h1>
        <p>Four quick steps to get your gift exchange ready.</p>
      </div>

      <ol className="setup-progress" aria-label="Secret Santa setup progress">
        {STEPS.map((label, index) => (
          <li
            key={label}
            className="setup-progress-step"
            data-current={step === index}
            data-complete={step > index}
            aria-current={step === index ? 'step' : undefined}
          >
            <span className="setup-progress-marker">
              {step > index ? <Check size={15} aria-hidden="true" /> : index + 1}
            </span>
            <span className="setup-progress-label">{label}</span>
          </li>
        ))}
      </ol>

      <div className="status-banner info setup-privacy">
        <Lock size={17} aria-hidden="true" />
        <span>Your draw stays private. The organiser can never see everyone&apos;s matches.</span>
      </div>

      {error && (
        <div className="status-banner error mb-2" role="alert">
          <span>{error}</span>
        </div>
      )}

      <form ref={formRef} className="card setup-card" onSubmit={handleSubmit}>
        <fieldset className="setup-stage" hidden={step !== 0} disabled={step !== 0}>
          <div className="setup-stage-heading">
            <span className="setup-eyebrow">Step 1 of 4</span>
            <h2>Who&apos;s joining the draw?</h2>
            <p>Add the people taking part. You need at least three participants.</p>
          </div>

          {includeOrganizer && (
            <div className="participant-row participant-organizer">
              <span className="avatar-dot">{user.name.charAt(0).toUpperCase()}</span>
              <span className="participant-row-name">{user.name}</span>
              <span className="badge badge-emerald">Organizer</span>
            </div>
          )}

          {!includeOrganizer && (
            <p className="field-hint">You&apos;re organizing this exchange but won&apos;t be included in the draw.</p>
          )}

          <div className="grid-2 participant-entry">
            <div className="field">
              <label htmlFor="participant-name" className="field-label">Participant name</label>
              <input
                id="participant-name"
                className="input"
                value={participantName}
                onChange={(event) => setParticipantName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    handleAddParticipant();
                  }
                }}
                placeholder="e.g., Alex"
              />
            </div>
            <div className="field">
              <label htmlFor="participant-email" className="field-label">Email <span className="field-hint">(optional)</span></label>
              <input
                id="participant-email"
                type="email"
                className="input"
                value={participantEmail}
                onChange={(event) => setParticipantEmail(event.target.value)}
                placeholder="alex@example.com"
              />
            </div>
          </div>

          <button type="button" className="btn btn-secondary btn-sm" onClick={handleAddParticipant}>
            <Plus size={16} aria-hidden="true" />
            Add participant
          </button>

          {participants.length > 0 && (
            <ul className="participant-list" aria-label="Added participants">
              {participants.map((participant) => (
                <li className="participant-row" key={participant.id}>
                  <span className="avatar-dot">{participant.name.charAt(0).toUpperCase()}</span>
                  <span className="participant-row-details">
                    <span className="participant-row-name">{participant.name}</span>
                    {participant.email && <span className="field-hint">{participant.email}</span>}
                  </span>
                  <button
                    type="button"
                    className="chip-remove"
                    aria-label={`Remove ${participant.name}`}
                    onClick={() => handleRemoveParticipant(participant.id)}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <p className="setup-count">
            <Users size={15} aria-hidden="true" />
            {participants.length + (includeOrganizer ? 1 : 0)} participant(s) added
          </p>
        </fieldset>

        <fieldset className="setup-stage" hidden={step !== 1} disabled={step !== 1}>
          <div className="setup-stage-heading">
            <span className="setup-eyebrow">Step 2 of 4</span>
            <h2>Set draw restrictions</h2>
            <p>Keep certain people from drawing each other, such as partners or housemates.</p>
          </div>

          <fieldset className="restriction-choice">
            <label className="restriction-option">
              <input
                type="radio"
                name="restriction-choice"
                checked={restrictionsEnabled}
                onChange={() => setRestrictionsEnabled(true)}
              />
              <span>Yes, I want to set draw restrictions</span>
            </label>
            <label className="restriction-option">
              <input
                type="radio"
                name="restriction-choice"
                checked={!restrictionsEnabled}
                onChange={() => setRestrictionsEnabled(false)}
              />
              <span>No, skip this step</span>
            </label>
          </fieldset>

          {restrictionsEnabled && (
            <div className="restriction-editor">
              <div className="grid-2">
                <div className="field">
                  <label htmlFor="excl-giver" className="field-label">This person</label>
                  <select
                    id="excl-giver"
                    className="select"
                    value={giverName}
                    onChange={(event) => setGiverName(event.target.value)}
                  >
                    <option value="">Choose participant</option>
                    {participantNames.map((participant) => (
                      <option key={participant} value={participant}>{participant}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="excl-receiver" className="field-label">Cannot draw</label>
                  <select
                    id="excl-receiver"
                    className="select"
                    value={receiverName}
                    onChange={(event) => setReceiverName(event.target.value)}
                  >
                    <option value="">Choose participant</option>
                    {participantNames.map((participant) => (
                      <option key={participant} value={participant}>{participant}</option>
                    ))}
                  </select>
                </div>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleAddExclusion}>
                <ShieldAlert size={15} aria-hidden="true" />
                Add restriction
              </button>

              {exclusions.length > 0 && (
                <ul className="restriction-list">
                  {exclusions.map((rule, index) => (
                    <li key={`${rule.giverName}-${rule.receiverName}-${index}`}>
                      <span><strong>{rule.giverName}</strong> cannot draw <strong>{rule.receiverName}</strong></span>
                      <button
                        type="button"
                        className="chip-remove"
                        aria-label={`Remove restriction: ${rule.giverName} cannot draw ${rule.receiverName}`}
                        onClick={() => setExclusions((current) => current.filter((_, i) => i !== index))}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </fieldset>

        <fieldset className="setup-stage" hidden={step !== 2} disabled={step !== 2}>
          <div className="setup-stage-heading">
            <span className="setup-eyebrow">Step 3 of 4</span>
            <h2>Add the celebration details</h2>
            <p>Give your exchange a name, date, and a comfortable gift budget.</p>
          </div>

          <div className="field">
            <label htmlFor="event-name" className="field-label">
              Event name <span className="required-star" aria-hidden="true">*</span>
            </label>
            <input
              id="event-name"
              name="name"
              className="input"
              required
              placeholder="e.g., The 2026 Friends Gift Swap"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="event-desc" className="field-label">A note for your group <span className="field-hint">(optional)</span></label>
            <textarea
              id="event-desc"
              name="description"
              className="textarea"
              placeholder="Add a theme, meetup details, or delivery instructions..."
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="exchange-date" className="field-label">
                Exchange date <span className="required-star" aria-hidden="true">*</span>
              </label>
              <input
                id="exchange-date"
                name="exchangeDate"
                type="date"
                className="input"
                required
                min={getLocalDate()}
                value={exchangeDate}
                onChange={(event) => setExchangeDate(event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="min-participants" className="field-label">
                Minimum participants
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
                onChange={(event) => setMinParticipants(event.target.value)}
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="event-budget" className="field-label">
                Gift budget <span className="required-star" aria-hidden="true">*</span>
              </label>
              <input
                id="event-budget"
                name="budget"
                type="number"
                min="1"
                className="input"
                required
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="event-currency" className="field-label">Currency</label>
              <select
                id="event-currency"
                name="currency"
                className="select"
                value={currency}
                onChange={(event) => setCurrency(event.target.value)}
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="join-code" className="field-label">Group invite code</label>
            <span id="join-code-hint" className="field-hint">Share this code so friends can join later.</span>
            <div className="setup-code-row">
              <input
                id="join-code"
                name="joinCode"
                className="input mono-code-input"
                required
                minLength={4}
                aria-describedby="join-code-hint"
                value={joinCode}
                onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
              />
              <button type="button" className="btn btn-secondary" onClick={() => setJoinCode(randomJoinCode())}>
                <RefreshCw size={16} aria-hidden="true" />
                New code
              </button>
            </div>
          </div>

          <label className="setup-eco-option">
            <input
              type="checkbox"
              checked={sustainableDefault}
              onChange={(event) => setSustainableDefault(event.target.checked)}
            />
            <span>
              <strong><Leaf size={15} aria-hidden="true" /> Make this a sustainable gift exchange</strong>
              <span className="field-hint">Prioritise handmade, reusable, and low-waste gift ideas.</span>
            </span>
          </label>
        </fieldset>

        <fieldset className="setup-stage" hidden={step !== 3} disabled={step !== 3}>
          <div className="setup-stage-heading">
            <span className="setup-eyebrow">Step 4 of 4</span>
            <h2>Ready to publish?</h2>
            <p>Review your Secret Santa setup before creating the group.</p>
          </div>

          <div className="setup-review">
            <div className="setup-review-item">
              <Users size={18} aria-hidden="true" />
              <span><strong>{participantNames.length}</strong> participants</span>
            </div>
            <div className="setup-review-item">
              <ShieldAlert size={18} aria-hidden="true" />
              <span><strong>{restrictionsEnabled ? exclusions.length : 0}</strong> restrictions</span>
            </div>
            <div className="setup-review-item">
              <CalendarDays size={18} aria-hidden="true" />
              <span>Exchange date: <strong>{exchangeDate}</strong></span>
            </div>
            <div className="setup-review-item">
              <Gift size={18} aria-hidden="true" />
              <span>Gift budget: <strong>{currency} {Number(budget || 0).toLocaleString()}</strong></span>
            </div>
          </div>

          <div className="status-banner info">
            <Lock size={17} aria-hidden="true" />
            <span>Publishing creates your group and invite code. You can draw names from your dashboard once everyone is ready.</span>
          </div>
        </fieldset>

        <div className="setup-actions">
          <Link to="/" className="btn btn-ghost setup-cancel">Cancel</Link>
          {step > 0 && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setError('');
                setStep((current) => current - 1);
              }}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Back
            </button>
          )}
          {step < STEPS.length - 1 ? (
            <button type="button" className="btn btn-primary" onClick={handleContinue}>
              Continue
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          ) : (
            <button type="submit" className="btn btn-primary" disabled={busy}>
              <Sparkles size={16} aria-hidden="true" />
              {busy ? 'Publishing...' : 'Publish Secret Santa'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
