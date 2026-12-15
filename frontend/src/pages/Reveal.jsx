import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Ban,
  ExternalLink,
  Gift,
  Heart,
  MessageSquareMore,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import AssignmentCard from '../components/AssignmentCard';
import { demoSignIn } from '../services/auth';
import {
  getAnonymousThread,
  getMyAssignment,
  listMyEvents,
  sendAnonymousQuestion,
  updateGiftStatus,
} from '../services/api';

export default function Reveal({ user }) {
  const [searchParams] = useSearchParams();
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(searchParams.get('eventId') || '');
  const [assignment, setAssignment] = useState(null);
  const [revealed, setRevealed] = useState(false);

  const askDialogRef = useRef(null);
  const [askOpen, setAskOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [questionText, setQuestionText] = useState('');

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
      setRevealed(false);
      if (data?.recipient) {
        const thread = await getAnonymousThread(selectedEventId, user.id, data.recipient.id);
        if (active) setMessages(thread);
      } else {
        setMessages([]);
      }
    }
    loadAssignment();
    return () => {
      active = false;
    };
  }, [user, selectedEventId]);

  useEffect(() => {
    const dialog = askDialogRef.current;
    if (!dialog) return;
    if (askOpen && !dialog.open) {
      dialog.showModal();
    } else if (!askOpen && dialog.open) {
      dialog.close();
    }
  }, [askOpen]);

  const handleStatusChange = async (newStatus) => {
    if (!user || !selectedEventId) return;
    await updateGiftStatus(selectedEventId, user.id, newStatus);
    setAssignment((prev) => (prev ? { ...prev, giftStatus: newStatus } : prev));
  };

  const handleSendQuestion = async (e) => {
    e.preventDefault();
    if (!questionText.trim() || !assignment?.recipient) return;
    const updated = await sendAnonymousQuestion(
      selectedEventId,
      user.id,
      assignment.recipient.id,
      questionText
    );
    setMessages(updated);
    setQuestionText('');
  };

  if (!user) {
    return (
      <div className="container-narrow">
        <div className="card card-highlight" style={{ textAlign: 'center' }}>
          <h1>Private Assignment Reveal</h1>
          <p className="mb-2">Sign in to privately unwrap your assigned Secret Santa recipient.</p>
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
    <div className="container-narrow">
      <div className="page-head">
        <div>
          <h1>Private Assignment Reveal</h1>
          <p>Only your own Secret Santa match is shown here. All other pairings stay sealed.</p>
        </div>

        {events.length > 0 && (
          <div className="field" style={{ minWidth: '250px' }}>
            <label htmlFor="reveal-event-select" className="field-label">Event</label>
            <select
              id="reveal-event-select"
              className="select"
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
            >
              {events.map((evt) => (
                <option key={evt.id} value={evt.id}>
                  {evt.name} ({evt.status})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {!assignment || !assignment.drawn ? (
        <div className="card card-highlight">
          <h2 style={{ fontSize: '1.35rem' }}>Draw Not Completed Yet</h2>
          <p>
            This event is currently in <strong>{assignment?.event?.status || 'Registration Open'}</strong>.
            The constraint-based matching engine will be connected in Phase 2 &amp; Phase 3!
          </p>
          <p style={{ fontSize: '0.9rem' }}>
            Tip: Switch the Event dropdown above to <strong>Christmas Secret Santa 2026</strong> to preview
            the complete reveal &amp; wishlist experience.
          </p>
        </div>
      ) : (
        <div className="form-stack">
          <AssignmentCard
            event={assignment.event}
            recipient={assignment.recipient}
            revealed={revealed}
            onToggleReveal={() => setRevealed((prev) => !prev)}
            giftStatus={assignment.giftStatus}
            onChangeStatus={handleStatusChange}
            onOpenAskModal={() => setAskOpen(true)}
          />

          {revealed && (
            <section className="card" aria-labelledby="recipient-wishlist-heading">
              <div className="card-header">
                <div>
                  <span className="badge badge-emerald mb-1">
                    <Heart size={13} aria-hidden="true" />
                    <span>Recipient Wishlist</span>
                  </span>
                  <h2 id="recipient-wishlist-heading" style={{ fontSize: '1.4rem', marginBottom: 0 }}>
                    What {assignment.recipient.name} Loves
                  </h2>
                </div>
                <Link
                  to={`/recommendations?eventId=${encodeURIComponent(assignment.event.id)}`}
                  className="btn btn-gold btn-sm"
                >
                  <Sparkles size={15} aria-hidden="true" />
                  <span>AI Gift Ideas</span>
                </Link>
              </div>

              {assignment.recipientWishlist ? (
                <div className="form-stack" style={{ gap: '1rem' }}>
                  <div>
                    <strong style={{ display: 'block', marginBottom: '0.4rem' }}>Interests &amp; Hobbies</strong>
                    <div className="chip-row">
                      {(assignment.recipientWishlist.interests || []).map((tag) => (
                        <span key={tag} className="chip">{tag}</span>
                      ))}
                    </div>
                  </div>

                  <div className="grid-2">
                    <div>
                      <strong style={{ display: 'block', marginBottom: '0.25rem' }}>Favourite Colour</strong>
                      <p style={{ margin: 0 }}>{assignment.recipientWishlist.favouriteColour || 'No preference'}</p>
                    </div>
                    <div>
                      <strong style={{ display: 'block', marginBottom: '0.25rem' }}>Favourite Snacks / Treats</strong>
                      <p style={{ margin: 0 }}>{assignment.recipientWishlist.favouriteFood || 'No preference'}</p>
                    </div>
                  </div>

                  <div>
                    <strong style={{ display: 'block', marginBottom: '0.35rem' }}>Desired Gifts</strong>
                    <ul style={{ margin: 0, paddingLeft: '1.25rem', color: 'var(--text-mist)' }}>
                      {(assignment.recipientWishlist.desiredGifts || []).map((item) => (
                        <li key={item}>
                          <Gift size={14} style={{ verticalAlign: 'middle', marginRight: '0.4rem', color: 'var(--gold-300)' }} aria-hidden="true" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {(assignment.recipientWishlist.dislikes || []).length > 0 && (
                    <div className="status-banner error">
                      <Ban size={18} aria-hidden="true" />
                      <div>
                        <strong>Avoid / Dislikes:</strong>{' '}
                        {assignment.recipientWishlist.dislikes.join(', ')}
                      </div>
                    </div>
                  )}

                  {assignment.recipientWishlist.wishlistUrl && (
                    <div>
                      <a
                        href={assignment.recipientWishlist.wishlistUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-secondary btn-sm"
                      >
                        <ExternalLink size={15} aria-hidden="true" />
                        <span>Open External Wishlist Link</span>
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <p style={{ marginBottom: 0 }}>
                  {assignment.recipient.name} hasn&apos;t filled out their wishlist yet. Use &ldquo;Ask Anonymously&rdquo;
                  to send them a quick question!
                </p>
              )}
            </section>
          )}
        </div>
      )}

      <dialog
        ref={askDialogRef}
        className="festive-dialog"
        aria-labelledby="ask-modal-title"
        onClose={() => setAskOpen(false)}
      >
        <div className="flex-between mb-2">
          <div className="flex-wrap" style={{ gap: '0.5rem' }}>
            <MessageSquareMore size={20} color="#fbbf24" aria-hidden="true" />
            <h2 id="ask-modal-title" style={{ fontSize: '1.25rem', margin: 0 }}>
              Anonymous Ask Your Santa
            </h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setAskOpen(false)}
            aria-label="Close anonymous chat"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <p style={{ fontSize: '0.88rem' }}>
          Send a masked question to <strong>{assignment?.recipient?.name}</strong> (e.g., shirt size or
          preferred colour) without revealing your name.
        </p>

        <div
          style={{
            maxHeight: '240px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.6rem',
            padding: '0.75rem',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(0, 0, 0, 0.25)',
            marginBottom: '1rem',
          }}
        >
          {messages.length === 0 ? (
            <p style={{ fontSize: '0.85rem', margin: 0 }}>No anonymous messages yet.</p>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                style={{
                  alignSelf: msg.senderRole === 'santa' ? 'flex-end' : 'flex-start',
                  maxWidth: '85%',
                  padding: '0.6rem 0.85rem',
                  borderRadius: '12px',
                  background:
                    msg.senderRole === 'santa'
                      ? 'rgba(214, 52, 71, 0.28)'
                      : 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  fontSize: '0.88rem',
                }}
              >
                <span
                  style={{
                    display: 'block',
                    fontSize: '0.7rem',
                    color: 'var(--gold-300)',
                    marginBottom: '0.15rem',
                  }}
                >
                  {msg.senderRole === 'santa' ? 'You (Anonymous Santa)' : assignment?.recipient?.name}
                </span>
                {msg.text}
              </div>
            ))
          )}
        </div>

        <form className="flex-wrap" onSubmit={handleSendQuestion}>
          <label htmlFor="anon-question-input" className="visually-hidden">
            Anonymous question
          </label>
          <input
            id="anon-question-input"
            type="text"
            className="input"
            style={{ flex: 1 }}
            required
            placeholder="e.g., What T-shirt size do you wear?"
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
          />
          <button type="submit" className="btn btn-gold">
            <Send size={16} aria-hidden="true" />
            <span>Send</span>
          </button>
        </form>
      </dialog>
    </div>
  );
}
