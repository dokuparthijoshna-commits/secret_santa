import { Link } from 'react-router-dom';
import { Check, EyeOff, Gift, Lock, MessageSquareMore, Sparkles } from 'lucide-react';
import { formatCurrency } from '../services/api';

const GIFT_STATUSES = [
  { value: 'Searching', label: 'Finding Gift' },
  { value: 'Ordered', label: 'Purchased' },
  { value: 'Wrapped', label: 'Wrapped' },
  { value: 'Ready for Exchange', label: 'Ready' },
];

export default function AssignmentCard({
  event,
  recipient,
  revealed,
  onToggleReveal,
  giftStatus,
  onChangeStatus,
  onFocusChat,
}) {
  const currentStatusIndex = Math.max(0, GIFT_STATUSES.findIndex((status) => status.value === giftStatus));
  const nextStatus = GIFT_STATUSES[currentStatusIndex + 1];

  return (
    <section
      className={`reveal-vault reveal-assignment ${revealed ? 'is-revealed' : ''}`}
      aria-labelledby="assignment-heading"
    >
      <div className="reveal-vault-topline">
        <span className="reveal-private-label">
          <Lock size={14} aria-hidden="true" />
          Private assignment · only visible to you
        </span>
        <span className="reveal-budget-label">
          Budget: {formatCurrency(event.budget, event.currency)}
        </span>
      </div>

      <h1 id="assignment-heading" className="reveal-assignment-title">
        Your Secret Santa Assignment
      </h1>
      <p className="reveal-assignment-subtitle">
        {revealed
          ? 'Your recipient assignment is 100% private.'
          : 'Your surprise is waiting. Break the seal when you are ready.'}
      </p>

      <div className={`reveal-envelope ${revealed ? 'is-open' : ''}`}>
        <div className="reveal-envelope-letter">
          {revealed ? (
            <>
              <span className="reveal-letter-eyebrow">You are the Secret Santa for</span>
              <span className="reveal-recipient-avatar" aria-hidden="true">
                {recipient.name.charAt(0).toUpperCase()}
              </span>
              <strong className="reveal-letter-name reveal-recipient-name">{recipient.name}</strong>
              <span className="reveal-letter-caption">Assigned recipient · {event.name}</span>
            </>
          ) : (
            <>
              <span className="reveal-letter-eyebrow">A little holiday surprise</span>
              <Gift className="reveal-letter-gift" size={38} aria-hidden="true" />
              <strong className="reveal-letter-name">Your recipient is inside</strong>
              <span className="reveal-letter-caption">The rest of the draw stays secret.</span>
            </>
          )}
        </div>
        <div className="reveal-envelope-fold" aria-hidden="true" />
        <button
          type="button"
          className="wax-seal-btn"
          onClick={onToggleReveal}
          aria-label={revealed
            ? 'Hide recipient and reseal your Secret Santa assignment'
            : 'Break wax seal and unwrap your Secret Santa assignment'}
          title={revealed ? 'Re-seal your assignment' : 'Break the wax seal'}
        >
          {revealed ? <EyeOff size={23} aria-hidden="true" /> : <Gift size={27} aria-hidden="true" />}
        </button>
      </div>

      {!revealed ? (
        <p className="reveal-seal-hint">Tap the wax seal to reveal your recipient.</p>
      ) : (
        <>
          <p className="reveal-privacy-note">
            Your match is yours alone. Everyone else&apos;s pairings remain hidden.
          </p>
          <div className="reveal-assignment-actions">
            <Link
              to={`/recommendations?eventId=${encodeURIComponent(event.id)}`}
              className="btn btn-gold"
            >
              <Sparkles size={16} aria-hidden="true" />
              <span>Find gift ideas</span>
            </Link>
            <button type="button" className="btn btn-reveal-secondary" onClick={onFocusChat}>
              <MessageSquareMore size={16} aria-hidden="true" />
              <span>Ask anonymously</span>
            </button>
          </div>
        </>
      )}

      <div className="reveal-status-card" aria-label="Gift progress">
        <div className="reveal-status-heading">
          <div>
            <span className="reveal-status-kicker">Your gift status</span>
            <strong>{GIFT_STATUSES[currentStatusIndex]?.label || 'Finding Gift'}</strong>
          </div>
          {nextStatus && (
            <button
              type="button"
              className="reveal-status-advance"
              onClick={() => onChangeStatus(nextStatus.value)}
            >
              Mark as {nextStatus.label}
              <Check size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        <ol className="reveal-status-steps">
          {GIFT_STATUSES.map((status, index) => {
            const isComplete = index < currentStatusIndex;
            const isCurrent = index === currentStatusIndex;
            return (
              <li
                key={status.value}
                className={isCurrent ? 'is-current' : ''}
                data-complete={isComplete ? 'true' : 'false'}
              >
                <button
                  type="button"
                  onClick={() => onChangeStatus(status.value)}
                  aria-label={`Set gift status to ${status.label}`}
                  aria-current={isCurrent ? 'step' : undefined}
                >
                  {isComplete ? <Check size={13} aria-hidden="true" /> : index + 1}
                </button>
                <span>{status.label}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
