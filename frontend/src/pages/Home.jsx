import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Gift,
  Leaf,
  Snowflake,
  Sparkles,
  Users,
} from 'lucide-react';
import Countdown from '../components/Countdown';

function GiftBoxWarmSvg() {
  return (
    <svg viewBox="0 0 64 64" width="54" height="54" aria-hidden="true">
      <rect x="11" y="25" width="42" height="30" rx="5" fill="#ecd5a4" stroke="#9c7341" strokeWidth="2.2" />
      <rect x="8" y="18" width="48" height="10" rx="3.5" fill="#f5e3ba" stroke="#9c7341" strokeWidth="2.2" />
      <rect x="28" y="18" width="8" height="37" fill="#c7313d" stroke="#8d1e27" strokeWidth="1.6" />
      <rect x="11" y="36" width="42" height="7" fill="#c7313d" stroke="#8d1e27" strokeWidth="1.6" />
      <path d="M32 18 C25 7, 15 9, 17 16 C19 20, 27 19, 32 18 Z" fill="#dc3a46" stroke="#8d1e27" strokeWidth="1.8" />
      <path d="M32 18 C39 7, 49 9, 47 16 C45 20, 37 19, 32 18 Z" fill="#c7313d" stroke="#8d1e27" strokeWidth="1.8" />
      <circle cx="32" cy="18" r="3.5" fill="#a8202c" />
    </svg>
  );
}

function GiftBoxGreenSvg() {
  return (
    <svg viewBox="0 0 64 64" width="50" height="50" aria-hidden="true">
      <rect x="12" y="26" width="40" height="28" rx="5" fill="#4f8b67" stroke="#2d5b40" strokeWidth="2.2" />
      <rect x="9" y="19" width="46" height="10" rx="3.5" fill="#63a17b" stroke="#2d5b40" strokeWidth="2.2" />
      <rect x="28" y="19" width="8" height="35" fill="#f0c969" stroke="#a67c28" strokeWidth="1.6" />
      <rect x="12" y="37" width="40" height="6" fill="#f0c969" stroke="#a67c28" strokeWidth="1.6" />
      <circle cx="20" cy="31" r="2" fill="#d8efe0" />
      <circle cx="43" cy="48" r="2" fill="#d8efe0" />
      <circle cx="20" cy="49" r="1.8" fill="#d8efe0" />
      <path d="M32 19 C25 9, 17 11, 19 17 C21 20, 27 19, 32 19 Z" fill="#f0c969" stroke="#a67c28" strokeWidth="1.8" />
      <path d="M32 19 C39 9, 47 11, 45 17 C43 20, 37 19, 32 19 Z" fill="#e2b44e" stroke="#a67c28" strokeWidth="1.8" />
    </svg>
  );
}

function SantaHatSvg() {
  return (
    <svg viewBox="0 0 68 58" width="60" height="52" aria-hidden="true">
      <path
        d="M12 40 C16 18, 36 8, 52 14 C49 24, 53 31, 56 36 C42 40, 26 42, 12 40 Z"
        fill="#c82d38"
        stroke="#861a23"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <rect x="8" y="36" width="48" height="13" rx="6.5" fill="#fffaf2" stroke="#b9a990" strokeWidth="2" />
      <circle cx="56" cy="21" r="6.5" fill="#fffaf2" stroke="#b9a990" strokeWidth="2" />
    </svg>
  );
}

function LoveEnvelopeSvg() {
  return (
    <svg viewBox="0 0 68 50" width="58" height="44" aria-hidden="true">
      <rect x="6" y="7" width="56" height="36" rx="6" fill="#f4e6c8" stroke="#9d7b4a" strokeWidth="2.2" />
      <path d="M7 9 L34 28 L61 9" fill="none" stroke="#9d7b4a" strokeWidth="2.2" strokeLinejoin="round" />
      <path
        d="M34 31 C34 31, 27 26, 27 22.5 C27 20.4, 28.8 19, 30.7 19 C32.1 19, 33.4 20, 34 21 C34.6 20, 35.9 19, 37.3 19 C39.2 19, 41 20.4, 41 22.5 C41 26, 34 31, 34 31 Z"
        fill="#c7313d"
        stroke="#8d1e27"
        strokeWidth="1.3"
      />
    </svg>
  );
}

function PineBranchSvg() {
  return (
    <svg viewBox="0 0 56 44" width="46" height="36" aria-hidden="true">
      <path d="M6 34 Q26 24 50 12" fill="none" stroke="#2c6348" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M16 29 L12 18 M23 26 L19 14 M31 22 L28 10 M40 17 L38 7" stroke="#397d5b" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M19 28 L25 36 M27 24 L33 33 M35 20 L42 29 M43 15 L49 23" stroke="#397d5b" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
}

function CrispSnowflakeSvg({ color = '#4c8276', size = 34 }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true">
      <g stroke={color} strokeWidth="2" strokeLinecap="round">
        <line x1="20" y1="4" x2="20" y2="36" />
        <line x1="6" y1="12" x2="34" y2="28" />
        <line x1="34" y1="12" x2="6" y2="28" />
        <polyline points="16,8 20,12 24,8" fill="none" />
        <polyline points="16,32 20,28 24,32" fill="none" />
        <polyline points="9,16 13,16 12,11" fill="none" />
        <polyline points="31,24 27,24 28,29" fill="none" />
        <polyline points="31,16 27,16 28,11" fill="none" />
        <polyline points="9,24 13,24 12,29" fill="none" />
      </g>
    </svg>
  );
}

function SparkleClusterSvg({ size = 30 }) {
  return (
    <svg viewBox="0 0 36 36" width={size} height={size} aria-hidden="true">
      <path d="M18 3 L21 14 L32 17 L21 20 L18 31 L15 20 L4 17 L15 14 Z" fill="#e5be6d" stroke="#b88934" strokeWidth="1.2" />
      <circle cx="29" cy="8" r="2.2" fill="#edd18b" />
    </svg>
  );
}

function FeatureLockSvg() {
  return (
    <svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
      <circle cx="15" cy="27" r="6" fill="#f7dca1" stroke="#9c7333" strokeWidth="2" />
      <circle cx="15" cy="27" r="2" fill="#ffffff" />
      <path d="M21 27 H33 M28 27 V32 M32 27 V31" stroke="#9c7333" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="24" y="18" width="16" height="14" rx="3.5" fill="#f2c464" stroke="#8f6728" strokeWidth="2" />
      <path d="M28 18 V14 A4 4 0 0 1 36 14 V18" fill="none" stroke="#8f6728" strokeWidth="2.2" />
    </svg>
  );
}

function FeatureAiGiftSvg() {
  return (
    <svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
      <rect x="11" y="14" width="22" height="18" rx="5" fill="#d9eef2" stroke="#396c7a" strokeWidth="2" />
      <line x1="22" y1="9" x2="22" y2="14" stroke="#396c7a" strokeWidth="2" />
      <circle cx="22" cy="8" r="2.2" fill="#e65363" />
      <circle cx="18" cy="22" r="2.3" fill="#214d58" />
      <circle cx="26" cy="22" r="2.3" fill="#214d58" />
      <path d="M18 27 Q22 29.5 26 27" fill="none" stroke="#214d58" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="26" y="27" width="13" height="12" rx="2.5" fill="#df515f" stroke="#8f212c" strokeWidth="1.8" />
      <rect x="31" y="27" width="3" height="12" fill="#f7dca1" />
      <rect x="26" y="31.5" width="13" height="3" fill="#f7dca1" />
    </svg>
  );
}

function FeatureWishlistSvg() {
  return (
    <svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
      <rect x="10" y="9" width="24" height="30" rx="4" fill="#faecd2" stroke="#8e6c3d" strokeWidth="2" />
      <line x1="16" y1="17" x2="28" y2="17" stroke="#8e6c3d" strokeWidth="2" strokeLinecap="round" />
      <line x1="16" y1="23" x2="28" y2="23" stroke="#8e6c3d" strokeWidth="2" strokeLinecap="round" />
      <line x1="16" y1="29" x2="23" y2="29" stroke="#8e6c3d" strokeWidth="2" strokeLinecap="round" />
      <circle cx="34" cy="31" r="7" fill="#d94555" stroke="#ffffff" strokeWidth="2" />
      <path d="M31.5 31 L33.5 33 L37 29" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const FEATURES = [
  {
    SvgIcon: FeatureLockSvg,
    title: 'Secure Assignment Engine',
    description:
      'Encrypted, randomized matches with no self-draws or leaks.',
    to: '/create',
  },
  {
    SvgIcon: FeatureAiGiftSvg,
    title: 'AI Gift Recommendations',
    description:
      'Tailored gift ideas powered by recipient wishlists & budgets.',
    to: '/recommendations',
  },
  {
    SvgIcon: FeatureWishlistSvg,
    title: 'Smart Wishlists & Chat',
    description:
      'Share preferences, dislikes, and chat anonymously.',
    to: '/wishlist',
  },
];

const STEPS = [
  {
    number: '01',
    title: 'Gather your people',
    description: 'Create a group and invite everyone with a simple join code.',
    icon: Users,
  },
  {
    number: '02',
    title: 'Set the little details',
    description: 'Add exclusions, a gift budget, and wishlists for better surprises.',
    icon: Gift,
  },
  {
    number: '03',
    title: 'Let the magic happen',
    description: 'Draw names privately, then reveal each person’s match one at a time.',
    icon: Sparkles,
  },
];

const FAQS = [
  {
    question: 'Can the organiser see everyone’s assignments?',
    answer:
      'No. The draw is private, so the organiser can manage the exchange without seeing the full pairing map.',
  },
  {
    question: 'How do I join someone else’s exchange?',
    answer:
      'Choose “enter a joining code” on this page and use the code shared by your organiser.',
  },
  {
    question: 'Can we set a budget and avoid certain pairings?',
    answer:
      'Yes. Organisers can set a gift budget and add exclusion rules before names are drawn.',
  },
];

export default function Home({ user }) {
  const [organiserName, setOrganiserName] = useState(user?.name || '');
  const [includeOrganiser, setIncludeOrganiser] = useState(true);
  const navigate = useNavigate();

  const startExchange = (event) => {
    event.preventDefault();
    const name = organiserName.trim() || user?.name || '';
    if (!name) return;

    const params = new URLSearchParams({
      name,
      includeSelf: includeOrganiser ? 'true' : 'false',
    });
    navigate(`/login?${params.toString()}`);
  };

  return (
    <div className="home-landing">
      <div className="home-above-fold">
        <div className="home-countdown">
          <Countdown
            targetDate="2026-12-25"
            label="CHRISTMAS 2026 COUNTDOWN"
            pillStyle
          />
        </div>

        <section className="home-hero-section" aria-labelledby="home-title">
          <div className="home-decorations" aria-hidden="true">
            <span className="home-doodle home-doodle-gift-top-left">
              <GiftBoxWarmSvg />
            </span>
            <span className="home-doodle home-doodle-snow-left">
              <CrispSnowflakeSvg color="#5c9186" size={32} />
            </span>
            <span className="home-doodle home-doodle-sparkle-left">
              <SparkleClusterSvg size={28} />
            </span>
            <span className="home-doodle home-doodle-gift-bottom-left">
              <GiftBoxWarmSvg />
            </span>
            <span className="home-doodle home-doodle-pine-left">
              <PineBranchSvg />
            </span>
            <span className="home-doodle home-doodle-snow-gold-left">
              <CrispSnowflakeSvg color="#d6b472" size={34} />
            </span>

            <span className="home-doodle home-doodle-santa-hat">
              <SantaHatSvg />
            </span>
            <span className="home-doodle home-doodle-pine-right">
              <PineBranchSvg />
            </span>
            <span className="home-doodle home-doodle-sparkle-right">
              <SparkleClusterSvg size={26} />
            </span>
            <span className="home-doodle home-doodle-envelope">
              <LoveEnvelopeSvg />
            </span>
            <span className="home-doodle home-doodle-gift-green">
              <GiftBoxGreenSvg />
            </span>
            <span className="home-doodle home-doodle-snow-right">
              <CrispSnowflakeSvg color="#5c9186" size={32} />
            </span>
          </div>

          <div className="home-start-card">
            <h1 id="home-title">Secret Santa, Sorted</h1>
            <p className="home-hero-copy">
              The joy of giving. The magic of surprises. The secret stays safe.
            </p>

            <form className="home-start-form" onSubmit={startExchange}>
              <label className="visually-hidden" htmlFor="organiser-name">
                Your name
              </label>
              <input
                id="organiser-name"
                type="text"
                value={organiserName}
                onChange={(event) => setOrganiserName(event.target.value)}
                placeholder="What's your name?"
                autoComplete="name"
                required
              />
              <button type="submit" className="home-start-button">
                <span aria-hidden="true">🎁</span>
                <span>Start Exchange</span>
              </button>
            </form>

            <p className="home-join-prompt">
              Create a gift exchange or <Link to="/join">enter a joining code</Link>
            </p>

            <details className="home-exchange-options">
              <summary>Exchange options</summary>
              <label className="home-organiser-option">
                <input
                  type="checkbox"
                  checked={includeOrganiser}
                  onChange={(event) => setIncludeOrganiser(event.target.checked)}
                />
                <span>Include me in the gift exchange</span>
              </label>
            </details>
          </div>
        </section>

        <section className="home-feature-section" id="features" aria-label="Secret Santa features">
          <div className="home-feature-grid">
            {FEATURES.map(({ SvgIcon, title, description, to }) => (
              <Link className="home-feature-card" key={title} to={to}>
                <span className="home-feature-svg-wrap" aria-hidden="true">
                  <SvgIcon />
                </span>
                <div className="home-feature-copy">
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>

      <section className="home-how-section" id="how-it-works" aria-labelledby="how-title">
        <div className="home-section-heading">
          <span className="home-section-eyebrow">Easy as one, two, three</span>
          <h2 id="how-title">From group chat to gift exchange</h2>
        </div>
        <div className="home-step-grid">
          {STEPS.map(({ number, title, description, icon: Icon }) => (
            <article className="home-step-card" key={number}>
              <div className="home-step-topline">
                <span className="home-step-number">{number}</span>
                <Icon size={21} aria-hidden="true" />
              </div>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="home-budget-section" id="pricing" aria-labelledby="budget-title">
        <span className="home-budget-icon" aria-hidden="true">
          <Leaf size={24} />
        </span>
        <div>
          <span className="home-section-eyebrow">Free for every group</span>
          <h2 id="budget-title">A budget that feels right for everyone</h2>
          <p>
            Pick a spending limit that suits your group, then find thoughtful gifts—including
            lower-waste ideas—with real store links within it.
          </p>
        </div>
        <Link to="/recommendations" className="home-budget-link">
          Find gift ideas <ArrowRight size={16} />
        </Link>
      </section>

      <section className="home-faq-section" id="faq" aria-labelledby="faq-title">
        <div className="home-section-heading">
          <span className="home-section-eyebrow">The nice-to-knows</span>
          <h2 id="faq-title">A few things you might be wondering</h2>
        </div>
        <div className="home-faq-list">
          {FAQS.map(({ question, answer }) => (
            <details className="home-faq-item" key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="home-footer">
        <span>
          <Snowflake size={15} /> Made for the joy of giving
        </span>
        <Link to="/join">Join an exchange</Link>
      </footer>
    </div>
  );
}
