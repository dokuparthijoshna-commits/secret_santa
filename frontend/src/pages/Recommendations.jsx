import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ShieldCheck, SlidersHorizontal, Sparkles } from 'lucide-react';
import GiftCard from '../components/GiftCard';
import { demoSignIn } from '../services/auth';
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
  const [vibe, setVibe] = useState('all');
  const [customBudget, setCustomBudget] = useState(1000);
  const [result, setResult] = useState(null);
  const [shortlisted, setShortlisted] = useState({});

  useEffect(() => {
    let active = true;
    async function loadEvents() {
      if (!user) return;
      const myEvents = await listMyEvents(user.id);
      if (!active) return;
      setEvents(myEvents);
      if (myEvents.length > 0) {
        const req = searchParams.get('eventId');
        const initial = req && myEvents.some((e) => e.id === req) ? req : myEvents[0].id;
        setSelectedEventId(initial);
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
      if (data?.event?.budget) {
        setCustomBudget(Number(data.event.budget));
      }
    }
    loadAssignment();
    return () => {
      active = false;
    };
  }, [user, selectedEventId]);

  useEffect(() => {
    let active = true;
    async function computeSuggestions() {
      if (!assignment?.drawn || !assignment.recipient) {
        setResult(null);
        return;
      }
      const wl = assignment.recipientWishlist || {};
      const rec = await getGiftRecommendations({
        recipientName: assignment.recipient.name,
        interests: wl.interests || [],
        wishlist: wl.desiredGifts || [],
        dislikes: wl.dislikes || [],
        budget: Math.min(Number(customBudget) || assignment.event.budget, assignment.event.budget),
        currency: assignment.event.currency,
        vibe,
      });
      if (active) setResult(rec);
    }
    computeSuggestions();
    return () => {
      active = false;
    };
  }, [assignment, customBudget, vibe]);

  const toggleShortlist = (id) => {
    setShortlisted((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (!user) {
    return (
      <div className="container-narrow">
        <div className="card card-highlight" style={{ textAlign: 'center' }}>
          <h1>AI Gift Recommendation Assistant</h1>
          <p className="mb-2">Sign in to generate personalised, budget-safe gift ideas for your recipient.</p>
          <div className="flex-wrap" style={{ justifyContent: 'center' }}>
            <Link to="/login" className="btn btn-primary">Login / Sign Up</Link>
            <button type="button" className="btn btn-gold" onClick={() => demoSignIn('user-joshna')}>
              Demo as Joshna
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <span className="badge badge-gold mb-1">
            <Sparkles size={13} aria-hidden="true" />
            <span>Smart Budget Assistant • Bedrock-Ready in Phase 5</span>
          </span>
          <h1>AI Gift Recommendations</h1>
          <p>
            Tailored gift ideas matched to your recipient&apos;s hobbies, wishlist, dislikes, and event budget.
          </p>
        </div>

        {events.length > 0 && (
          <div className="field" style={{ minWidth: '250px' }}>
            <label htmlFor="rec-event-select" className="field-label">Event</label>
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

      {!assignment?.drawn ? (
        <div className="card card-highlight">
          <h2 style={{ fontSize: '1.35rem' }}>Waiting for Secret Santa Draw</h2>
          <p className="mb-0">
            Select an event whose draw is complete (such as <strong>Christmas Secret Santa 2026</strong>) to
            explore tailored gift recommendations for your assigned recipient.
          </p>
        </div>
      ) : (
        <div className="form-stack">
          <section className="card card-highlight" aria-labelledby="assistant-controls-heading">
            <div className="flex-between mb-2">
              <div>
                <h2 id="assistant-controls-heading" style={{ fontSize: '1.35rem', marginBottom: '0.2rem' }}>
                  Shopping for {assignment.recipient.name}
                </h2>
                <p style={{ fontSize: '0.9rem', marginBottom: 0 }}>
                  Group limit: <strong>{formatCurrency(assignment.event.budget, assignment.event.currency)}</strong>
                  {(assignment.recipientWishlist?.dislikes || []).length > 0 && (
                    <> • Excluded: {assignment.recipientWishlist.dislikes.join(', ')}</>
                  )}
                </p>
              </div>
              <span className="badge badge-emerald">
                <ShieldCheck size={14} aria-hidden="true" />
                <span>Budget &amp; Dislike Guard Active</span>
              </span>
            </div>

            <div className="grid-2" style={{ alignItems: 'end' }}>
              <div className="field">
                <label htmlFor="budget-slider" className="field-label">
                  <SlidersHorizontal size={15} aria-hidden="true" />
                  <span>
                    Target Spend Cap: {formatCurrency(customBudget, assignment.event.currency)}
                  </span>
                </label>
                <input
                  id="budget-slider"
                  type="range"
                  min={Math.min(200, assignment.event.budget)}
                  max={assignment.event.budget}
                  step="50"
                  value={customBudget}
                  onChange={(e) => setCustomBudget(Number(e.target.value))}
                  style={{ accentColor: 'var(--gold-400)', minHeight: '36px' }}
                />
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
                  saved={Boolean(shortlisted[rec.id])}
                  onToggleSave={() => toggleShortlist(rec.id)}
                />
              ))}
            </div>
          ) : (
            <div className="card">
              <p className="mb-0">
                No recommendations matched that narrow vibe filter. Switch back to <strong>All Ideas</strong> to view all options!
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
