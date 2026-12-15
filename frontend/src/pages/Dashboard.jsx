import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Eye,
  HeartHandshake,
  Lock,
  PlusCircle,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import Countdown from '../components/Countdown';
import { demoSignIn } from '../services/auth';
import { formatCurrency, listMyEvents } from '../services/api';

export default function Dashboard({ user }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      if (user) {
        const myEvents = await listMyEvents(user.id);
        if (active) setEvents(myEvents);
      } else {
        if (active) setEvents([]);
      }
      if (active) setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [user]);

  if (!user) {
    return (
      <div className="container-narrow">
        <div className="card card-highlight" style={{ textAlign: 'center', padding: '2.25rem 1.5rem' }}>
          <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Sign In to View Your Dashboard</h1>
          <p className="mb-3">
            Access your Secret Santa groups, wishlist preferences, and private recipient reveal.
          </p>
          <div className="flex-wrap" style={{ justifyContent: 'center' }}>
            <Link to="/login" className="btn btn-primary">
              Go to Login / Sign Up
            </Link>
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => demoSignIn('user-joshna')}
            >
              Quick Demo as Joshna
            </button>
          </div>
        </div>
      </div>
    );
  }

  const nextEvent = events[0];
  const drawnEvents = events.filter((e) => e.status === 'Draw Complete');

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Hello, {user.name}</h1>
          <p>Manage your Secret Santa events, wishlists, and private gift assignments.</p>
        </div>

        <div className="flex-wrap">
          <Link to="/create" className="btn btn-primary">
            <PlusCircle size={17} aria-hidden="true" />
            <span>Create New Event</span>
          </Link>
          <Link to="/join" className="btn btn-gold">
            <UserPlus size={17} aria-hidden="true" />
            <span>Join Event</span>
          </Link>
        </div>
      </div>

      <div className="grid-2 mb-3">
        <Countdown
          targetDate={nextEvent?.exchangeDate || '2026-12-25'}
          label={nextEvent ? `Next Exchange: ${nextEvent.name}` : 'Christmas 2026 Countdown'}
        />

        <section className="card card-highlight" aria-labelledby="assigned-preview-heading">
          <div className="flex-between mb-1">
            <span className="badge badge-gold">
              <Lock size={13} aria-hidden="true" />
              <span>Private Reveal Status</span>
            </span>
            <span className="badge badge-emerald">
              {drawnEvents.length} Ready
            </span>
          </div>

          <h2 id="assigned-preview-heading" style={{ fontSize: '1.35rem', marginBottom: '0.45rem' }}>
            {drawnEvents.length > 0
              ? 'Your Secret Santa Match Awaits!'
              : 'Waiting for the Draw'}
          </h2>

          <p style={{ fontSize: '0.92rem' }}>
            {drawnEvents.length > 0
              ? `Your assignment for "${drawnEvents[0].name}" is safely sealed. Open the Reveal screen when nobody is looking.`
              : 'Once an event reaches its minimum participants and the organiser runs the draw, your private match will appear here.'}
          </p>

          <div className="flex-wrap mt-2">
            <Link to="/reveal" className="btn btn-primary btn-sm">
              <Eye size={15} aria-hidden="true" />
              <span>Open Reveal Vault</span>
            </Link>
            <Link to="/wishlist" className="btn btn-secondary btn-sm">
              <HeartHandshake size={15} aria-hidden="true" />
              <span>Update My Wishlist</span>
            </Link>
          </div>
        </section>
      </div>

      <section aria-labelledby="my-events-heading">
        <div className="flex-between mb-2">
          <h2 id="my-events-heading" style={{ fontSize: '1.5rem', marginBottom: 0 }}>
            My Secret Santa Events ({events.length})
          </h2>
        </div>

        {loading ? (
          <div className="card">Loading your events...</div>
        ) : events.length === 0 ? (
          <div className="card">
            <p className="mb-2">You haven&apos;t joined any Secret Santa groups yet.</p>
            <div className="flex-wrap">
              <Link to="/create" className="btn btn-primary btn-sm">Create Event</Link>
              <Link to="/join" className="btn btn-secondary btn-sm">Join via Code</Link>
            </div>
          </div>
        ) : (
          <div className="grid-2">
            {events.map((evt) => {
              const hasWishlist = Boolean(evt.wishlists?.[user.id]);
              const isDrawn = evt.status === 'Draw Complete';
              return (
                <article key={evt.id} className="card">
                  <div className="card-header">
                    <div>
                      <h3 style={{ fontSize: '1.25rem', marginBottom: '0.25rem' }}>{evt.name}</h3>
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        Organised by {evt.organizerName}
                      </span>
                    </div>
                    <span className={`badge ${isDrawn ? 'badge-emerald' : 'badge-gold'}`}>
                      {evt.status}
                    </span>
                  </div>

                  <p style={{ fontSize: '0.9rem' }}>{evt.description}</p>

                  <div className="chip-row mb-2">
                    <span className="chip">
                      <Calendar size={14} aria-hidden="true" />
                      <span>{evt.exchangeDate}</span>
                    </span>
                    <span className="chip">
                      Budget: {formatCurrency(evt.budget, evt.currency)}
                    </span>
                    <span className="chip">
                      <Users size={14} aria-hidden="true" />
                      <span>{evt.members.length} participants</span>
                    </span>
                    <span className="mono-code">{evt.joinCode}</span>
                  </div>

                  <div
                    className="flex-wrap"
                    style={{ paddingTop: '0.75rem', borderTop: '1px solid var(--border-subtle)' }}
                  >
                    <Link to={`/wishlist?eventId=${encodeURIComponent(evt.id)}`} className="btn btn-secondary btn-sm">
                      <HeartHandshake size={14} aria-hidden="true" />
                      <span>{hasWishlist ? 'Edit Wishlist' : 'Add Wishlist'}</span>
                    </Link>

                    {isDrawn && (
                      <>
                        <Link to={`/reveal?eventId=${encodeURIComponent(evt.id)}`} className="btn btn-primary btn-sm">
                          <Eye size={14} aria-hidden="true" />
                          <span>Reveal Match</span>
                        </Link>
                        <Link to={`/recommendations?eventId=${encodeURIComponent(evt.id)}`} className="btn btn-ghost btn-sm">
                          <Sparkles size={14} aria-hidden="true" />
                          <span>AI Ideas</span>
                        </Link>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
