import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Leaf, ShieldCheck, SlidersHorizontal, Sparkles } from 'lucide-react';
import GiftCard from '../components/GiftCard';
import {
  formatCurrency,
  getGiftRecommendations,
  getMyAssignment,
  listMyEvents,
} from '../services/api';

const VIBES = [
  { id: 'all', label: 'All Ideas' },
  { id: 'techy', label: 'Tech & Desk' },
  { id: 'thoughtful', label: 'Thoughtful & Books' },
  { id: 'cozy', label: 'Cozy & Treats' },
  { id: 'budget', label: 'Practical Savers' },
];

export default function Recommendations({ user }) {
  const [searchParams] = useSearchParams();
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(searchParams.get('eventId') || '');
  const [assignment, setAssignment] = useState(null);

  // Custom / Guest Gift Finder state so anyone can use Gift Finder immediately
  const [customMode, setCustomMode] = useState(false);
  const [customName, setCustomName] = useState('Your Friend');
  const [customInterests, setCustomInterests] = useState('Coffee, Books, Plants');
  const [customDislikes, setCustomDislikes] = useState('Perfumes');

  const [vibe, setVibe] = useState('all');
  const [sustainableMode, setSustainableMode] = useState(() => searchParams.get('eco') === 'true');
  const [customBudget, setCustomBudget] = useState(1000);
  const [result, setResult] = useState(null);
  const [shortlisted, setShortlisted] = useState({});

  useEffect(() => {
    let active = true;
    async function loadEvents() {
      if (!user) {
        setEvents([]);
        setCustomMode(true);
        return;
      }
      const myEvents = await listMyEvents(user.id);
      if (!active) return;
      setEvents(myEvents);
      if (myEvents.length > 0) {
        const req = searchParams.get('eventId');
        const initial = req && myEvents.some((e) => e.id === req) ? req : myEvents[0].id;
        setSelectedEventId(initial);
      } else {
        setCustomMode(true);
      }
    }
    loadEvents();
    return () => {
      active = false;
    };
  }, [user, searchParams]);

  useEffect(() => {
    let active = true;
    async function loadAssignment() {
      if (!user || !selectedEventId) return;
      const data = await getMyAssignment(selectedEventId, user.id);
      if (!active) return;
      setAssignment(data);
      if (data?.drawn) {
        setCustomMode(false);
        if (data.event?.budget) {
          setCustomBudget(Number(data.event.budget));
        }
        if (
          searchParams.get('eco') !== 'true' &&
          (data.event?.sustainableDefault || data.recipientWishlist?.preferEco)
        ) {
          setSustainableMode(true);
        }
      } else {
        setCustomMode(true);
      }
    }
    loadAssignment();
    return () => {
      active = false;
    };
  }, [user, selectedEventId, searchParams]);

  useEffect(() => {
    let active = true;
    async function computeSuggestions() {
      if (!customMode && assignment?.drawn && assignment.recipient) {
        const wl = assignment.recipientWishlist || {};
        const rec = await getGiftRecommendations({
          recipientName: assignment.recipient.name,
          interests: wl.interests || [],
          wishlist: wl.desiredGifts || [],
          dislikes: wl.dislikes || [],
          favouriteColour: wl.favouriteColour || '',
          favouriteFood: wl.favouriteFood || '',
          categories: wl.categories || [],
          budget: Math.min(Number(customBudget) || assignment.event.budget, assignment.event.budget),
          currency: assignment.event.currency,
          vibe,
          sustainableMode,
        });
        if (active) setResult(rec);
        return;
      }

      const rec = await getGiftRecommendations({
        recipientName: customName.trim() || 'Your Friend',
        interests: customInterests.split(',').map((s) => s.trim()).filter(Boolean),
        wishlist: [],
        dislikes: customDislikes.split(',').map((s) => s.trim()).filter(Boolean),
        budget: Number(customBudget) || 1000,
        currency: 'INR',
        vibe,
        sustainableMode,
      });
      if (active) setResult(rec);
    }
    computeSuggestions();
    return () => {
      active = false;
    };
  }, [assignment, customMode, customName, customInterests, customDislikes, customBudget, vibe, sustainableMode]);

  const toggleShortlist = (id) => {
    setShortlisted((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const shortlistCount = Object.values(shortlisted).filter(Boolean).length;
  const maxSlider = !customMode && assignment?.event?.budget ? assignment.event.budget : 5000;
  const activeCurrency = !customMode && assignment?.event?.currency ? assignment.event.currency : 'INR';

  return (
    <div>
      <div className="page-head">
        <div>
          <span className="badge badge-gold mb-1">
            <Sparkles size={13} aria-hidden="true" />
            <span>Personalised Gift Finder</span>
          </span>
          <h1>AI Gift Intelligence</h1>
          <p>
            Tailored gift ideas matched to interests, wishlist items, dislikes, and budget—with optional Sustainable Mode.
          </p>
        </div>

        <div className="flex-wrap">
          {user && events.some((e) => e.status === 'Draw Complete') && (
            <button
              type="button"
              className={`btn btn-sm ${!customMode ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => {
                if (customMode) {
                  const drawnEvt = events.find((e) => e.status === 'Draw Complete');
                  if (drawnEvt && drawnEvt.id !== selectedEventId) {
                    setSelectedEventId(drawnEvt.id);
                  }
                }
                setCustomMode((prev) => !prev);
              }}
            >
              {customMode ? 'Use My Assigned Match' : 'Custom Gift Search'}
            </button>
          )}

          {events.length > 0 && !customMode && (
            <div className="field" style={{ minWidth: '220px' }}>
              <label htmlFor="rec-event-select" className="visually-hidden">Event</label>
              <select
                id="rec-event-select"
                className="select"
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
              >
                {events.map((evt) => (
                  <option key={evt.id} value={evt.id}>
                    {evt.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      <div className="form-stack">
        <section className="card card-highlight" aria-labelledby="assistant-controls-heading">
          <div className="flex-between mb-2">
            <div>
              <h2 id="assistant-controls-heading" style={{ fontSize: '1.35rem', marginBottom: '0.2rem' }}>
                {!customMode && assignment?.recipient
                  ? `Gift Ideas for ${assignment.recipient.name}`
                  : 'Custom Gift Finder'}
              </h2>
              <p style={{ fontSize: '0.9rem', marginBottom: 0 }}>
                {!customMode && assignment?.recipient ? (
                  <>
                    Budget limit: <strong>{formatCurrency(assignment.event.budget, activeCurrency)}</strong>
                    {assignment.recipientWishlist?.favouriteColour && (
                      <> • Colour: {assignment.recipientWishlist.favouriteColour}</>
                    )}
                    {(assignment.recipientWishlist?.dislikes || []).length > 0 && (
                      <> • Excluded: {assignment.recipientWishlist.dislikes.join(', ')}</>
                    )}
                  </>
                ) : (
                  'Enter any hobbies, dislikes, and budget to test personalised recommendations right away.'
                )}
              </p>
            </div>

            <div className="flex-wrap" style={{ gap: '0.5rem' }}>
              {shortlistCount > 0 && (
                <span className="badge badge-gold">{shortlistCount} Shortlisted</span>
              )}
              <span className="badge badge-emerald">
                <ShieldCheck size={14} aria-hidden="true" />
                <span>Dislike &amp; Budget Guard</span>
              </span>
            </div>
          </div>

          {customMode ? (
            <div className="grid-3 mb-2">
              <div className="field">
                <label htmlFor="custom-name" className="field-label">Recipient Name</label>
                <input
                  id="custom-name"
                  type="text"
                  className="input"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="custom-interests" className="field-label">Interests (comma-separated)</label>
                <input
                  id="custom-interests"
                  type="text"
                  className="input"
                  placeholder="Gaming, Coffee, Books"
                  value={customInterests}
                  onChange={(e) => setCustomInterests(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="custom-dislikes" className="field-label">Exclude / Dislikes</label>
                <input
                  id="custom-dislikes"
                  type="text"
                  className="input"
                  placeholder="Perfumes, Chocolate"
                  value={customDislikes}
                  onChange={(e) => setCustomDislikes(e.target.value)}
                />
              </div>
            </div>
          ) : (
            (assignment?.recipientWishlist?.interests || []).length > 0 && (
              <div className="chip-row mb-2">
                {assignment.recipientWishlist.interests.map((tag) => (
                  <span key={tag} className="chip">{tag}</span>
                ))}
                {(assignment.recipientWishlist.desiredGifts || []).map((wish) => (
                  <span key={wish} className="chip" style={{ borderColor: 'rgba(251, 191, 36, 0.35)' }}>
                    Wish: {wish}
                  </span>
                ))}
              </div>
            )
          )}

          <div className="grid-2 mb-2" style={{ alignItems: 'end' }}>
            <div className="field">
              <label htmlFor="budget-slider" className="field-label">
                <SlidersHorizontal size={15} aria-hidden="true" />
                <span>
                  Maximum Budget: {formatCurrency(customBudget, activeCurrency)}
                </span>
              </label>
              <input
                id="budget-slider"
                type="range"
                min={200}
                max={maxSlider}
                step="50"
                value={Math.min(customBudget, maxSlider)}
                onChange={(e) => setCustomBudget(Number(e.target.value))}
                style={{ accentColor: 'var(--gold-400)', minHeight: '36px' }}
              />
            </div>

            <div
              className="eco-toggle-card"
              data-active={sustainableMode ? 'true' : 'false'}
            >
              <div>
                <strong style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-snow)' }}>
                  <Leaf size={16} color="#0d9488" aria-hidden="true" />
                  <span>Sustainable Gift Mode</span>
                </strong>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Handmade, reusable, locally sourced &amp; low-waste ideas only
                </span>
              </div>
              <button
                type="button"
                className={`btn btn-sm ${sustainableMode ? 'btn-gold' : 'btn-secondary'}`}
                aria-pressed={sustainableMode}
                onClick={() => setSustainableMode((prev) => !prev)}
              >
                {sustainableMode ? 'Eco On' : 'Enable Eco'}
              </button>
            </div>
          </div>

          <div className="chip-row">
            {VIBES.map((item) => (
              <button
                key={item.id}
                type="button"
                className="chip chip-btn"
                aria-pressed={vibe === item.id}
                onClick={() => setVibe(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </section>

        {result && result.recommendations.length > 0 ? (
          <div className="grid-3">
            {result.recommendations.map((rec) => (
              <GiftCard
                key={rec.id}
                gift={rec.gift}
                estimatedBudget={rec.estimated_budget}
                currency={rec.currency}
                category={rec.category}
                reason={rec.reason}
                ecoBadge={rec.ecoBadge}
                matchedSignals={rec.matchedSignals}
                saved={Boolean(shortlisted[rec.id])}
                onToggleSave={() => toggleShortlist(rec.id)}
              />
            ))}
          </div>
        ) : (
          <div className="card">
            <p className="mb-0">
              No recommendations matched that narrow combination of filters. Switch to{' '}
              <strong>All Ideas</strong> or toggle <strong>Sustainable Gift Mode</strong> to see more options.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
