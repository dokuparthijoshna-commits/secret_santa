import { useState } from 'react';
import {
  BookOpen,
  Briefcase,
  Check,
  Coffee,
  Copy,
  ExternalLink,
  Flower2,
  Gamepad2,
  Gift,
  Heart,
  Keyboard,
  LampDesk,
  Leaf,
  Mouse,
  NotebookPen,
  ShoppingBag,
  Sparkles,
  Ticket,
} from 'lucide-react';
import { formatCurrency } from '../services/api';

function getArtTone(category = '') {
  const lower = category.toLowerCase();
  if (lower.includes('tech') || lower.includes('gaming') || lower.includes('digital')) return 'tech';
  if (lower.includes('eco') || lower.includes('sustainable') || lower.includes('botanical')) return 'garden';
  if (lower.includes('treat') || lower.includes('chocolate') || lower.includes('festive')) return 'berry';
  return 'paper';
}

function ProductIllustration({ gift = '', category = '' }) {
  const haystack = `${gift} ${category}`.toLowerCase();
  const iconProps = { size: 40, strokeWidth: 1.7, 'aria-hidden': 'true' };

  if (haystack.includes('keyboard') || haystack.includes('keycap')) {
    return <Keyboard {...iconProps} />;
  }
  if (haystack.includes('mouse') || haystack.includes('desk mat')) {
    return <Mouse {...iconProps} />;
  }
  if (haystack.includes('gaming') || haystack.includes('game')) {
    return <Gamepad2 {...iconProps} />;
  }
  if (haystack.includes('light') || haystack.includes('lamp')) {
    return <LampDesk {...iconProps} />;
  }
  if (haystack.includes('book') || haystack.includes('novel') || haystack.includes('sci-fi')) {
    return <BookOpen {...iconProps} />;
  }
  if (haystack.includes('coffee') || haystack.includes('tumbler') || haystack.includes('mug') || haystack.includes('tea')) {
    return <Coffee {...iconProps} />;
  }
  if (haystack.includes('plant') || haystack.includes('succulent') || haystack.includes('planter')) {
    return <Flower2 {...iconProps} />;
  }
  if (haystack.includes('journal') || haystack.includes('notebook') || haystack.includes('pen') || haystack.includes('stationery')) {
    return <NotebookPen {...iconProps} />;
  }
  if (haystack.includes('digital') || haystack.includes('voucher') || haystack.includes('pass') || haystack.includes('ticket')) {
    return <Ticket {...iconProps} />;
  }
  if (haystack.includes('candle') || haystack.includes('chocolate') || haystack.includes('treats') || haystack.includes('aromatherapy')) {
    return <Sparkles {...iconProps} />;
  }
  if (haystack.includes('travel') || haystack.includes('pouch') || haystack.includes('tote') || haystack.includes('organizer')) {
    return <Briefcase {...iconProps} />;
  }
  return <Gift {...iconProps} />;
}

function deriveLikesCount(gift = '', likesBase = 12) {
  let hash = 0;
  for (let i = 0; i < gift.length; i += 1) {
    hash = (hash * 31 + gift.charCodeAt(i)) % 19;
  }
  return likesBase + hash;
}

function resolveRetailers(gift, currency, url, retailers) {
  if (url) {
    return [{ name: 'Open Saved Link', shortName: 'Open Link', url }];
  }
  if (Array.isArray(retailers) && retailers.length > 0) {
    return retailers;
  }
  const encoded = encodeURIComponent(gift || 'Secret Santa gift');
  const upper = String(currency || 'INR').toUpperCase();
  if (upper === 'INR') {
    return [
      { name: 'Buy on Amazon.in', shortName: 'Amazon', url: `https://www.amazon.in/s?k=${encoded}` },
      { name: 'Buy on Flipkart', shortName: 'Flipkart', url: `https://www.flipkart.com/search?q=${encoded}` },
    ];
  }
  return [
    { name: 'Buy on Amazon', shortName: 'Amazon', url: `https://www.amazon.com/s?k=${encoded}` },
    { name: 'Google Shopping', shortName: 'Shop', url: `https://www.google.com/search?tbm=shop&q=${encoded}` },
  ];
}

export default function GiftCard({
  gift,
  estimatedBudget,
  currency = 'INR',
  category,
  reason,
  ecoBadge = null,
  matchedSignals = [],
  likesBase = 12,
  url = '',
  buyUrl = '',
  retailers = [],
  saved = false,
  spotlight = false,
  onToggleSave,
}) {
  const [copied, setCopied] = useState(false);
  const artTone = getArtTone(category);
  const likesCount = deriveLikesCount(gift, likesBase) + (saved ? 1 : 0);
  const storeLinks = resolveRetailers(gift, currency, url, retailers);
  const primaryBuyUrl = buyUrl || storeLinks[0]?.url || '';

  const handleCopy = async () => {
    const shareText = primaryBuyUrl ? `${gift} — ${primaryBuyUrl}` : gift;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <article className={`gift-product-card ${spotlight ? 'is-spotlight' : ''}`}>
      <div className={`gift-product-art gift-product-art-${artTone}`}>
        <span className="gift-art-sun" aria-hidden="true" />
        <span className="gift-art-orbit gift-art-orbit-back" aria-hidden="true" />
        <span className="gift-art-orbit gift-art-orbit-front" aria-hidden="true" />

        <button
          type="button"
          className={`gift-likes-pill ${saved ? 'is-saved' : ''}`}
          aria-pressed={saved}
          aria-label={saved ? `Unlike ${gift} (${likesCount} likes)` : `Like ${gift} (${likesCount} likes)`}
          onClick={onToggleSave}
        >
          <Heart size={12} className="gift-likes-pill-heart" fill="currentColor" aria-hidden="true" />
          <span>{likesCount}</span>
        </button>

        <a
          href={primaryBuyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="gift-art-link"
          aria-label={`Shop ${gift} on ${storeLinks[0]?.shortName || 'store'}`}
        >
          <div className="gift-art-object">
            <ProductIllustration gift={gift} category={category} />
          </div>
        </a>

        <button
          type="button"
          className={`gift-corner-heart ${saved ? 'is-saved' : ''}`}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${gift} from saved shortlist` : `Save ${gift} to shortlist`}
          onClick={onToggleSave}
        >
          <Heart size={17} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
      </div>

      <div className="gift-product-content">
        <div className="gift-product-meta">
          <div>
            <div className="gift-price-bold">
              ~{formatCurrency(estimatedBudget, currency)}*
            </div>
            <div className="gift-brand-sub">{category || 'Curated Gift Idea'}</div>
          </div>
          {primaryBuyUrl && (
            <a
              href={primaryBuyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="gift-quick-shop-pill"
            >
              <ShoppingBag size={12} aria-hidden="true" />
              <span>Shop</span>
              <ExternalLink size={11} aria-hidden="true" />
            </a>
          )}
        </div>

        <h3 className="gift-product-title">
          {primaryBuyUrl ? (
            <a
              href={primaryBuyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="gift-title-link"
            >
              {gift}
            </a>
          ) : (
            gift
          )}
        </h3>
        <p className="gift-product-reason">{reason}</p>

        {matchedSignals.length > 0 && (
          <div className="gift-product-matches" aria-label="Matched preferences">
            {matchedSignals.slice(0, 3).map((signal) => (
              <span key={signal} className="gift-match-chip">
                {signal}
              </span>
            ))}
          </div>
        )}

        {ecoBadge && (
          <span className="gift-product-eco">
            <Leaf size={12} aria-hidden="true" />
            {ecoBadge}
          </span>
        )}

        <div className="gift-product-footer">
          <div className="gift-shopping-options">
            <span className="gift-product-budget-note">
              Real store redirects · *illustrative estimate
            </span>
            <div className="gift-retailer-links" aria-label={`Buy ${gift} online`}>
              {storeLinks.map((store) => (
                <a
                  key={store.name}
                  href={store.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="gift-retailer-link"
                  title={store.name}
                >
                  <span>{store.shortName || store.name}</span>
                  <ExternalLink size={12} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          <div className="gift-footer-actions">
            <button
              type="button"
              className={`gift-copy-btn ${copied ? 'is-copied' : ''}`}
              onClick={handleCopy}
              aria-label={`Copy link for ${gift}`}
            >
              {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              className={`gift-shortlist-btn ${saved ? 'is-saved' : ''}`}
              aria-pressed={saved}
              onClick={onToggleSave}
            >
              <Heart size={13} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
              <span>{saved ? 'Saved' : 'Save'}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
