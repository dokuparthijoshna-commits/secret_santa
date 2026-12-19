import { Link } from 'react-router-dom';
import { EyeOff, Gift, Lock, MessageSquareMore, Sparkles } from 'lucide-react';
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

      <h2 id="assignment-heading" style={{ fontSize: 'clamp(1.45rem, 2.5vw, 1.95rem)', marginBottom: '0.65rem' }}>
        {revealed ? 'Your Secret Santa Match Is Ready!' : 'Your Secret Santa Envelope Is Sealed'}
      </h2>

      {!revealed ? (
        <div style={{ maxWidth: '480px', marginInline: 'auto', display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          <p style={{ marginBottom: 0 }}>
            Make sure nobody is glancing at your screen before breaking the wax seal for{' '}
            <strong>{event.name}</strong>.
          </p>

          <button
            type="button"
            className="wax-seal-btn"
            onClick={onToggleReveal}
            aria-label="Break wax seal and unwrap your Secret Santa assignment"
          >
            <Gift size={36} aria-hidden="true" />
          </button>

          <div>
            <button type="button" className="btn btn-gold" onClick={onToggleReveal}>
              <span>Break Seal &amp; Unwrap</span>
            </button>
          </div>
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
              marginBottom: '0.5rem',
            }}
          >
            {recipient.name}
          </p>

          <p style={{ maxWidth: '46ch', marginInline: 'auto', marginBottom: '1.5rem' }}>
            Every other pairing stays completely hidden. Use their wishlist, ask an anonymous question, or explore personalised gift ideas below.
          </p>

          <div className="flex-wrap" style={{ justifyContent: 'center', marginBottom: '1.5rem' }}>
            <Link
              to={`/recommendations?eventId=${encodeURIComponent(event.id)}`}
              className="btn btn-primary"
            >
              <Sparkles size={17} aria-hidden="true" />
              <span>Find Perfect Gifts</span>
            </Link>

            <button type="button" className="btn btn-secondary" onClick={onOpenAskModal}>
              <MessageSquareMore size={17} aria-hidden="true" />
              <span>Ask Anonymously</span>
            </button>

            <button type="button" className="btn btn-ghost" onClick={onToggleReveal}>
              <EyeOff size={17} aria-hidden="true" />
              <span>Re-Seal Card</span>
            </button>
          </div>

          <div className="gift-tracker-box">
            <label
              htmlFor="gift-status-select"
              className="field-label"
              style={{ justifyContent: 'center', marginBottom: '0.5rem' }}
            >
              <Gift size={15} aria-hidden="true" />
              <span>Gift Progress Tracker</span>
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
