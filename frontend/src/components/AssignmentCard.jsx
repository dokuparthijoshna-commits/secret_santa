import { Link } from 'react-router-dom';
import { Eye, EyeOff, Lock, MessageSquareMore, Sparkles, Gift } from 'lucide-react';
import { formatCurrency } from '../services/api';

const GIFT_STATUSES = ['Searching', 'Ordered', 'Wrapped', 'Ready for Exchange'];

export default function AssignmentCard({
  event,
  recipient,
  revealed,
  onToggleReveal,
  giftStatus,
  onChangeStatus,
  onOpenAskModal,
}) {
  return (
    <section
      className={`reveal-vault ${revealed ? 'is-revealed' : ''}`}
      aria-labelledby="assignment-heading"
    >
      <div className="flex-wrap" style={{ justifyContent: 'center', marginBottom: '1rem' }}>
        <span className="badge badge-gold">
          <Lock size={13} aria-hidden="true" />
          <span>Private Vault • Only Visible to You</span>
        </span>
        <span className="badge badge-emerald">
          Budget Cap: {formatCurrency(event.budget, event.currency)}
        </span>
      </div>

      <h2 id="assignment-heading" style={{ fontSize: 'clamp(1.4rem, 2.5vw, 1.9rem)', marginBottom: '0.5rem' }}>
        {revealed ? 'Your Secret Santa Assignment Is Ready!' : 'Your Secret Santa Envelope Is Sealed'}
      </h2>

      {!revealed ? (
        <div style={{ maxWidth: '480px', marginInline: 'auto' }}>
          <p className="mb-3">
            Make sure nobody is peeking at your screen before unwrapping your assigned recipient for{' '}
            <strong>{event.name}</strong>.
          </p>
          <button type="button" className="btn btn-gold" onClick={onToggleReveal}>
            <Eye size={18} aria-hidden="true" />
            <span>Unwrap My Assignment</span>
          </button>
        </div>
      ) : (
        <div>
          <p
            style={{
              textTransform: 'uppercase',
              letterSpacing: '0.12em',
              fontSize: '0.8rem',
              color: 'var(--gold-300)',
              marginBottom: '0.35rem',
            }}
          >
            You are the Secret Santa for
          </p>

          <p
            className="reveal-recipient-name"
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(2.25rem, 5vw, 3.25rem)',
              fontWeight: 700,
              color: '#ffffff',
              marginBottom: '0.5rem',
            }}
          >
            {recipient.name}
          </p>

          <p style={{ maxWidth: '46ch', marginInline: 'auto', marginBottom: '1.5rem' }}>
            Time to find a thoughtful gift that makes them smile. Other participants&apos; pairings stay hidden.
          </p>

          <div className="flex-wrap" style={{ justifyContent: 'center', marginBottom: '1.5rem' }}>
            <Link
              to={`/recommendations?eventId=${encodeURIComponent(event.id)}`}
              className="btn btn-primary"
            >
              <Sparkles size={17} aria-hidden="true" />
              <span>Get AI Gift Suggestions</span>
            </Link>

            <button type="button" className="btn btn-secondary" onClick={onOpenAskModal}>
              <MessageSquareMore size={17} aria-hidden="true" />
              <span>Ask Anonymously</span>
            </button>

            <button type="button" className="btn btn-ghost" onClick={onToggleReveal}>
              <EyeOff size={17} aria-hidden="true" />
              <span>Hide Card</span>
            </button>
          </div>

          <div
            style={{
              maxWidth: '420px',
              marginInline: 'auto',
              padding: '0.9rem 1rem',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(0, 0, 0, 0.28)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <label
              htmlFor="gift-status-select"
              className="field-label"
              style={{ justifyContent: 'center', marginBottom: '0.5rem' }}
            >
              <Gift size={15} aria-hidden="true" />
              <span>Your Gift Preparation Status</span>
            </label>
            <select
              id="gift-status-select"
              className="select"
              value={giftStatus}
              onChange={(e) => onChangeStatus(e.target.value)}
            >
              {GIFT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </section>
  );
}
