import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Ban,
  ExternalLink,
  Gift,
  Heart,
  Leaf,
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

const QUICK_PROMPTS = [
  'Do you prefer handmade gifts or something useful?',
  'What is your preferred T-shirt or hoodie size?',
  'Any colours, scents, or materials you want to avoid?',
];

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
            <Link to="/login" className="btn btn-primary">Sign In / Create Account</Link>
            <button type="button" className="btn btn-gold" onClick={() => demoSignIn('user-joshna')}>
              Try Instant Guest Access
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
            <label htmlFor="reveal-event-select" className="field-label">Select Group</label>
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
          {assignment?.event?.status === 'Draw Complete' ? (
            <>
              <h2 style={{ fontSize: '1.35rem' }}>Host-Only Event</h2>
              <p>
                You organised <strong>{assignment.event.name}</strong> without participating in the draw,
                so you do not have an assigned recipient—and all guest pairings remain privately sealed.
              </p>
            </>
          ) : (
            <>
              <h2 style={{ fontSize: '1.35rem' }}>Names Haven&apos;t Been Drawn Yet</h2>
              <p>
                This group is currently collecting participants and wishlists. Once your organiser runs the draw
                from the <Link to="/dashboard">Dashboard</Link>, your sealed envelope will appear right here.
              </p>
            </>
          )}
          <Link to="/dashboard" className="btn btn-secondary btn-sm">
            Back to Dashboard
          </Link>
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
                  <div className="flex-wrap mb-1" style={{ gap: '0.4rem' }}>
                    <span className="badge badge-emerald">
                      <Heart size={13} aria-hidden="true" />
                      <span>Recipient Wishlist</span>
                    </span>
                    {assignment.recipientWishlist?.preferEco && (
                      <span className="badge badge-gold">
                        <Leaf size={13} aria-hidden="true" />
                        <span>Prefers Sustainable Gifts</span>
                      </span>
                    )}
                  </div>
                  <h2 id="recipient-wishlist-heading" style={{ fontSize: '1.4rem', marginBottom: 0 }}>
                    What {assignment.recipient.name} Loves
                  </h2>
                </div>
                <Link
                  to={`/recommendations?eventId=${encodeURIComponent(assignment.event.id)}${
                    assignment.recipientWishlist?.preferEco || assignment.event.sustainableDefault
                      ? '&eco=true'
                      : ''
                  }`}
                  className="btn btn-gold btn-sm"
                >
                  <Sparkles size={15} aria-hidden="true" />
                  <span>Find Gift Ideas</span>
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

                  {(assignment.recipientWishlist.ecoTags || []).length > 0 && (
                    <div>
                      <strong style={{ display: 'block', marginBottom: '0.35rem' }}>Sustainable Preferences</strong>
                      <div className="chip-row">
                        {assignment.recipientWishlist.ecoTags.map((tag) => (
                          <span key={tag} className="badge badge-emerald">
                            <Leaf size={12} aria-hidden="true" />
                            <span>{tag}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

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
            <MessageSquareMore size={20} color="#e11d48" aria-hidden="true" />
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
          Ask <strong>{assignment?.recipient?.name}</strong> anything without revealing your identity.
          They can view &amp; reply from their Dashboard.
        </p>

        <div className="chip-row mb-2" aria-label="Quick anonymous question suggestions">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="chip chip-btn"
              style={{ fontSize: '0.76rem' }}
              onClick={() => setQuestionText(prompt)}
            >
              {prompt}
            </button>
          ))}
        </div>

        <div className="chat-surface mb-2">
          {messages.length === 0 ? (
            <p style={{ fontSize: '0.85rem', margin: 0 }}>No anonymous messages yet.</p>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`chat-bubble ${
                  msg.senderRole === 'santa' ? 'chat-bubble-santa' : 'chat-bubble-recipient'
                }`}
              >
                <span className="chat-bubble-sender">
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
            placeholder="e.g., Do you prefer handmade gifts or something useful?"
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
