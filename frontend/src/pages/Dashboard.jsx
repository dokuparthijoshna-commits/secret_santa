import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Check,
  Copy,
  Eye,
  HeartHandshake,
  Leaf,
  Lock,
  MessageSquareMore,
  PlusCircle,
  Send,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import Countdown from '../components/Countdown';
import { demoSignIn } from '../services/auth';
import { isAwsBackendConfigured, isCloudAmplifyConfigured } from '../services/awsBackend.js';
import {
  addDemoParticipant,
  formatCurrency,
  getIncomingSantaInbox,
  listMyEvents,
  removeParticipant,
  replyToAnonymousSanta,
  runBlindPreviewDraw,
} from '../services/api';

export default function Dashboard({ user }) {
  const [searchParams] = useSearchParams();
  const createEventPath = searchParams.get('includeSelf') === 'false'
    ? '/create?includeSelf=false'
    : '/create';
  const [events, setEvents] = useState([]);
  const [inbox, setInbox] = useState([]);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [copiedCode, setCopiedCode] = useState('');
  const [drawNotice, setDrawNotice] = useState('');
  const [drawError, setDrawError] = useState('');
  const [confirmRemove, setConfirmRemove] = useState(null); // { eventId, memberId, memberName, isDrawn }
  const [loading, setLoading] = useState(true);

  const loadDashboard = async (activeUser) => {
    if (!activeUser) {
      setEvents([]);
      setInbox([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const [myEvents, santaInbox] = await Promise.all([
      listMyEvents(activeUser.id),
      getIncomingSantaInbox(activeUser.id),
    ]);
    setEvents(myEvents);
    setInbox(santaInbox);
    setLoading(false);
  };

  useEffect(() => {
    loadDashboard(user);
  }, [user]);

  const handleCopyInvite = async (joinCode) => {
    const inviteUrl = `${window.location.origin}/join?code=${encodeURIComponent(joinCode)}`;
    try {
      await navigator.clipboard.writeText(inviteUrl);
    } catch {
      // Clipboard fallback ignored cleanly in restricted contexts
    }
    setCopiedCode(joinCode);
    setTimeout(() => setCopiedCode(''), 2000);
  };

  const handleAddSampleGuest = async (eventId) => {
    setDrawError('');
    setDrawNotice('');
    try {
      await addDemoParticipant(eventId, {
        id: 'user-priya',
        name: 'Priya',
        email: 'priya@example.com',
      });
      setDrawNotice('Priya joined the group! You now have enough participants to draw names privately.');
      await loadDashboard(user);
    } catch (err) {
      setDrawError(err.message);
    }
  };

  const handleRunBlindDraw = async (eventId, eventName) => {
    setDrawError('');
    setDrawNotice('');
    try {
      const audit = await runBlindPreviewDraw(eventId, user.id);
      setDrawNotice(
        `Names drawn for "${eventName}" (${audit.participantCount} participants, ${audit.exclusionsEnforced} exclusion rule(s) applied). Every match is sealed—even you as organiser cannot view the full list.`
      );
      await loadDashboard(user);
    } catch (err) {
      setDrawError(err.message);
    }
  };

  const handleConfirmRemoveParticipant = async () => {
    if (!confirmRemove) return;
    setDrawError('');
    setDrawNotice('');
    try {
      await removeParticipant(confirmRemove.eventId, confirmRemove.memberId, confirmRemove.isDrawn);
      setDrawNotice(
        confirmRemove.isDrawn
          ? `${confirmRemove.memberName} was removed and the draw was reopened safely. You can draw new secret matches once enough participants are present.`
          : `${confirmRemove.memberName} was removed from the group and any restrictions mentioning them were cleaned up.`
      );
      setConfirmRemove(null);
      await loadDashboard(user);
    } catch (err) {
      setDrawError(err instanceof Error ? err.message : 'Unable to remove participant.');
      setConfirmRemove(null);
    }
  };

  const handleReplySubmit = async (e, item) => {
    e.preventDefault();
    const draft = (replyDrafts[item.threadKey] || '').trim();
    if (!draft || !user) return;
    setDrawError('');
    try {
      await replyToAnonymousSanta(item.eventId, item.threadKey, user.id, draft);
      setReplyDrafts((prev) => ({ ...prev, [item.threadKey]: '' }));
      await loadDashboard(user);
    } catch (err) {
      setDrawError(err instanceof Error ? err.message : 'Unable to send reply.');
    }
  };

  if (!user) {
    return (
      <div className="container-narrow">
        <div className="card card-highlight" style={{ textAlign: 'center', padding: '2.25rem 1.5rem' }}>
          <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Sign In to Your Dashboard</h1>
          <p className="mb-3">
            Manage your gift exchange groups, update your wishlist, reply to your Secret Santa, and unwrap your match.
          </p>
          <div className="flex-wrap" style={{ justifyContent: 'center' }}>
            <Link to="/login" className="btn btn-primary">
              Sign In / Create Account
            </Link>
            {!isCloudAmplifyConfigured() && <button
              type="button"
              className="btn btn-gold"
              onClick={() => demoSignIn('user-joshna')}
            >
              Try Instant Guest Access
            </button>}
          </div>
        </div>
      </div>
    );
  }

  const nextEvent = events[0];
  const drawnEvents = events.filter((e) => e.status === 'Draw Complete');
  const hasAnyEvent = events.length > 0;
  const hasAnyWishlist = events.some((e) => Boolean(e.wishlists?.[user.id]));
  const hasDrawn = drawnEvents.length > 0;

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Welcome, {user.name}</h1>
          <p>Track your exchanges, complete your wishlist, and keep every surprise safe.</p>
        </div>

        <div className="flex-wrap">
          <Link to={createEventPath} className="btn btn-primary">
            <PlusCircle size={17} aria-hidden="true" />
            <span>Create Event</span>
          </Link>
          <Link to="/join" className="btn btn-gold">
            <UserPlus size={17} aria-hidden="true" />
            <span>Join with Code</span>
          </Link>
        </div>
      </div>

      {/* Clear 4-Step Progress Stepper for Universal Usability */}
      <nav className="journey-steps" aria-label="Gift exchange checklist">
        <Link to="/join" className="journey-step" data-done={hasAnyEvent ? 'true' : 'false'}>
          <span className="journey-step-num">{hasAnyEvent ? '✓' : '1'}</span>
          <div>
            <strong style={{ display: 'block', fontSize: '0.88rem' }}>Join or Create</strong>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              {hasAnyEvent ? `${events.length} active group(s)` : 'Start a group'}
            </span>
          </div>
        </Link>

        <Link to="/wishlist" className="journey-step" data-done={hasAnyWishlist ? 'true' : 'false'}>
          <span className="journey-step-num">{hasAnyWishlist ? '✓' : '2'}</span>
          <div>
            <strong style={{ display: 'block', fontSize: '0.88rem' }}>Save Wishlist</strong>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              {hasAnyWishlist ? 'Preferences ready' : 'Add hobbies & dislikes'}
            </span>
          </div>
        </Link>

        <Link to="/reveal" className="journey-step" data-done={hasDrawn ? 'true' : 'false'}>
          <span className="journey-step-num">{hasDrawn ? '✓' : '3'}</span>
          <div>
            <strong style={{ display: 'block', fontSize: '0.88rem' }}>Unwrap Match</strong>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              {hasDrawn ? 'Ready to reveal' : 'Awaiting draw'}
            </span>
          </div>
        </Link>

        <Link to="/recommendations" className="journey-step" data-done="false">
          <span className="journey-step-num">4</span>
          <div>
            <strong style={{ display: 'block', fontSize: '0.88rem' }}>Pick a Gift</strong>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              Personalised &amp; eco ideas
            </span>
          </div>
        </Link>
      </nav>

      {drawNotice && (
        <div className="status-banner success mb-2" role="status">
          <ShieldCheck size={18} aria-hidden="true" />
          <span>{drawNotice}</span>
        </div>
      )}

      {drawError && (
        <div className="status-banner error mb-2" role="alert">
          <span>{drawError}</span>
        </div>
      )}

      <div className="grid-2 mb-3">
        <Countdown
          targetDate={nextEvent?.exchangeDate || '2026-12-25'}
          label={nextEvent ? `Next Exchange: ${nextEvent.name}` : 'Christmas 2026 Countdown'}
        />

        <section className="card card-highlight" aria-labelledby="assigned-preview-heading">
          <div className="flex-between mb-1">
            <span className="badge badge-gold">
              <Lock size={13} aria-hidden="true" />
              <span>Private Reveal Vault</span>
            </span>
            <span className="badge badge-emerald">
              {drawnEvents.length} Ready
            </span>
          </div>

          <h2 id="assigned-preview-heading" style={{ fontSize: '1.35rem', marginBottom: '0.45rem' }}>
            {drawnEvents.length > 0
              ? 'Your Secret Santa Match Awaits!'
              : 'Waiting for Names to Be Drawn'}
          </h2>

          <p style={{ fontSize: '0.92rem' }}>
            {drawnEvents.length > 0
              ? `Your match for "${drawnEvents[0].name}" is safely sealed. Open your vault when nobody is peeking.`
              : 'Once enough friends join an open event, the organiser can draw names privately.'}
          </p>

          <div className="flex-wrap mt-2">
            <Link to="/reveal" className="btn btn-primary btn-sm">
              <Eye size={15} aria-hidden="true" />
              <span>Open Reveal Vault</span>
            </Link>
            <Link to="/wishlist" className="btn btn-secondary btn-sm">
              <HeartHandshake size={15} aria-hidden="true" />
              <span>My Wishlist</span>
            </Link>
          </div>
        </section>
      </div>

      {/* Two-way Anonymous Ask Your Santa Inbox */}
      <section className="card mb-3" aria-labelledby="santa-inbox-heading">
        <div className="card-header">
          <div>
            <span className="badge badge-red mb-1">
              <MessageSquareMore size={13} aria-hidden="true" />
              <span>Anonymous Ask Your Santa</span>
            </span>
            <h2 id="santa-inbox-heading" style={{ fontSize: '1.35rem', marginBottom: '0.2rem' }}>
              Questions From Your Secret Santa
            </h2>
            <p style={{ fontSize: '0.88rem', marginBottom: 0 }}>
              If your Secret Santa sends a question, it appears here—their name always stays hidden.
            </p>
          </div>
        </div>

        {inbox.length === 0 ? (
          <p style={{ fontSize: '0.9rem', marginBottom: 0 }}>
            No questions from your Secret Santa right now. Check back after names are drawn!
          </p>
        ) : (
          <div className="form-stack">
            {inbox.map((item) => (
              <div key={item.threadKey} className="chat-surface" style={{ maxHeight: 'none', padding: '1rem' }}>
                <div className="flex-between mb-1">
                  <strong>{item.eventName}</strong>
                  <span className="badge badge-gold">From: Anonymous Santa</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '0.65rem' }}>
                  {item.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`chat-bubble ${
                        msg.senderRole === 'recipient' ? 'chat-bubble-santa' : 'chat-bubble-recipient'
                      }`}
                    >
                      <span className="chat-bubble-sender">
                        {msg.senderRole === 'santa' ? 'Your Secret Santa' : 'You'}
                      </span>
                      {msg.text}
                    </div>
                  ))}
                </div>

                <form className="flex-wrap" onSubmit={(e) => handleReplySubmit(e, item)}>
                  <label htmlFor={`reply-${item.threadKey}`} className="visually-hidden">
                    Reply to your Secret Santa
                  </label>
                  <input
                    id={`reply-${item.threadKey}`}
                    type="text"
                    className="input"
                    style={{ flex: 1 }}
                    placeholder="Reply anonymously to your Santa..."
                    value={replyDrafts[item.threadKey] || ''}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [item.threadKey]: e.target.value }))
                    }
                  />
                  <button type="submit" className="btn btn-gold btn-sm">
                    <Send size={14} aria-hidden="true" />
                    <span>Reply</span>
                  </button>
                </form>
              </div>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="my-events-heading">
        <div className="flex-between mb-2">
          <h2 id="my-events-heading" style={{ fontSize: '1.5rem', marginBottom: 0 }}>
            My Gift Exchange Groups ({events.length})
          </h2>
        </div>

        {loading ? (
          <div className="card">Loading your events...</div>
        ) : events.length === 0 ? (
          <div className="card">
            <p className="mb-2">You haven&apos;t joined any Secret Santa groups yet.</p>
            <div className="flex-wrap">
              <Link to={createEventPath} className="btn btn-primary btn-sm">Create Event</Link>
              <Link to="/join" className="btn btn-secondary btn-sm">Join via Code</Link>
            </div>
          </div>
        ) : (
          <div className="grid-2">
            {events.map((evt) => {
              const isParticipant = evt.members.some((m) => m.id === user.id);
              const hasWishlist = Boolean(evt.wishlists?.[user.id]);
              const isDrawn = evt.status === 'Draw Complete';
              const isOrganiser = evt.organizerId === user.id;
              const exclusionCount = (evt.exclusions || []).length;
              const isCopied = copiedCode === evt.joinCode;
              const joinedCount = evt.members.filter((member) => !member.id.startsWith('guest-')).length;
              const pendingInviteCount = evt.members.length - joinedCount;
              const canDraw = joinedCount >= evt.minParticipants && pendingInviteCount === 0;

              return (
                <article key={evt.id} className="card card-interactive">
                  <div className="card-header">
                    <div>
                      <h3 style={{ fontSize: '1.25rem', marginBottom: '0.25rem' }}>{evt.name}</h3>
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        Hosted by {evt.organizerName}
                      </span>
                    </div>
                    <div className="flex-wrap" style={{ gap: '0.4rem' }}>
                      {isOrganiser && !isParticipant && (
                        <span className="badge badge-red">Host Only</span>
                      )}
                      {evt.sustainableDefault && (
                        <span className="badge badge-emerald">
                          <Leaf size={12} aria-hidden="true" />
                          <span>Eco Mode</span>
                        </span>
                      )}
                      <span className={`badge ${isDrawn ? 'badge-emerald' : 'badge-gold'}`}>
                        {evt.status}
                      </span>
                    </div>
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
                      <span>{joinedCount}/{evt.minParticipants} joined</span>
                    </span>
                    <button
                      type="button"
                      className="mono-code"
                      style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                      onClick={() => handleCopyInvite(evt.joinCode)}
                      title="Copy invite link"
                    >
                      <span>{evt.joinCode}</span>
                      {isCopied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                      <span className="visually-hidden">Copy invite link</span>
                    </button>
                  </div>

                  {/* Participant Roster with Wishlist Readiness (no pairings shown) */}
                  <div className="mb-2">
                    <span style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                      Participants (✓ = wishlist ready):
                    </span>
                    <div className="chip-row">
                      {evt.members.map((member) => {
                        const ready = Boolean(evt.wishlists?.[member.id]);
                        const invitePending = member.id.startsWith('guest-');
                        return (
                          <span key={member.id} className="chip" style={{ fontSize: '0.78rem', padding: '0.24rem 0.45rem 0.24rem 0.3rem' }}>
                            <span className="avatar-dot" style={{ width: '20px', height: '20px', fontSize: '0.68rem' }} aria-hidden="true">
                              {member.name.charAt(0).toUpperCase()}
                            </span>
                            <span>{member.name}</span>
                            {invitePending && <span className="badge badge-gold">Invited</span>}
                            {ready && <Check size={12} color="#0d9488" aria-label="Wishlist ready" />}
                            {isOrganiser && member.id !== user.id && (
                              <button
                                type="button"
                                className="chip-remove"
                                aria-label={`Remove ${member.name} from ${evt.name}`}
                                title={isDrawn ? `Remove ${member.name} and reopen draw` : `Remove ${member.name}`}
                                onClick={() =>
                                  setConfirmRemove({
                                    eventId: evt.id,
                                    memberId: member.id,
                                    memberName: member.name,
                                    isDrawn,
                                  })
                                }
                              >
                                <X size={12} aria-hidden="true" />
                              </button>
                            )}
                          </span>
                        );
                      })}
                    </div>
                    {confirmRemove && confirmRemove.eventId === evt.id && (
                      <div className="status-banner error mt-1" role="alert" style={{ padding: '0.6rem 0.85rem', fontSize: '0.82rem' }}>
                        <div className="flex-between" style={{ width: '100%', flexWrap: 'wrap', gap: '0.5rem' }}>
                          <span>
                            Remove <strong>{confirmRemove.memberName}</strong>?
                            {confirmRemove.isDrawn ? ' This safely resets the current draw so you can re-draw.' : ''}
                          </span>
                          <div className="flex-wrap" style={{ gap: '0.35rem' }}>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={handleConfirmRemoveParticipant}
                            >
                              {confirmRemove.isDrawn ? 'Remove & Reopen Draw' : 'Confirm Remove'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setConfirmRemove(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {isOrganiser && (
                    <div
                      className="status-banner info mb-2"
                      style={{ fontSize: '0.84rem', padding: '0.7rem 0.9rem' }}
                    >
                      <Lock size={16} aria-hidden="true" />
                      <div>
                        <strong>Privacy Shield:</strong> {exclusionCount} exclusion rule(s) active.
                        {isDrawn
                          ? ' Full pairing list stays private—even from you as host.'
                          : pendingInviteCount > 0
                            ? ` ${pendingInviteCount} invitee(s) still need to join before the draw.`
                            : ' Draw names privately once the minimum participants have joined.'}
                      </div>
                    </div>
                  )}

                  <div
                    className="flex-wrap"
                    style={{ paddingTop: '0.75rem', borderTop: '1px solid var(--border-subtle)' }}
                  >
                    {isParticipant && (
                      <Link to={`/wishlist?eventId=${encodeURIComponent(evt.id)}`} className="btn btn-secondary btn-sm">
                        <HeartHandshake size={14} aria-hidden="true" />
                        <span>{hasWishlist ? 'Edit Wishlist' : 'Add Wishlist'}</span>
                      </Link>
                    )}

                    {isOrganiser && !isDrawn && (
                      <>
                        {joinedCount < evt.minParticipants && pendingInviteCount === 0 && !isAwsBackendConfigured() && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleAddSampleGuest(evt.id)}
                          >
                            <UserPlus size={14} aria-hidden="true" />
                            <span>Add Sample Guest (Priya)</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-gold btn-sm"
                          disabled={!canDraw}
                          onClick={() => handleRunBlindDraw(evt.id, evt.name)}
                        >
                          <Lock size={14} aria-hidden="true" />
                          <span>Draw Names Privately</span>
                        </button>
                      </>
                    )}

                    {isDrawn && isParticipant && (
                      <>
                        <Link to={`/reveal?eventId=${encodeURIComponent(evt.id)}`} className="btn btn-primary btn-sm">
                          <Eye size={14} aria-hidden="true" />
                          <span>Reveal Match</span>
                        </Link>
                        <Link
                          to={`/recommendations?eventId=${encodeURIComponent(evt.id)}${
                            evt.sustainableDefault ? '&eco=true' : ''
                          }`}
                          className="btn btn-ghost btn-sm"
                        >
                          <Sparkles size={14} aria-hidden="true" />
                          <span>Gift Ideas</span>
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
