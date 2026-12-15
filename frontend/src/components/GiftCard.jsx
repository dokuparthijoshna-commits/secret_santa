import { Bookmark, Check, ShieldCheck, Sparkles } from 'lucide-react';
import { formatCurrency } from '../services/api';

export default function GiftCard({
  gift,
  estimatedBudget,
  currency = 'INR',
  category,
  reason,
  saved = false,
  onToggleSave,
}) {
  return (
    <article className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      <div className="flex-between" style={{ alignItems: 'flex-start' }}>
        <span className="badge badge-gold">
          <Sparkles size={13} aria-hidden="true" />
          <span>{category}</span>
        </span>
        <span className="badge badge-emerald">
          <ShieldCheck size={13} aria-hidden="true" />
          <span>Est. {formatCurrency(estimatedBudget, currency)}</span>
        </span>
      </div>

      <div>
        <h3 style={{ fontSize: '1.2rem', marginBottom: '0.4rem' }}>{gift}</h3>
        <p style={{ fontSize: '0.92rem', marginBottom: 0 }}>{reason}</p>
      </div>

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
