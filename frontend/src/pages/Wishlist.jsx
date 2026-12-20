import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Leaf, Plus, Save, X } from 'lucide-react';
import { demoSignIn } from '../services/auth';
import { isCloudAmplifyConfigured } from '../services/awsBackend.js';
import { getWishlist, listMyEvents, saveWishlist } from '../services/api';

const PRESET_CATEGORIES = [
  'Tech & Gaming',
  'Books',
  'Home & Cozy',
  'Food & Coffee',
  'Art & Craft',
  'Travel & Lifestyle',
  'Fashion & Accessories',
];

const ECO_TAGS = [
  'Handmade / DIY',
  'Zero-Waste & Reusable',
  'Locally Sourced',
  'Digital / Zero Packaging',
];

export default function Wishlist({ user }) {
  const [searchParams] = useSearchParams();
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(searchParams.get('eventId') || '');

  const [interests, setInterests] = useState([]);
  const [interestInput, setInterestInput] = useState('');
  const [favouriteColour, setFavouriteColour] = useState('');
  const [favouriteFood, setFavouriteFood] = useState('');
  const [desiredGiftsText, setDesiredGiftsText] = useState('');
  const [dislikesText, setDislikesText] = useState('');
  const [categories, setCategories] = useState([]);
  const [budgetPreference, setBudgetPreference] = useState('');
  const [wishlistUrl, setWishlistUrl] = useState('');
  const [preferEco, setPreferEco] = useState(false);
  const [ecoTags, setEcoTags] = useState([]);
  const [savedNotice, setSavedNotice] = useState('');
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user) return;
      const allEvents = await listMyEvents(user.id);
      const myEvents = allEvents.filter((evt) => evt.members.some((m) => m.id === user.id));
      if (!active) return;
      setEvents(myEvents);
      if (myEvents.length > 0) {
        const requested = searchParams.get('eventId');
        const initialId =
          requested && myEvents.some((e) => e.id === requested) ? requested : myEvents[0].id;
        setSelectedEventId(initialId);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user, searchParams]);

  useEffect(() => {
    let active = true;
    async function loadExisting() {
      if (!user || !selectedEventId) return;
      const existing = await getWishlist(selectedEventId, user.id);
      if (!active) return;
      if (existing) {
        setInterests(existing.interests || []);
        setFavouriteColour(existing.favouriteColour || '');
        setFavouriteFood(existing.favouriteFood || '');
        setDesiredGiftsText((existing.desiredGifts || []).join('\n'));
        setDislikesText((existing.dislikes || []).join(', '));
        setCategories(existing.categories || []);
        setBudgetPreference(existing.budgetPreference || '');
        setWishlistUrl(existing.wishlistUrl || '');
        setPreferEco(Boolean(existing.preferEco));
        setEcoTags(existing.ecoTags || []);
      } else {
        setInterests([]);
        setFavouriteColour('');
        setFavouriteFood('');
        setDesiredGiftsText('');
        setDislikesText('');
        setCategories([]);
        setBudgetPreference('');
        setWishlistUrl('');
        setPreferEco(false);
        setEcoTags([]);
      }
      setSavedNotice('');
    }
    loadExisting();
    return () => {
      active = false;
    };
  }, [user, selectedEventId]);

  const addInterest = () => {
    const clean = interestInput.trim();
    if (!clean || interests.includes(clean)) return;
    setInterests((prev) => [...prev, clean]);
    setInterestInput('');
  };

  const toggleCategory = (cat) => {
    setCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const toggleEcoTag = (tag) => {
    setEcoTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user || !selectedEventId) return;
    const payload = {
      interests,
      favouriteColour: favouriteColour.trim(),
      favouriteFood: favouriteFood.trim(),
      desiredGifts: desiredGiftsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      dislikes: dislikesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      categories,
      budgetPreference: budgetPreference.trim(),
      wishlistUrl: wishlistUrl.trim(),
      preferEco,
      ecoTags: preferEco ? ecoTags : [],
    };

    setSaveError('');
    setSavedNotice('');
    try {
      await saveWishlist(selectedEventId, user.id, payload);
      setSavedNotice('Your wishlist & sustainable preferences are saved for your Secret Santa!');
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save wishlist.');
    }
  };

  if (!user) {
    return (
      <div className="container-narrow">
        <div className="card card-highlight" style={{ textAlign: 'center' }}>
          <h1>My Secret Santa Wishlist</h1>
          <p className="mb-2">Sign in to save your hobbies, gift ideas, and dislikes.</p>
          <div className="flex-wrap" style={{ justifyContent: 'center' }}>
            <Link to="/login" className="btn btn-primary">Login / Sign Up</Link>
            {!isCloudAmplifyConfigured() && (
              <button type="button" className="btn btn-gold" onClick={() => demoSignIn('user-joshna')}>
                Demo as Joshna
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-narrow">
      <div className="page-head">
        <div>
          <h1>Wishlist &amp; Preferences</h1>
          <p>Help your Secret Santa and the AI Gift Assistant pick something you&apos;ll genuinely love.</p>
        </div>
      </div>

      {saveError && (
        <div className="status-banner error mb-2" role="alert">
          <span>{saveError}</span>
        </div>
      )}

      {savedNotice && (
        <div className="status-banner success mb-2" role="status">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>{savedNotice}</span>
        </div>
      )}

      {events.length === 0 ? (
        <div className="card">
          <p className="mb-2">Join or create an event first to fill out a wishlist.</p>
          <div className="flex-wrap">
            <Link to="/create" className="btn btn-primary btn-sm">Create Event</Link>
            <Link to="/join" className="btn btn-gold btn-sm">Join Event</Link>
          </div>
        </div>
      ) : (
        <form className="card form-stack" onSubmit={handleSubmit} method="POST">
          <div className="field">
            <label htmlFor="wishlist-event" className="field-label">
              Select Event
            </label>
            <select
              id="wishlist-event"
              className="select"
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
            >
              {events.map((evt) => (
                <option key={evt.id} value={evt.id}>
                  {evt.name} ({evt.joinCode})
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="interest-input" className="field-label">
              Favourite Hobbies &amp; Interests
            </label>
            <span id="interest-hint" className="field-hint">
              Add hobbies like Gaming, Technology, Books, Coffee, Baking, or Travel.
            </span>
            <div className="flex-wrap">
              <input
                id="interest-input"
                type="text"
                className="input"
                style={{ flex: 1 }}
                aria-describedby="interest-hint"
                placeholder="Type an interest and click Add"
                value={interestInput}
                onChange={(e) => setInterestInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    addInterest();
                  }
                }}
              />
              <button type="button" className="btn btn-secondary" onClick={addInterest}>
                <Plus size={16} aria-hidden="true" />
                <span>Add</span>
              </button>
            </div>
            {interests.length > 0 && (
              <div className="chip-row mt-1">
                {interests.map((item) => (
                  <span key={item} className="chip">
                    <span>{item}</span>
                    <button
                      type="button"
                      className="chip-remove"
                      onClick={() => setInterests((prev) => prev.filter((x) => x !== item))}
                      aria-label={`Remove ${item}`}
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="fav-colour" className="field-label">Favourite Colour</label>
              <input
                id="fav-colour"
                type="text"
                className="input"
                placeholder="e.g., Forest Green or Matte Black"
                value={favouriteColour}
                onChange={(e) => setFavouriteColour(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="fav-food" className="field-label">Favourite Snacks / Drinks</label>
              <input
                id="fav-food"
                type="text"
                className="input"
                placeholder="e.g., Dark Chocolate, Matcha, Cold Brew"
                value={favouriteFood}
                onChange={(e) => setFavouriteFood(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="desired-gifts" className="field-label">
              Desired Gifts (One per line)
            </label>
            <textarea
              id="desired-gifts"
              className="textarea"
              placeholder={'Mechanical Keyboard Keycaps\nScience Fiction Book\nPour-over coffee dripper'}
              value={desiredGiftsText}
              onChange={(e) => setDesiredGiftsText(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="dislikes" className="field-label">
              Things to Avoid / Dislikes (Comma-separated)
            </label>
            <span id="dislikes-hint" className="field-hint">
              The AI Gift Assistant automatically filters out anything listed here.
            </span>
            <input
              id="dislikes"
              type="text"
              className="input"
              aria-describedby="dislikes-hint"
              placeholder="e.g., Perfumes, Novelty mugs, Wool"
              value={dislikesText}
              onChange={(e) => setDislikesText(e.target.value)}
            />
          </div>

          <fieldset className="fieldset-box">
            <legend>Preferred Gift Categories</legend>
            <div className="chip-row">
              {PRESET_CATEGORIES.map((cat) => {
                const active = categories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    className="chip chip-btn"
                    aria-pressed={active}
                    onClick={() => toggleCategory(cat)}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="fieldset-box">
            <legend>
              <Leaf size={14} style={{ verticalAlign: 'middle', marginRight: '0.35rem' }} aria-hidden="true" />
              Sustainable Gift Mode Preference
            </legend>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', marginBottom: preferEco ? '0.9rem' : 0 }}>
              <input
                id="prefer-eco"
                type="checkbox"
                checked={preferEco}
                onChange={(e) => setPreferEco(e.target.checked)}
                style={{ width: '20px', height: '20px', accentColor: 'var(--emerald-500)', marginTop: '0.15rem' }}
              />
              <label htmlFor="prefer-eco" style={{ cursor: 'pointer' }}>
                <strong style={{ display: 'block', color: 'var(--text-snow)' }}>
                  I love sustainable, handmade, or low-waste gifts
                </strong>
                <span className="field-hint">
                  Signals your Secret Santa and enables Sustainable Gift Mode suggestions automatically.
                </span>
              </label>
            </div>

            {preferEco && (
              <div className="chip-row">
                {ECO_TAGS.map((tag) => {
                  const active = ecoTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      className="chip chip-btn"
                      aria-pressed={active}
                      onClick={() => toggleEcoTag(tag)}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            )}
          </fieldset>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="budget-pref" className="field-label">Preferred Budget Range</label>
              <input
                id="budget-pref"
                type="text"
                className="input"
                placeholder="e.g., ₹500–₹1000"
                value={budgetPreference}
                onChange={(e) => setBudgetPreference(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="wishlist-url" className="field-label">Optional Wishlist URL</label>
              <input
                id="wishlist-url"
                type="url"
                className="input"
                placeholder="https://..."
                value={wishlistUrl}
                onChange={(e) => setWishlistUrl(e.target.value)}
              />
            </div>
          </div>

          <div className="flex-between wishlist-sticky-bar">
            <Link to="/dashboard" className="btn btn-ghost">Back to Dashboard</Link>
            <button type="submit" className="btn btn-primary">
              <Save size={17} aria-hidden="true" />
              <span>Save Wishlist</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
