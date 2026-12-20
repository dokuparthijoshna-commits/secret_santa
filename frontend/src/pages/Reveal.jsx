import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ExternalLink,
  Gift,
  Leaf,
  LockKeyhole,
  MessageSquareMore,
  Send,
  Sparkles,
} from 'lucide-react';
import AssignmentCard from '../components/AssignmentCard';
import { demoSignIn } from '../services/auth';
import { isCloudAmplifyConfigured } from '../services/awsBackend.js';
import {
  formatCurrency,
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
  const [identityConfirmed, setIdentityConfirmed] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const [messages, setMessages] = useState([]);
  const [questionText, setQuestionText] = useState('');
  const [actionError, setActionError] = useState('');
  const questionInputRef = useRef(null);
  const messagesRef = useRef(null);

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
      setIdentityConfirmed(false);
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
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [messages, revealed]);

  const handleStatusChange = async (newStatus) => {
    if (!user || !selectedEventId) return;
    setActionError('');
    try {
      await updateGiftStatus(selectedEventId, user.id, newStatus);
      setAssignment((prev) => (prev ? { ...prev, giftStatus: newStatus } : prev));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update gift status.');
    }
  };

  const handleSendQuestion = async (e) => {
    e.preventDefault();
    if (!questionText.trim() || !assignment?.recipient) return;
    setActionError('');
    try {
      const updated = await sendAnonymousQuestion(
        selectedEventId,
        user.id,
        assignment.recipient.id,
        questionText
      );
      setMessages(updated);
      setQuestionText('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to send question.');
    }
  };

  const handleFocusChat = () => {
    questionInputRef.current?.focus();
  };

  if (!user) {
    return (
      <div className="reveal-page reveal-auth-gate">
        <section className="reveal-empty-state">
          <span className="reveal-empty-icon"><LockKeyhole size={22} aria-hidden="true" /></span>
          <h1>Private Assignment Reveal</h1>
          <p>Sign in to privately unwrap your assigned Secret Santa recipient.</p>
          <div className="reveal-empty-actions">
            <Link to="/login" className="btn btn-primary">Sign In / Create Account</Link>
            {!isCloudAmplifyConfigured() && (
              <button type="button" className="btn btn-gold" onClick={() => demoSignIn('user-joshna')}>
                Try Instant Guest Access
              </button>
            )}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="reveal-page">
      {events.length > 0 && (
        <div className="reveal-page-toolbar">
          <div className="reveal-group-context">
            <span className="reveal-page-kicker">Your private holiday exchange</span>
            <strong>{assignment?.event?.name || events.find((event) => event.id === selectedEventId)?.name}</strong>
          </div>
          <div className="field reveal-event-select">
            <label htmlFor="reveal-event-select" className="visually-hidden">Select Secret Santa group</label>
            <select
              id="reveal-event-select"
              className="select"
              value={selectedEventId}
              onChange={(event) => setSelectedEventId(event.target.value)}
            >
              {events.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.name} ({event.status})
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {actionError && (
        <div className="status-banner error mb-2" role="alert">
          <span>{actionError}</span>
        </div>
      )}

      {!assignment || !assignment.drawn ? (
        <section className="reveal-empty-state">
          <span className="reveal-empty-icon"><Gift size={23} aria-hidden="true" /></span>
          {assignment?.event?.status === 'Draw Complete' ? (
            <>
              <h1>Host-only event</h1>
              <p>
                You organised <strong>{assignment.event.name}</strong> without participating in the draw.
                Guest pairings remain privately sealed.
              </p>
            </>
          ) : (
            <>
              <h1>Names haven&apos;t been drawn yet</h1>
              <p>
                Once your organiser runs the draw from the <Link to="/dashboard">Dashboard</Link>,
                your private envelope will appear here.
              </p>
            </>
          )}
          <Link to="/dashboard" className="btn btn-gold">Back to Dashboard</Link>
        </section>
      ) : (
        <div className="reveal-dashboard-grid">
          {!identityConfirmed ? (
            <section className="reveal-empty-state" style={{ gridColumn: '1 / -1' }} aria-labelledby="confirm-id-heading">
              <span className="reveal-empty-icon"><LockKeyhole size={23} aria-hidden="true" /></span>
              <span className="reveal-panel-kicker">Private Identity Check</span>
              <h1 id="confirm-id-heading">Confirm you are {user.name}</h1>
              <p>
                {assignment.event.description || 'Check the exchange details below before unwrapping your private match.'}
              </p>
              <div className="chip-row" style={{ justifyContent: 'center', marginBottom: '1rem' }}>
                <span className="chip">Date: {assignment.event.exchangeDate}</span>
                <span className="chip">
                  Budget: {assignment.event.currency} {Number(assignment.event.budget || 0).toLocaleString()}
                </span>
              </div>
              <button
                type="button"
                className="btn btn-gold"
                onClick={() => setIdentityConfirmed(true)}
              >
                Yes, I&apos;m {user.name} — Open My Envelope
              </button>
            </section>
          ) : (
            <AssignmentCard
              event={assignment.event}
              recipient={assignment.recipient}
              revealed={revealed}
              onToggleReveal={() => setRevealed((previous) => !previous)}
              giftStatus={assignment.giftStatus}
              onChangeStatus={handleStatusChange}
              onFocusChat={handleFocusChat}
            />
          )}

          {identityConfirmed && revealed ? (
            <div className="reveal-side-column">
              <section className="reveal-detail-card" aria-labelledby="recipient-wishlist-heading">
                <div className="reveal-detail-heading">
                  <div>
                    <span className="reveal-panel-kicker">A thoughtful starting point</span>
                    <h2 id="recipient-wishlist-heading">{assignment.recipient.name}&apos;s Wishlist <span aria-hidden="true">🎁</span></h2>
                  </div>
                  <span className="reveal-budget-label">
                    Budget: {formatCurrency(assignment.event.budget, assignment.event.currency)}
                  </span>
                </div>

                {assignment.recipientWishlist ? (
                  <>
                    <div className="reveal-wishlist-grid">
                      <div className="reveal-wishlist-field">
                        <strong>Interests</strong>
                        <p>{(assignment.recipientWishlist.interests || []).join(', ') || 'No interests shared yet'}</p>
                      </div>
                      <div className="reveal-wishlist-field">
                        <strong>Favourite colour</strong>
                        <p>{assignment.recipientWishlist.favouriteColour || 'No preference shared'}</p>
                      </div>
                      <div className="reveal-wishlist-field">
                        <strong>Desired gifts</strong>
                        {(assignment.recipientWishlist.desiredGifts || []).length > 0 ? (
                          <ul className="reveal-desired-gift-list">
                            {assignment.recipientWishlist.desiredGifts.map((item) => {
                              const storeUrl =
                                String(assignment.event.currency || 'INR').toUpperCase() === 'INR'
                                  ? `https://www.amazon.in/s?k=${encodeURIComponent(item)}`
                                  : `https://www.amazon.com/s?k=${encodeURIComponent(item)}`;
                              return (
                                <li key={item}>
                                  <span>{item}</span>
                                  <a href={storeUrl} target="_blank" rel="noopener noreferrer">
                                    Shop online <ExternalLink size={11} aria-hidden="true" />
                                  </a>
                                </li>
                              );
                            })}
                          </ul>
                        ) : (
                          <p>No specific gifts listed</p>
                        )}
                      </div>
                      <div className="reveal-wishlist-field">
                        <strong>Dislikes / avoid</strong>
                        <p>{(assignment.recipientWishlist.dislikes || []).join(', ') || 'Nothing listed'}</p>
                      </div>
                    </div>

                    {(assignment.recipientWishlist.favouriteFood || assignment.recipientWishlist.preferEco || assignment.recipientWishlist.ecoTags?.length > 0) && (
                      <div className="reveal-wishlist-extras">
                        {assignment.recipientWishlist.favouriteFood && (
                          <span><strong>Favourite treats:</strong> {assignment.recipientWishlist.favouriteFood}</span>
                        )}
                        {(assignment.recipientWishlist.preferEco || assignment.recipientWishlist.ecoTags?.length > 0) && (
                          <span className="reveal-eco-preference">
                            <Leaf size={14} aria-hidden="true" />
                            {assignment.recipientWishlist.ecoTags?.length > 0
                              ? assignment.recipientWishlist.ecoTags.join(' · ')
                              : 'Sustainable gifts preferred'}
                          </span>
                        )}
                      </div>
                    )}

                    {assignment.recipientWishlist.wishlistUrl && (
                      <a
                        href={assignment.recipientWishlist.wishlistUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="reveal-wishlist-url"
                      >
                        <ExternalLink size={14} aria-hidden="true" />
                        View wishlist link
                      </a>
                    )}
                  </>
                ) : (
                  <p className="reveal-wishlist-empty">
                    {assignment.recipient.name} hasn&apos;t filled out a wishlist yet. Ask anonymously below for a few hints.
                  </p>
                )}

                <div className="reveal-giftfinder-callout">
                  <Sparkles size={19} aria-hidden="true" />
                  <div>
                    <strong>Personalised gift ideas</strong>
                    <span>Explore options that fit their interests and your budget.</span>
                  </div>
                  <Link
                    to={`/recommendations?eventId=${encodeURIComponent(assignment.event.id)}${
                      assignment.recipientWishlist?.preferEco || assignment.event.sustainableDefault
                        ? '&eco=true'
                        : ''
                    }`}
                    className="btn btn-gold btn-sm"
                  >
                    Find gift ideas
                  </Link>
                </div>
              </section>

              <section className="reveal-chat-card" aria-labelledby="anonymous-chat-heading">
                <div className="reveal-detail-heading reveal-chat-heading">
                  <div>
                    <span className="reveal-panel-kicker">A little mystery, a little help</span>
                    <h2 id="anonymous-chat-heading">Anonymous Ask Your Santa <MessageSquareMore size={19} aria-hidden="true" /></h2>
                    <p>Chat with your recipient without revealing who you are.</p>
                  </div>
                </div>

                <div className="reveal-chat-messages" ref={messagesRef} role="log" aria-live="polite" aria-label="Anonymous conversation">
                  {messages.length === 0 ? (
                    <p className="reveal-chat-empty">No messages yet. Send a quick question to learn what they would love.</p>
                  ) : (
                    messages.map((message) => (
                      <div
                        key={message.id}
                        className={`chat-bubble ${
                          message.senderRole === 'santa' ? 'chat-bubble-santa' : 'chat-bubble-recipient'
                        }`}
                      >
                        <span className="chat-bubble-sender">
                          {message.senderRole === 'santa' ? 'Santa (You)' : assignment.recipient.name}
                        </span>
                        {message.text}
                      </div>
                    ))
                  )}
                </div>

                <div className="reveal-quick-prompts" aria-label="Suggested anonymous questions">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => {
                        setQuestionText(prompt);
                        questionInputRef.current?.focus();
                      }}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>

                <form className="reveal-chat-compose" onSubmit={handleSendQuestion}>
                  <label htmlFor="anon-question-input" className="visually-hidden">Anonymous message</label>
                  <input
                    ref={questionInputRef}
                    id="anon-question-input"
                    type="text"
                    required
                    placeholder="Type an anonymous message..."
                    value={questionText}
                    onChange={(event) => setQuestionText(event.target.value)}
                  />
                  <button type="submit" aria-label="Send anonymous message">
                    <Send size={17} aria-hidden="true" />
                  </button>
                </form>
              </section>
            </div>
          ) : (
            <aside className="reveal-locked-panel">
              <span className="reveal-locked-icon"><LockKeyhole size={22} aria-hidden="true" /></span>
              <span className="reveal-panel-kicker">Your surprise stays yours</span>
              <h2>The wishlist is sealed</h2>
              <p>Break your wax seal to privately reveal your match, their wishlist, and your anonymous chat.</p>
              <div className="reveal-locked-preview">
                <span><Gift size={15} aria-hidden="true" /> Recipient wishlist</span>
                <span><MessageSquareMore size={15} aria-hidden="true" /> Anonymous conversation</span>
              </div>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
