import { Bookmark, Check, Leaf, ShieldCheck, Sparkles } from 'lucide-react';
import { formatCurrency } from '../services/api';

export default function GiftCard({
  gift,
  estimatedBudget,
  currency = 'INR',
  category,
  reason,
  ecoBadge = null,
  matchedSignals = [],
  saved = false,
  onToggleSave,
}) {
  return (
    <article className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      <div className="flex-between" style={{ alignItems: 'flex-start', gap: '0.5rem' }}>
        <span className="badge badge-gold">
          <Sparkles size={13} aria-hidden="true" />
          <span>{category}</span>
        </span>
        <span className="badge badge-emerald">
          <ShieldCheck size={13} aria-hidden="true" />
          <span>Est. {formatCurrency(estimatedBudget, currency)}</span>
        </span>
      </div>

      {ecoBadge && (
        <div>
          <span className="badge badge-emerald">
            <Leaf size={13} aria-hidden="true" />
            <span>{ecoBadge}</span>
          </span>
        </div>
      )}

      <div>
        <h3 style={{ fontSize: '1.18rem', marginBottom: '0.4rem' }}>{gift}</h3>
        <p style={{ fontSize: '0.92rem', marginBottom: 0 }}>{reason}</p>
      </div>

      {matchedSignals.length > 0 && (
        <div className="chip-row" aria-label="Matched recipient signals">
          {matchedSignals.map((signal) => (
            <span
              key={signal}
              className="chip"
              style={{ fontSize: '0.75rem', padding: '0.24rem 0.6rem' }}
            >
              Matches: {signal}
            </span>
          ))}
        </div>
      )}

      <div
        className="flex-between"
        style={{
          marginTop: 'auto',
          paddingTop: '0.75rem',
          borderTop: '1px solid var(--border-subtle)',
        }}
      >
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          Illustrative estimate • Dislikes excluded
        </span>

        {onToggleSave && (
          <button
            type="button"
            className={`btn btn-sm ${saved ? 'btn-gold' : 'btn-secondary'}`}
            onClick={onToggleSave}
            aria-pressed={saved}
          >
            {saved ? <Check size={14} aria-hidden="true" /> : <Bookmark size={14} aria-hidden="true" />}
            <span>{saved ? 'Shortlisted' : 'Shortlist'}</span>
          </button>
        )}
      </div>
    </article>
  );
}
