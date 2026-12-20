import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Gift,
  Leaf,
  Link2,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { createEvent, formatCurrency } from '../services/api';
import { demoSignIn } from '../services/auth';
import { isCloudAmplifyConfigured } from '../services/awsBackend.js';

const STEPS = ['Participants', 'Restrictions', 'Details', 'Publish'];

const EVENT_SUGGESTIONS = [
  'Secret Santa 2026',
  'Christmas Exchange',
  'Office Secret Santa',
  'New Year 2027',
];

const QUICK_DATES = [
  { id: '2026-12-20', label: 'Dec 20, 2026' },
  { id: '2026-12-24', label: 'Dec 24, 2026' },
  { id: '2026-12-25', label: 'Dec 25, 2026' },
  { id: '2027-01-01', label: 'Jan 1, 2027' },
  { id: 'other', label: 'Other' },
];

const QUICK_BUDGETS = ['500', '1000', '2000', 'other'];

const DEFAULT_CUSTOM_MESSAGE =
  "Ho ho ho! You're invited to our Secret Santa gift exchange. Join with your link, add your wishlist & dislikes, and keep your match a secret!";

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

function makeBlankRow() {
  return { id: createParticipantId(), name: '', email: '' };
}

function getLocalDate() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

function isPairBlocked(exclusions, a, b) {
  const aLow = a.toLowerCase();
  const bLow = b.toLowerCase();
  return exclusions.some(
    (rule) =>
      rule.giverName.toLowerCase() === aLow && rule.receiverName.toLowerCase() === bLow
  );
}

export default function CreateGroup({ user }) {
  const [searchParams] = useSearchParams();

  const initialIncludeSelf = searchParams.get('includeSelf') !== 'false';
  const [step, setStep] = useState(0);

  // Step 1: Participants (dynamic rows)
  const [organizerName, setOrganizerName] = useState(user?.name || '');
  const [includeOrganizer, setIncludeOrganizer] = useState(initialIncludeSelf);
  const [participantRows, setParticipantRows] = useState(() =>
    initialIncludeSelf ? [makeBlankRow(), makeBlankRow()] : [makeBlankRow(), makeBlankRow(), makeBlankRow()]
  );

  // Step 2: Restrictions (bidirectional checkboxes)
  const [restrictionsEnabled, setRestrictionsEnabled] = useState(false);
  const [exclusions, setExclusions] = useState([]);
  const [expandedPerson, setExpandedPerson] = useState('');

  // Step 3: Details
  const [name, setName] = useState('Secret Santa 2026');
  const [selectedDatePreset, setSelectedDatePreset] = useState('2026-12-25');
  const [exchangeDate, setExchangeDate] = useState('2026-12-25');
  const [selectedBudgetPreset, setSelectedBudgetPreset] = useState('1000');
  const [budget, setBudget] = useState('1000');
  const [currency, setCurrency] = useState('INR');
  const [joinCode, setJoinCode] = useState(() => randomJoinCode());
  const [addCustomMessage, setAddCustomMessage] = useState(false);
  const [description, setDescription] = useState(DEFAULT_CUSTOM_MESSAGE);
  const [sustainableDefault, setSustainableDefault] = useState(false);

  // Step 4: Publish -> Creating -> Share Invitations
  const [publishPhase, setPublishPhase] = useState('review');
  const [createdEvent, setCreatedEvent] = useState(null);
  const [shareTab, setShareTab] = useState('universal'); // 'universal' | 'personalized'
  const [copiedKey, setCopiedKey] = useState('');

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const validGuests = participantRows
    .map((row) => ({
      ...row,
      name: row.name.trim(),
      email: (row.email || '').trim(),
    }))
    .filter((row) => row.name.length > 0);

  const effectiveOrganizerName = (organizerName.trim() || user?.name || 'Organizer');
  const allParticipantNames = [
    ...(includeOrganizer && user ? [effectiveOrganizerName] : []),
    ...validGuests.map((guest) => guest.name),
  ];

  const handleRowChange = (id, field, value) => {
    setParticipantRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  };

  const handleAddRow = () => {
    setParticipantRows((prev) => [...prev, makeBlankRow()]);
  };

  const handleRemoveRow = (id) => {
    const removed = participantRows.find((row) => row.id === id);
    setParticipantRows((prev) => (prev.length > 1 ? prev.filter((row) => row.id !== id) : prev));
    if (removed?.name.trim()) {
      const removedLow = removed.name.trim().toLowerCase();
      setExclusions((prev) =>
        prev.filter(
          (rule) =>
            rule.giverName.toLowerCase() !== removedLow &&
            rule.receiverName.toLowerCase() !== removedLow
        )
      );
    }
  };

  const handleToggleBidirectional = (personA, personB) => {
    const currentlyBlocked = isPairBlocked(exclusions, personA, personB);
    const aLow = personA.toLowerCase();
    const bLow = personB.toLowerCase();
    if (currentlyBlocked) {
      setExclusions((prev) =>
        prev.filter(
          (rule) =>
            !(
              (rule.giverName.toLowerCase() === aLow && rule.receiverName.toLowerCase() === bLow) ||
              (rule.giverName.toLowerCase() === bLow && rule.receiverName.toLowerCase() === aLow)
            )
        )
      );
    } else {
      setExclusions((prev) => [
        ...prev,
        { giverId: `name-${aLow}`, giverName: personA, receiverId: `name-${bLow}`, receiverName: personB },
        { giverId: `name-${bLow}`, giverName: personB, receiverId: `name-${aLow}`, receiverName: personA },
      ]);
    }
  };

  const getRestrictionCountFor = (personName) => {
    const pLow = personName.toLowerCase();
    return exclusions.filter((rule) => rule.giverName.toLowerCase() === pLow).length;
  };

  const handleDatePreset = (presetId) => {
    setSelectedDatePreset(presetId);
    if (presetId !== 'other') {
      setExchangeDate(presetId);
    }
  };

  const handleBudgetPreset = (preset) => {
    setSelectedBudgetPreset(preset);
    if (preset !== 'other') {
      setBudget(preset);
    }
  };

  const handleContinue = () => {
    setError('');
    if (step === 0) {
      if (includeOrganizer && !effectiveOrganizerName) {
        setError("Enter your name first or uncheck 'Include me'.");
        return;
      }
      if (allParticipantNames.length < 3) {
        setError('Add at least 3 participants total (including yourself if checked) to continue.');
        return;
      }
      const uniqueNames = new Set(allParticipantNames.map((n) => n.toLowerCase()));
      if (uniqueNames.size !== allParticipantNames.length) {
        setError('Each participant needs a unique name.');
        return;
      }
      if (validGuests.some((g) => g.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(g.email))) {
        setError('Enter a valid email address for each participant or leave it blank.');
        return;
      }
      if (!expandedPerson && allParticipantNames.length > 0) {
        setExpandedPerson(allParticipantNames[0]);
      }
    }
    if (step === 2) {
      if (!name.trim()) {
        setError('Please enter an event name.');
        return;
      }
      if (!exchangeDate) {
        setError('Please choose an exchange date.');
        return;
      }
      if (!Number.isFinite(Number(budget)) || Number(budget) <= 0) {
        setError('Please enter a valid gift budget.');
        return;
      }
    }
    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  };

  const handlePublish = async (event) => {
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
    setPublishPhase('generating');

    try {
      const created = await createEvent(
        {
          name: name.trim(),
          description: addCustomMessage ? description.trim() : DEFAULT_CUSTOM_MESSAGE,
          exchangeDate,
          budget: Number(budget),
          currency,
          joinCode,
          minParticipants: Math.max(3, allParticipantNames.length),
          sustainableDefault,
          participants: validGuests,
          includeOrganizer,
          exclusions: restrictionsEnabled ? exclusions : [],
        },
        { ...user, name: effectiveOrganizerName }
      );

      await new Promise((resolve) => setTimeout(resolve, 400));
      setCreatedEvent(created);
      setPublishPhase('share');
    } catch (submitError) {
      setPublishPhase('review');
      setError(submitError instanceof Error ? submitError.message : 'Could not publish event.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      setError('Clipboard access is unavailable. Copy the invitation link manually.');
      return;
    }
    setError('');
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(''), 1800);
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

  const universalLink = createdEvent
    ? `${window.location.origin}/join?code=${encodeURIComponent(createdEvent.joinCode)}`
    : '';
  const invitedMembers = createdEvent?.members.filter((member) => member.id.startsWith('guest-')) || [];
  const uniquePairRestrictions = restrictionsEnabled ? Math.floor(exclusions.length / 2) : 0;

  return (
    <div className="setup-wizard">
      <div className="setup-heading">
        <span className="badge badge-gold">
          <Gift size={14} aria-hidden="true" />
          Secret Santa Generator
        </span>
        <h1>Set up your draw</h1>
        <p>Four quick steps to generate private Secret Santa matches and share invites.</p>
      </div>

      <ol className="setup-progress" aria-label="Secret Santa setup progress">
        {STEPS.map((label, index) => (
          <li
            key={label}
            className="setup-progress-step"
            data-current={step === index}
            data-complete={step > index || (index === 3 && publishPhase === 'share')}
            aria-current={step === index ? 'step' : undefined}
          >
            <span className="setup-progress-marker">
              {step > index || (index === 3 && publishPhase === 'share') ? (
                <Check size={15} aria-hidden="true" />
              ) : (
                index + 1
              )}
            </span>
            <span className="setup-progress-label">{label}</span>
          </li>
        ))}
      </ol>

      <div className="status-banner info setup-privacy">
        <Lock size={17} aria-hidden="true" />
        <span>
          <strong>Privacy Shield active:</strong> The organiser can never see the full pairing list.
          Matches remain sealed in DynamoDB until each participant reveals their own.
        </span>
      </div>

      {error && (
        <div className="status-banner error mb-2" role="alert">
          <span>{error}</span>
        </div>
      )}

      <form className="card setup-card" onSubmit={handlePublish}>
        {/* STEP 1: PARTICIPANTS */}
        <fieldset className="setup-stage" hidden={step !== 0} disabled={step !== 0}>
          <div className="setup-stage-heading">
            <span className="setup-eyebrow">Step 1 of 4</span>
            <h2>Who are you drawing names with?</h2>
            <p>Enter your name and add the friends taking part (minimum 3 participants).</p>
          </div>

          <div className="wizard-organizer-box">
            <div className="field">
              <label htmlFor="organizer-display-name" className="field-label">
                What&apos;s your name?
              </label>
              <input
                id="organizer-display-name"
                type="text"
                className="input"
                value={organizerName}
                onChange={(event) => setOrganizerName(event.target.value)}
                placeholder="Your name"
              />
            </div>

            <label className="wizard-checkbox-row">
              <input
                type="checkbox"
                checked={includeOrganizer}
                onChange={(event) => setIncludeOrganizer(event.target.checked)}
              />
              <span>Include me (the organizer) in the draw</span>
            </label>
          </div>

          <div className="wizard-rows-list" aria-label="Participant name rows">
            {participantRows.map((row, index) => (
              <div className="wizard-participant-input-row" key={row.id}>
                <span className="wizard-row-index" aria-hidden="true">{index + 1}</span>
                <input
                  type="text"
                  className="input"
                  aria-label={`Participant ${index + 1} name`}
                  placeholder={`Friend ${index + 1} name`}
                  value={row.name}
                  onChange={(event) => handleRowChange(row.id, 'name', event.target.value)}
                />
                <input
                  type="email"
                  className="input wizard-email-optional"
                  aria-label={`Participant ${index + 1} email (optional)`}
                  placeholder="Email (optional)"
                  value={row.email}
                  onChange={(event) => handleRowChange(row.id, 'email', event.target.value)}
                />
                <button
                  type="button"
                  className="wizard-row-remove"
                  aria-label={`Remove participant row ${index + 1}`}
                  onClick={() => handleRemoveRow(row.id)}
                  disabled={participantRows.length <= 1}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex-between" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleAddRow}>
              <Plus size={16} aria-hidden="true" />
              Add name {participantRows.length + 1}
            </button>

            <span className={`badge ${allParticipantNames.length >= 3 ? 'badge-emerald' : 'badge-gold'}`}>
              <Users size={13} aria-hidden="true" />
              <span>{allParticipantNames.length} participant(s) ready · min 3</span>
            </span>
          </div>
        </fieldset>

        {/* STEP 2: RESTRICTIONS (BIDIRECTIONAL) */}
        <fieldset className="setup-stage" hidden={step !== 1} disabled={step !== 1}>
          <div className="setup-stage-heading">
            <span className="setup-eyebrow">Step 2 of 4</span>
            <h2>Set draw restrictions</h2>
            <p>Prevent partners, siblings, or housemates from drawing each other.</p>
          </div>

          <div className="status-banner info" style={{ padding: '0.7rem 0.95rem', fontSize: '0.86rem' }}>
            <ShieldAlert size={17} aria-hidden="true" />
            <span>
              <strong>All restrictions are two-way (bidirectional)</strong> — e.g., if Rahul cannot draw Priya, Priya also cannot draw Rahul.
            </span>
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
            <div className="wizard-accordion-list">
              {allParticipantNames.map((person) => {
                const count = getRestrictionCountFor(person);
                const isOpen = expandedPerson === person;
                const others = allParticipantNames.filter((other) => other !== person);
                return (
                  <div className={`wizard-accordion-item${isOpen ? ' is-open' : ''}`} key={person}>
                    <button
                      type="button"
                      className="wizard-accordion-trigger"
                      aria-expanded={isOpen}
                      onClick={() => setExpandedPerson(isOpen ? '' : person)}
                    >
                      <span className="wizard-accordion-person">
                        <span className="avatar-dot" aria-hidden="true">
                          {person.charAt(0).toUpperCase()}
                        </span>
                        <strong>{person}</strong>
                      </span>
                      <span className="wizard-accordion-meta">
                        <span className={`badge ${count > 0 ? 'badge-red' : 'badge-emerald'}`}>
                          {count === 0 ? 'No Restrictions' : `${count} ${count === 1 ? 'restriction' : 'restrictions'}`}
                        </span>
                        {isOpen ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
                      </span>
                    </button>

                    {isOpen && (
                      <div className="wizard-accordion-body">
                        <span className="field-hint" style={{ display: 'block', marginBottom: '0.55rem' }}>
                          {person} cannot draw:
                        </span>
                        <div className="wizard-checkbox-grid">
                          {others.map((other) => {
                            const blocked = isPairBlocked(exclusions, person, other);
                            return (
                              <label key={other} className={`wizard-block-check${blocked ? ' is-blocked' : ''}`}>
                                <input
                                  type="checkbox"
                                  checked={blocked}
                                  onChange={() => handleToggleBidirectional(person, other)}
                                />
                                <span>{other}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </fieldset>

        {/* STEP 3: DETAILS */}
        <fieldset className="setup-stage" hidden={step !== 2} disabled={step !== 2}>
          <div className="setup-stage-heading">
            <span className="setup-eyebrow">Step 3 of 4</span>
            <h2>Add the celebration details</h2>
            <p>Give your exchange a name, date, budget, and optional festive message.</p>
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
              placeholder="e.g., Secret Santa 2026"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <div className="chip-row mt-1">
              {EVENT_SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  className="chip chip-btn"
                  aria-pressed={name === suggestion}
                  onClick={() => setName(suggestion)}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span className="field-label">Gift exchange date</span>
            <div className="wizard-preset-row">
              {QUICK_DATES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`wizard-preset-btn${selectedDatePreset === item.id ? ' is-active' : ''}`}
                  aria-pressed={selectedDatePreset === item.id}
                  onClick={() => handleDatePreset(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            {(selectedDatePreset === 'other' || !QUICK_DATES.some((d) => d.id === exchangeDate)) && (
              <input
                id="exchange-date"
                type="date"
                className="input mt-1"
                min={getLocalDate()}
                value={exchangeDate}
                onChange={(event) => setExchangeDate(event.target.value)}
              />
            )}
          </div>

          <div className="grid-2">
            <div className="field">
              <span className="field-label">Gift budget</span>
              <div className="wizard-preset-row">
                {QUICK_BUDGETS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    className={`wizard-preset-btn${selectedBudgetPreset === amt ? ' is-active' : ''}`}
                    aria-pressed={selectedBudgetPreset === amt}
                    onClick={() => handleBudgetPreset(amt)}
                  >
                    {amt === 'other' ? 'Other' : formatCurrency(Number(amt), currency)}
                  </button>
                ))}
              </div>
              {selectedBudgetPreset === 'other' && (
                <input
                  id="event-budget"
                  type="number"
                  min="1"
                  className="input mt-1"
                  value={budget}
                  onChange={(event) => setBudget(event.target.value)}
                  placeholder="Enter custom budget"
                />
              )}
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
            <label className="wizard-checkbox-row">
              <input
                type="checkbox"
                checked={addCustomMessage}
                onChange={(event) => setAddCustomMessage(event.target.checked)}
              />
              <span><strong>Add Custom Message</strong> (shown on participant reveal &amp; invite screens)</span>
            </label>
            {addCustomMessage && (
              <textarea
                id="event-desc"
                className="textarea mt-1"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={3}
              />
            )}
          </div>

          <div className="field">
            <label htmlFor="join-code" className="field-label">Group invite code</label>
            <div className="setup-code-row">
              <input
                id="join-code"
                name="joinCode"
                className="input mono-code-input"
                required
                minLength={4}
                value={joinCode}
                onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
              />
              <button type="button" className="btn btn-secondary" onClick={() => setJoinCode(randomJoinCode())}>
                <RefreshCw size={16} aria-hidden="true" />
                New code
              </button>
            </div>
          </div>

          <div className="gift-eco-control" data-active={sustainableDefault ? 'true' : 'false'}>
            <div className="gift-eco-icon"><Leaf size={19} aria-hidden="true" /></div>
            <div className="gift-eco-copy">
              <strong>Sustainable Gift Mode</strong>
              <span>Prioritise handmade, reusable, local, and low-waste gift ideas</span>
            </div>
            <button
              type="button"
              className="gift-eco-switch"
              role="switch"
              aria-checked={sustainableDefault}
              aria-label="Sustainable Gift Mode"
              onClick={() => setSustainableDefault((previous) => !previous)}
            >
              <span />
            </button>
          </div>
        </fieldset>

        {/* STEP 4: PUBLISH, GENERATING, EMAIL SAVE & SHARE LINKS */}
        <fieldset className="setup-stage" hidden={step !== 3} disabled={step !== 3}>
          {publishPhase === 'review' && (
            <>
              <div className="setup-stage-heading">
                <span className="setup-eyebrow">Step 4 of 4</span>
                <h2>Ready to publish?</h2>
                <p>Review your setup. Invite participants to join before the organizer draws names.</p>
              </div>

              <div className="setup-review">
                <div className="setup-review-item">
                  <Users size={18} aria-hidden="true" />
                  <span><strong>{allParticipantNames.length}</strong> participants</span>
                </div>
                <div className="setup-review-item">
                  <ShieldAlert size={18} aria-hidden="true" />
                  <span><strong>{uniquePairRestrictions}</strong> two-way restriction(s)</span>
                </div>
                <div className="setup-review-item">
                  <CalendarDays size={18} aria-hidden="true" />
                  <span>Exchange date: <strong>{exchangeDate}</strong></span>
                </div>
                <div className="setup-review-item">
                  <Gift size={18} aria-hidden="true" />
                  <span>Budget: <strong>{formatCurrency(Number(budget || 0), currency)}</strong></span>
                </div>
              </div>
            </>
          )}

          {publishPhase === 'generating' && (
            <div className="wizard-generating-state" role="status">
              <Loader2 size={36} className="wizard-spinner" aria-hidden="true" />
              <h2>Creating your exchange...</h2>
              <p>Preparing the invitation links and saving your group settings.</p>
            </div>
          )}

          {publishPhase === 'share' && createdEvent && (
            <div className="wizard-share-screen">
              <div className="setup-stage-heading">
                <span className="badge badge-emerald mb-1">
                  <Check size={13} aria-hidden="true" />
                  Event Published · Draw Pending
                </span>
                <h2>Share Your Invitations</h2>
                <p>
                  Invite each participant to join and add a wishlist. Once everyone has joined, draw names privately from your Dashboard.
                </p>
              </div>

              <div className="gift-tabs" role="tablist" aria-label="Invitation link type">
                <button
                  type="button"
                  role="tab"
                  aria-selected={shareTab === 'universal'}
                  className={`gift-tab-btn${shareTab === 'universal' ? ' is-active' : ''}`}
                  onClick={() => setShareTab('universal')}
                >
                  Universal Shared Link
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={shareTab === 'personalized'}
                  className={`gift-tab-btn${shareTab === 'personalized' ? ' is-active' : ''}`}
                  onClick={() => setShareTab('personalized')}
                >
                  Name-Specific Links ({invitedMembers.length})
                </button>
              </div>

              {shareTab === 'universal' ? (
                <div className="wizard-share-panel">
                  <span className="field-hint">
                    Share this group link. Participants sign in, choose their name, and join before the organizer draws.
                  </span>
                  <div className="wizard-copy-row">
                    <input
                      type="text"
                      readOnly
                      className="input"
                      value={universalLink}
                      aria-label="Universal shared invite link"
                    />
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleCopy('universal', universalLink)}
                    >
                      {copiedKey === 'universal' ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                      {copiedKey === 'universal' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
              ) : (
                <ul className="wizard-personal-links" aria-label="Name-specific invite links">
                  {invitedMembers.map((member) => {
                    const personalUrl = `${window.location.origin}/join?code=${encodeURIComponent(
                      createdEvent.joinCode
                    )}&participant=${encodeURIComponent(member.id)}`;
                    return (
                      <li key={member.id} className="wizard-personal-link-row">
                        <span className="wizard-accordion-person">
                          <span className="avatar-dot" aria-hidden="true">
                            {member.name.charAt(0).toUpperCase()}
                          </span>
                          <strong>{member.name}</strong>
                        </span>
                        <span className="wizard-personal-url" title={personalUrl}>
                          <Link2 size={13} aria-hidden="true" />
                          <span>…&amp;participant={member.id.slice(0, 10)}</span>
                        </span>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleCopy(member.id, personalUrl)}
                        >
                          {copiedKey === member.id ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                          {copiedKey === member.id ? 'Copied' : 'Copy'}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              <div className="flex-wrap mt-2">
                <Link to={`/dashboard?eventId=${encodeURIComponent(createdEvent.id)}`} className="btn btn-primary">
                  Go to Dashboard
                </Link>
              </div>
            </div>
          )}
        </fieldset>

        {publishPhase === 'review' && (
          <div className="setup-actions">
            <Link to="/dashboard" className="btn btn-ghost setup-cancel">Cancel</Link>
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
                {busy ? 'Publishing...' : 'Publish Event'}
              </button>
            )}
          </div>
        )}
      </form>
    </div>
  );
}
