import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Gift,
  Heart,
  Leaf,
  LockKeyhole,
  Plus,
  Search,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import GiftCard from '../components/GiftCard';
import {
  formatCurrency,
  getGiftRecommendations,
  getMyAssignment,
  listMyEvents,
} from '../services/api';

const VIBES = [
  { id: 'all', label: 'All Ideas' },
  { id: 'techy', label: 'Tech & Desk' },
  { id: 'thoughtful', label: 'Thoughtful & Books' },
  { id: 'cozy', label: 'Cozy & Treats' },
  { id: 'budget', label: 'Practical Savers' },
];

export default function Recommendations({ user }) {
  const [searchParams] = useSearchParams();
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(searchParams.get('eventId') || '');
  const [assignment, setAssignment] = useState(null);

  // Custom / Guest Gift Finder state so anyone can use Gift Finder immediately
  const [customMode, setCustomMode] = useState(false);
  const [customName, setCustomName] = useState('Your Friend');
  const [customInterests, setCustomInterests] = useState('Coffee, Books, Plants');
  const [customDislikes, setCustomDislikes] = useState('Perfumes');

  const [vibe, setVibe] = useState('all');
  const [sustainableMode, setSustainableMode] = useState(() => searchParams.get('eco') === 'true');
  const [customBudget, setCustomBudget] = useState(1000);
  const [query, setQuery] = useState('');
  const [result, setResult] = useState(null);
  const [loadingResults, setLoadingResults] = useState(false);
  const [recommendationError, setRecommendationError] = useState('');
  const [shortlisted, setShortlisted] = useState({});
  const [customWishes, setCustomWishes] = useState([]);
  const [showFilters, setShowFilters] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [sortBy, setSortBy] = useState('match');
  const [spotlightId, setSpotlightId] = useState('');

  useEffect(() => {
    let active = true;
    async function loadEvents() {
      if (!user) {
        setEvents([]);
        setCustomMode(true);
        return;
      }
      const myEvents = await listMyEvents(user.id);
      if (!active) return;
      setEvents(myEvents);
      if (myEvents.length > 0) {
        const req = searchParams.get('eventId');
        const initial = req && myEvents.some((e) => e.id === req) ? req : myEvents[0].id;
        setSelectedEventId(initial);
      } else {
        setCustomMode(true);
      }
    }
    loadEvents();
    return () => {
      active = false;
    };
  }, [user, searchParams]);

  useEffect(() => {
    let active = true;
    async function loadAssignment() {
      if (!user || !selectedEventId) return;
      const data = await getMyAssignment(selectedEventId, user.id);
      if (!active) return;
      setAssignment(data);
      if (data?.drawn) {
        setCustomMode(false);
        if (data.event?.budget) {
          setCustomBudget(Number(data.event.budget));
        }
        if (
          searchParams.get('eco') !== 'true' &&
          (data.event?.sustainableDefault || data.recipientWishlist?.preferEco)
        ) {
          setSustainableMode(true);
        }
      } else {
        setCustomMode(true);
      }
    }
    loadAssignment();
    return () => {
      active = false;
    };
  }, [user, selectedEventId, searchParams]);

  useEffect(() => {
    let active = true;
    async function computeSuggestions() {
      setLoadingResults(true);
      setRecommendationError('');
      setResult(null);
      try {
        let rec;
        if (!customMode && assignment?.drawn && assignment.recipient) {
          const wl = assignment.recipientWishlist || {};
          rec = await getGiftRecommendations({
            eventId: assignment.event.id,
            recipientName: assignment.recipient.name,
            interests: wl.interests || [],
            wishlist: wl.desiredGifts || [],
            dislikes: wl.dislikes || [],
            favouriteColour: wl.favouriteColour || '',
            favouriteFood: wl.favouriteFood || '',
            categories: wl.categories || [],
            budget: Math.min(Number(customBudget) || assignment.event.budget, assignment.event.budget),
            currency: assignment.event.currency,
            vibe,
            sustainableMode,
          });
        } else {
          rec = await getGiftRecommendations({
            recipientName: customName.trim() || 'Your Friend',
            interests: customInterests.split(',').map((s) => s.trim()).filter(Boolean),
            wishlist: [],
            dislikes: customDislikes.split(',').map((s) => s.trim()).filter(Boolean),
            budget: Number(customBudget) || 1000,
            currency: 'INR',
            vibe,
            sustainableMode,
          });
        }
        if (active) setResult(rec);
      } catch (error) {
        if (active) {
          setRecommendationError(
            error instanceof Error ? error.message : 'Gift ideas could not be loaded.'
          );
        }
      } finally {
        if (active) setLoadingResults(false);
      }
    }
    computeSuggestions();
    return () => {
      active = false;
    };
  }, [assignment, customMode, customName, customInterests, customDislikes, customBudget, vibe, sustainableMode]);

  const toggleShortlist = (id) => {
    setShortlisted((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAddWish = (event) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    const isUrl = /^https?:\/\//i.test(trimmed) || /^www\./i.test(trimmed);
    const normalizedUrl = isUrl
      ? trimmed.startsWith('http')
        ? trimmed
        : `https://${trimmed}`
      : '';
    const wishId = `custom-wish-${Date.now()}`;
    const currentCurrency = !customMode && assignment?.event?.currency ? assignment.event.currency : 'INR';
    const encodedWish = encodeURIComponent(trimmed);
    const defaultRetailers = isUrl
      ? [{ name: 'Open Saved Link', shortName: 'Open Link', url: normalizedUrl }]
      : currentCurrency === 'INR'
        ? [
            { name: 'Buy on Amazon.in', shortName: 'Amazon', url: `https://www.amazon.in/s?k=${encodedWish}` },
            { name: 'Buy on Flipkart', shortName: 'Flipkart', url: `https://www.flipkart.com/search?q=${encodedWish}` },
          ]
        : [
            { name: 'Buy on Amazon', shortName: 'Amazon', url: `https://www.amazon.com/s?k=${encodedWish}` },
            { name: 'Google Shopping', shortName: 'Shop', url: `https://www.google.com/search?tbm=shop&q=${encodedWish}` },
          ];
    const newWish = {
      id: wishId,
      gift: isUrl ? 'Saved Wishlist Link' : trimmed,
      category: isUrl ? 'External Wishlist Link' : 'Custom Santa Wish',
      vibe: 'thoughtful',
      estimated_budget: Number(customBudget) || 1000,
      currency: currentCurrency,
      reason: isUrl
        ? `Saved directly from your link (${trimmed}) for ${!customMode && assignment?.recipient ? assignment.recipient.name : customName.trim() || 'your match'}.`
        : `Added directly to your Gift Finder shortlist for ${!customMode && assignment?.recipient ? assignment.recipient.name : customName.trim() || 'your match'}.`,
      ecoBadge: sustainableMode ? 'Custom Pick' : null,
      matchedSignals: ['Saved wish'],
      url: normalizedUrl,
      buyUrl: defaultRetailers[0].url,
      retailers: defaultRetailers,
    };
    setCustomWishes((prev) => [newWish, ...prev]);
    setShortlisted((prev) => ({ ...prev, [wishId]: true }));
    setSpotlightId(wishId);
    setQuery('');
  };

  const shortlistCount = Object.values(shortlisted).filter(Boolean).length;
  const maxSlider = !customMode && assignment?.event?.budget ? assignment.event.budget : 5000;
  const activeCurrency = !customMode && assignment?.event?.currency ? assignment.event.currency : 'INR';
  const combinedRecommendations = [...customWishes, ...(result?.recommendations || [])];
  const filteredRecommendations = combinedRecommendations.filter((recommendation) => {
    if (activeTab === 'saved' && !shortlisted[recommendation.id]) {
      return false;
    }
    const searchText = [
      recommendation.gift,
      recommendation.category,
      recommendation.reason,
      recommendation.url || '',
      ...(recommendation.matchedSignals || []),
    ].join(' ').toLowerCase();
    return searchText.includes(query.trim().toLowerCase());
  });
  const visibleRecommendations = [...filteredRecommendations].sort((a, b) => {
    if (sortBy === 'price-asc') return a.estimated_budget - b.estimated_budget;
    if (sortBy === 'price-desc') return b.estimated_budget - a.estimated_budget;
    return 0;
  });

  const handleSurprisePick = () => {
    if (visibleRecommendations.length === 0) return;
    const candidates = visibleRecommendations.filter((item) => item.id !== spotlightId);
    const pool = candidates.length > 0 ? candidates : visibleRecommendations;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    setSpotlightId(chosen.id);
  };
  const recipientName =
    !customMode && assignment?.recipient ? assignment.recipient.name : customName.trim() || 'your friend';
  const dislikes = customMode
    ? customDislikes.split(',').map((item) => item.trim()).filter(Boolean)
    : assignment?.recipientWishlist?.dislikes || [];

  const activeChips = [];
  if (!customMode && assignment?.recipient) {
    activeChips.push({
      id: 'recipient',
      label: `For ${assignment.recipient.name}`,
      onRemove: () => setCustomMode(true),
    });
  } else if (customName.trim()) {
    activeChips.push({
      id: 'custom-recipient',
      label: customName.trim(),
      onRemove: () => setCustomName(''),
    });
  }
  if (vibe !== 'all') {
    const vibeObj = VIBES.find((item) => item.id === vibe);
    if (vibeObj) {
      activeChips.push({
        id: 'vibe',
        label: vibeObj.label,
        onRemove: () => setVibe('all'),
      });
    }
  }
  if (sustainableMode) {
    activeChips.push({
      id: 'eco',
      label: 'Sustainable',
      onRemove: () => setSustainableMode(false),
    });
  }
  if (customBudget < maxSlider) {
    activeChips.push({
      id: 'budget',
      label: `Under ${formatCurrency(customBudget, activeCurrency)}`,
      onRemove: () => setCustomBudget(maxSlider),
    });
  }

  const priceOptions = Array.from(
    new Set(
      [500, 1000, 2000, maxSlider].filter((amount) => amount <= maxSlider && amount >= 200)
    )
  ).sort((a, b) => a - b);

  return (
    <div className="gift-finder-page">
      <section className="gift-finder-hero" aria-labelledby="gift-finder-title">
        <div className="gift-finder-hero-copy">
          <span className="gift-finder-kicker">
            <Sparkles size={14} aria-hidden="true" />
            A little more thought. A lot more magic.
          </span>
          <h1 id="gift-finder-title">Gift Recommendations</h1>
          <p>
            Find a gift that feels like them. We match their wishlist, interests, and
            no-go list with thoughtful ideas that fit your budget.
          </p>
          <div className="gift-finder-promises">
            <span><LockKeyhole size={15} aria-hidden="true" /> Your match stays private</span>
            <span><Leaf size={15} aria-hidden="true" /> Greener picks when you want them</span>
          </div>
        </div>
        <div className="gift-finder-hero-art" aria-hidden="true">
          <div className="gift-hero-orbit gift-hero-orbit-one" />
          <div className="gift-hero-orbit gift-hero-orbit-two" />
          <div className="gift-hero-present">
            <Gift size={58} strokeWidth={1.4} />
          </div>
          <Sparkles className="gift-hero-sparkle gift-hero-sparkle-one" size={22} />
          <Sparkles className="gift-hero-sparkle gift-hero-sparkle-two" size={15} />
          <span className="gift-hero-note">Picked with heart</span>
        </div>
      </section>

      <div className="gift-finder-toolbar">
        <form className="gift-search-form" onSubmit={handleAddWish} role="search">
          <div className="gift-search">
            <Search size={19} aria-hidden="true" />
            <label htmlFor="gift-search-input" className="visually-hidden">
              Add wish or link, or search gift ideas
            </label>
            <input
              id="gift-search-input"
              type="search"
              placeholder="Add wish or link..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {query && (
              <button
                type="button"
                className="gift-search-clear"
                aria-label="Clear gift search"
                onClick={() => setQuery('')}
              >
                <X size={17} aria-hidden="true" />
              </button>
            )}
          </div>
          {query.trim() && (
            <button type="submit" className="gift-add-wish-btn">
              <Plus size={16} aria-hidden="true" />
              Add wish
            </button>
          )}
        </form>

        <div className="gift-finder-toolbar-actions">
          {user && events.some((event) => event.status === 'Draw Complete') && (
            <button
              type="button"
              className={`btn btn-sm ${customMode ? 'btn-secondary' : 'btn-primary'}`}
              onClick={() => {
                if (customMode) {
                  const drawnEvent = events.find((event) => event.status === 'Draw Complete');
                  if (drawnEvent && drawnEvent.id !== selectedEventId) {
                    setSelectedEventId(drawnEvent.id);
                  }
                }
                setCustomMode((previous) => !previous);
              }}
            >
              {customMode ? 'Use my match' : 'Custom search'}
            </button>
          )}

          {events.length > 0 && !customMode && (
            <div className="field gift-event-select">
              <label htmlFor="rec-event-select" className="visually-hidden">Gift exchange</label>
              <select
                id="rec-event-select"
                className="select"
                value={selectedEventId}
                onChange={(event) => setSelectedEventId(event.target.value)}
              >
                {events.map((event) => (
                  <option key={event.id} value={event.id}>{event.name}</option>
                ))}
              </select>
            </div>
          )}

          {shortlistCount > 0 && (
            <span className="gift-shortlist-count">
              <Heart size={15} fill="currentColor" aria-hidden="true" />
              {shortlistCount} saved
            </span>
          )}
        </div>
      </div>

      <div className="gift-filter-chips-bar" aria-label="Active gift filters">
        <button
          type="button"
          className="gift-filter-count-btn"
          aria-expanded={showFilters}
          onClick={() => setShowFilters((previous) => !previous)}
        >
          <SlidersHorizontal size={15} aria-hidden="true" />
          ({activeChips.length})
        </button>

        {activeChips.map((chip) => (
          <button
            key={chip.id}
            type="button"
            className="gift-active-chip"
            onClick={chip.onRemove}
            aria-label={`Remove ${chip.label} filter`}
          >
            {chip.label}
            <X size={14} aria-hidden="true" />
          </button>
        ))}

        <select
          aria-label="Filter by price ceiling"
          className="gift-price-select"
          value={Math.min(customBudget, maxSlider)}
          onChange={(event) => setCustomBudget(Number(event.target.value))}
        >
          {priceOptions.map((amount) => (
            <option key={amount} value={amount}>
              {amount === maxSlider
                ? `Price: Up to ${formatCurrency(amount, activeCurrency)}`
                : `Under ${formatCurrency(amount, activeCurrency)}`}
            </option>
          ))}
        </select>
      </div>

      {customMode && (
        <section className="gift-custom-panel" aria-labelledby="custom-gift-title">
          <div className="gift-panel-heading">
            <div>
              <span className="gift-section-kicker">Make it personal</span>
              <h2 id="custom-gift-title">Who are we shopping for?</h2>
            </div>
            <span className="gift-step-note">A few details help us find a better fit.</span>
          </div>
          <div className="gift-custom-fields">
            <div className="field">
              <label htmlFor="custom-name" className="field-label">Their name</label>
              <input
                id="custom-name"
                type="text"
                className="input"
                value={customName}
                onChange={(event) => setCustomName(event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="custom-interests" className="field-label">Things they love</label>
              <input
                id="custom-interests"
                type="text"
                className="input"
                placeholder="Coffee, books, houseplants"
                value={customInterests}
                onChange={(event) => setCustomInterests(event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="custom-dislikes" className="field-label">Things to avoid</label>
              <input
                id="custom-dislikes"
                type="text"
                className="input"
                placeholder="Perfumes, wool"
                value={customDislikes}
                onChange={(event) => setCustomDislikes(event.target.value)}
              />
            </div>
          </div>
        </section>
      )}

      {showFilters && (
        <section className="gift-filter-panel" aria-labelledby="gift-filter-title">
        <div className="gift-panel-heading">
          <div>
            <span className="gift-section-kicker">
              {!customMode && assignment?.recipient ? `For ${assignment.recipient.name}` : 'Gift finder filters'}
            </span>
            <h2 id="gift-filter-title">
              {!customMode && assignment?.recipient ? 'Thoughtful ideas, just for them' : 'Fine-tune your search'}
            </h2>
          </div>
          <span className="gift-guard-badge">
            <ShieldCheck size={16} aria-hidden="true" />
            Budget and dislikes protected
          </span>
        </div>

        {!customMode && assignment?.recipientWishlist && (
          <div className="gift-recipient-signals">
            {(assignment.recipientWishlist.interests || []).map((interest) => (
              <span className="gift-signal-chip" key={interest}>{interest}</span>
            ))}
            {(assignment.recipientWishlist.desiredGifts || []).map((wish) => (
              <span className="gift-signal-chip gift-signal-wish" key={wish}>
                Wish: {wish}
              </span>
            ))}
            {dislikes.length > 0 && (
              <span className="gift-signal-chip gift-signal-avoid">
                Avoid: {dislikes.join(', ')}
              </span>
            )}
          </div>
        )}

        <div className="gift-filter-controls">
          <div className="gift-budget-control">
            <label htmlFor="budget-slider">
              <span><SlidersHorizontal size={16} aria-hidden="true" /> Your max spend</span>
              <strong>{formatCurrency(customBudget, activeCurrency)}</strong>
            </label>
            <input
              id="budget-slider"
              type="range"
              min={Math.min(200, maxSlider)}
              max={maxSlider}
              step="50"
              value={Math.min(customBudget, maxSlider)}
              onChange={(event) => setCustomBudget(Number(event.target.value))}
              aria-valuetext={formatCurrency(customBudget, activeCurrency)}
            />
            <div className="gift-budget-ends">
              <span>{formatCurrency(Math.min(200, maxSlider), activeCurrency)}</span>
              <span>Up to {formatCurrency(maxSlider, activeCurrency)}</span>
            </div>
          </div>

          <div className="gift-eco-control" data-active={sustainableMode ? 'true' : 'false'}>
            <div className="gift-eco-icon"><Leaf size={19} aria-hidden="true" /></div>
            <div className="gift-eco-copy">
              <strong>Sustainable Gift Mode</strong>
              <span>Handmade, reusable, local, and low-waste ideas</span>
            </div>
            <button
              type="button"
              className="gift-eco-switch"
              role="switch"
              aria-checked={sustainableMode}
              aria-label="Sustainable Gift Mode"
              onClick={() => setSustainableMode((previous) => !previous)}
            >
              <span />
            </button>
          </div>
        </div>

        <div className="gift-vibe-filters" aria-label="Gift style filters">
          <span className="gift-filter-label">Explore by feeling</span>
          {VIBES.map((item) => (
            <button
              key={item.id}
              type="button"
              className="gift-vibe-chip"
              aria-pressed={vibe === item.id}
              onClick={() => setVibe(item.id)}
            >
              {item.label}
              {vibe === item.id && <span className="gift-vibe-dot" aria-hidden="true" />}
            </button>
          ))}
        </div>
      </section>
      )}

      <section className="gift-results-section" aria-labelledby="gift-results-title" aria-busy={loadingResults}>
        <div className="gift-tabs-row">
          <div className="gift-tabs" role="tablist" aria-label="Gift list views">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'all'}
              className={`gift-tab-btn ${activeTab === 'all' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('all')}
            >
              All Ideas ({combinedRecommendations.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'saved'}
              className={`gift-tab-btn ${activeTab === 'saved' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('saved')}
            >
              Saved ({shortlistCount})
            </button>
          </div>

          <div className="gift-tabs-controls">
            <select
              aria-label="Sort gift recommendations"
              className="gift-sort-select"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
            >
              <option value="match">Sort: Best Match</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>

            <button
              type="button"
              className="gift-shuffle-btn"
              onClick={handleSurprisePick}
              disabled={visibleRecommendations.length === 0}
            >
              <Shuffle size={14} aria-hidden="true" />
              <span>Surprise pick</span>
            </button>
          </div>
        </div>
        <div className="gift-results-heading">
          <div>
            <span className="gift-section-kicker">The good ideas</span>
            <h2 id="gift-results-title">
              {customMode ? 'Gifts picked with care' : `A little something for ${recipientName}`}
            </h2>
          </div>
          {result && !loadingResults && (
            <span className="gift-results-count">
              {visibleRecommendations.length} {visibleRecommendations.length === 1 ? 'idea' : 'ideas'}
              {query && ` for “${query}”`}
              {result.source === 'bedrock' ? ' · AI via Amazon Bedrock' : ' · Smart Local Catalog'}
            </span>
          )}
        </div>

        {recommendationError && (
          <div className="status-banner error" role="alert">{recommendationError}</div>
        )}

        {loadingResults ? (
          <div className="gift-loading" role="status">
            <span className="gift-loading-mark"><Sparkles size={20} aria-hidden="true" /></span>
            Finding thoughtful ideas for {recipientName}...
          </div>
        ) : visibleRecommendations.length > 0 ? (
          <div className="gift-results-grid">
            {visibleRecommendations.map((recommendation) => (
              <GiftCard
                key={recommendation.id}
                gift={recommendation.gift}
                estimatedBudget={recommendation.estimated_budget}
                currency={recommendation.currency}
                category={recommendation.category}
                reason={recommendation.reason}
                ecoBadge={recommendation.ecoBadge}
                matchedSignals={recommendation.matchedSignals}
                url={recommendation.url}
                buyUrl={recommendation.buyUrl}
                retailers={recommendation.retailers}
                saved={Boolean(shortlisted[recommendation.id])}
                spotlight={spotlightId === recommendation.id}
                onToggleSave={() => toggleShortlist(recommendation.id)}
              />
            ))}
          </div>
        ) : (
          <div className="gift-empty-state">
            <div className="gift-empty-icon"><Gift size={27} aria-hidden="true" /></div>
            <h3>No gifts found just yet</h3>
            <p>
              {query
                ? 'Try another search, or clear the search field to see every thoughtful idea.'
                : 'Try a different style or turn Sustainable Mode off to broaden your ideas.'}
            </p>
            {(query || vibe !== 'all' || sustainableMode || activeTab === 'saved') && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setQuery('');
                  setVibe('all');
                  setSustainableMode(false);
                  setActiveTab('all');
                }}
              >
                Reset filters <ArrowRight size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
