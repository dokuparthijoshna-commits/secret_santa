import { Link } from 'react-router-dom';
import {
  Gift,
  Lock,
  Sparkles,
  Users,
  ShieldAlert,
  MessageSquareMore,
  ArrowRight,
  LogIn,
} from 'lucide-react';
import Countdown from '../components/Countdown';

const STEPS = [
  {
    step: '01',
    title: 'Create & Invite',
    detail: 'Set your budget, exchange date, and exclusion rules, then share a single join code.',
  },
  {
    step: '02',
    title: 'Share Wishlists',
    detail: 'Friends add hobbies, favourite colours, dream gifts, and items to avoid.',
  },
  {
    step: '03',
    title: 'Constraint-Safe Draw',
    detail: 'Validates zero self-draws, zero duplicate receivers, and custom exclusions.',
  },
  {
    step: '04',
    title: 'Private Reveal & AI Gifts',
    detail: 'Unwrap your match privately and get personalised ideas within budget.',
  },
];

const HIGHLIGHTS = [
  {
    icon: ShieldAlert,
    title: 'Exclusion-Aware Engine',
    detail: 'Block specific pairings (like partners or recent matches) without breaking the draw.',
  },
  {
    icon: Lock,
    title: 'Private Assignment Vault',
    detail: 'Each participant only ever sees their own recipient. Even organisers stay surprised.',
  },
  {
    icon: Sparkles,
    title: 'AI Gift Assistant',
    detail: 'Matches hobbies and wishlists to thoughtful ideas while respecting dislikes & budget.',
  },
  {
    icon: MessageSquareMore,
    title: 'Anonymous Ask Your Santa',
    detail: 'Ask about clothing sizes or colour preferences without blowing your cover.',
  },
];

export default function Home({ user }) {
  return (
    <div>
      <section className="hero-section">
        <div className="hero-grid">
          <div>
            <span className="badge badge-gold mb-2">
              <Gift size={14} aria-hidden="true" />
              <span>AWS Winter Hacks 2026 • Phase 1 Interactive UI</span>
            </span>

            <h1 className="hero-title">
              Secret Santa, <span className="accent-gold">Sorted.</span>
            </h1>

            <p className="hero-tagline">
              &ldquo;The joy of giving. The magic of surprises. The secret stays safe.&rdquo;
              Organise remote or in-person gift exchanges with exclusion-safe matching, private
              reveals, and smart budget-aware gift suggestions.
            </p>

            <div className="flex-wrap">
              <Link to="/create" className="btn btn-primary">
                <span>Create a Secret Santa</span>
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link to="/join" className="btn btn-gold">
                <Users size={17} aria-hidden="true" />
                <span>Join an Existing Group</span>
              </Link>
              {user ? (
                <Link to="/dashboard" className="btn btn-secondary">
                  <span>Open Dashboard</span>
                </Link>
              ) : (
                <Link to="/login" className="btn btn-secondary">
                  <LogIn size={17} aria-hidden="true" />
                  <span>Login / Sign Up</span>
                </Link>
              )}
            </div>
          </div>

          <Countdown targetDate="2026-12-25" label="Christmas 2026 Countdown" />
        </div>
      </section>

      <section aria-labelledby="how-it-works-heading" className="mb-3">
        <div className="page-head">
          <div>
            <h2 id="how-it-works-heading" style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>
              How It Works
            </h2>
            <p>Four effortless steps from group invite to festive unboxing.</p>
          </div>
        </div>

        <div className="grid-4">
          {STEPS.map((item) => (
            <article key={item.step} className="card">
              <span className="badge badge-red mb-1">Step {item.step}</span>
              <h3 style={{ fontSize: '1.15rem', marginBottom: '0.4rem' }}>{item.title}</h3>
              <p style={{ fontSize: '0.9rem', marginBottom: 0 }}>{item.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="highlights-heading">
        <div className="page-head">
          <div>
            <h2 id="highlights-heading" style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>
              Built for Real Gift Exchanges
            </h2>
            <p>Designed to solve every awkward spreadsheet or paper-hat Secret Santa problem.</p>
          </div>
        </div>

        <div className="grid-2">
          {HIGHLIGHTS.map(({ icon: Icon, title, detail }) => (
            <article key={title} className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
              <div
                className="brand-mark"
                aria-hidden="true"
                style={{ width: '44px', height: '44px', borderRadius: '12px' }}
              >
                <Icon size={20} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.15rem', marginBottom: '0.35rem' }}>{title}</h3>
                <p style={{ fontSize: '0.92rem', marginBottom: 0 }}>{detail}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
