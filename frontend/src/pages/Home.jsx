import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Leaf,
  Lock,
  MessageSquareMore,
  Sparkles,
  Users,
} from 'lucide-react';
import Countdown from '../components/Countdown';
import { ensureGuestUser } from '../services/auth';

const FEATURES = [
  {
    icon: Sparkles,
    badge: 'Personalised Ideas',
    badgeClass: 'badge-gold',
    title: 'AI Gift Intelligence',
    detail:
      'Skip generic lists. Get thoughtful gift ideas matched to hobbies, favourite colours, dislikes, and your exact budget.',
    ctaTo: '/recommendations',
    ctaLabel: 'Explore Gift Finder',
  },
  {
    icon: MessageSquareMore,
    badge: 'Stay Incognito',
    badgeClass: 'badge-red',
    title: 'Anonymous Ask Your Santa',
    detail:
      'Curious if they prefer handmade gifts or something useful? Ask masked questions and get replies without spoiling the surprise.',
    ctaTo: '/reveal',
    ctaLabel: 'Open Secret Vault',
  },
  {
    icon: Lock,
    badge: 'Zero Peeking',
    badgeClass: 'badge-gold',
    title: 'Privacy-First Matching',
    detail:
      'Custom exclusion rules prevent awkward pairings while keeping the full assignment list sealed—even from the organiser.',
    ctaTo: '/dashboard',
    ctaLabel: 'Go to Dashboard',
  },
  {
    icon: Leaf,
    badge: 'Eco-Friendly',
    badgeClass: 'badge-emerald',
    title: 'Sustainable Gift Mode',
    detail:
      'Switch on Sustainable Mode to discover handmade, reusable, locally sourced, and zero-waste gifts within your group budget.',
    ctaTo: '/recommendations?eco=true',
    ctaLabel: 'Browse Eco Ideas',
  },
];

export default function Home({ user }) {
  const navigate = useNavigate();
  const [organiserName, setOrganiserName] = useState(user?.name || '');
  const [includeOrganiser, setIncludeOrganiser] = useState(true);

  const startExchange = async (event) => {
    event.preventDefault();
    const clean = organiserName.trim();
    if (!clean) return;
    await ensureGuestUser(clean);
    navigate(`/create?includeSelf=${includeOrganiser ? 'true' : 'false'}`);
  };

  return (
    <div>
      <section className="hero-section">
        <div className="hero-grid">
          <div className="generator-copy">
            <h1 className="hero-title">Secret Santa Generator</h1>
            <p className="hero-tagline">
              Organise your Secret Santa using Email, Messenger, or a link—with private reveals,
              anonymous Q&amp;A, and smart sustainable gift ideas.
            </p>
          </div>

          <div className="gift-illustration" aria-hidden="true">
            <div className="gift-present gift-present-blue"><span /></div>
            <div className="gift-present gift-present-yellow"><span /></div>
            <div className="gift-present gift-present-red"><span /></div>
            <div className="gift-present gift-present-sky"><span /></div>
          </div>

          <form className="generator-card" onSubmit={startExchange}>
            <label htmlFor="organiser-name">What&apos;s your name?</label>
            <input
              id="organiser-name"
              className="input"
              placeholder="Enter your name"
              value={organiserName}
              onChange={(event) => setOrganiserName(event.target.value)}
              required
            />
            <label className="organiser-check">
              <input
                type="checkbox"
                checked={includeOrganiser}
                onChange={(e) => setIncludeOrganiser(e.target.checked)}
              />
              <span>Include me (the organiser) in the draw</span>
            </label>
            <button className="btn generator-continue" type="submit">
              <span>Continue</span>
              <ArrowRight size={17} aria-hidden="true" />
            </button>

            <div className="generator-divider">
              <span>or join an existing group</span>
            </div>

            <Link to="/join" className="btn btn-generator-secondary">
              <Users size={17} aria-hidden="true" />
              <span>Join with code</span>
            </Link>
          </form>
        </div>
      </section>

      <section aria-labelledby="features-heading" className="mb-3">
        <div className="page-head">
          <div>
            <h2 id="features-heading" style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>
              Thoughtful Gifting, Built In
            </h2>
            <p>Everything friends, families, and teams need for a surprise that stays safe.</p>
          </div>
          <div style={{ minWidth: 'min(100%, 380px)' }}>
            <Countdown targetDate="2026-12-25" label="Christmas 2026 Countdown" />
          </div>
        </div>

        <div className="grid-2">
          {FEATURES.map(({ icon: Icon, badge, badgeClass, title, detail, ctaTo, ctaLabel }) => (
            <article
              key={title}
              className="card card-highlight card-interactive"
              style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}
            >
              <div className="flex-between">
                <div className="brand-mark" aria-hidden="true" style={{ width: '44px', height: '44px', borderRadius: '12px' }}>
                  <Icon size={20} />
                </div>
                <span className={`badge ${badgeClass}`}>{badge}</span>
              </div>

              <div>
                <h3 style={{ fontSize: '1.22rem', marginBottom: '0.35rem' }}>{title}</h3>
                <p style={{ fontSize: '0.92rem', marginBottom: 0 }}>{detail}</p>
              </div>

              <div style={{ marginTop: 'auto' }}>
                <Link to={ctaTo} className="btn btn-secondary btn-sm">
                  <span>{ctaLabel}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
