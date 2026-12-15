/**
 * Phase 1 Local State & API Contract Service.
 * Structured to mirror the future AWS API Gateway + Lambda + DynamoDB + Bedrock endpoints.
 */

const DATA_STORAGE_KEY = 'sss_events_store_v1';

const CURRENCY_SYMBOLS = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
};

export function formatCurrency(amount, currency = 'INR') {
  const symbol = CURRENCY_SYMBOLS[currency] || currency;
  return `${symbol}${Number(amount || 0).toLocaleString()}`;
}

function createInitialStore() {
  return {
    events: [
      {
        id: 'evt-christmas-2026',
        name: 'Christmas Secret Santa 2026',
        description:
          'Annual friends gift exchange with thoughtful surprises, custom exclusions, and AI-assisted gift ideas.',
        exchangeDate: '2026-12-25',
        budget: 1000,
        currency: 'INR',
        joinCode: 'WINTER26',
        minParticipants: 4,
        organizerId: 'user-joshna',
        organizerName: 'Joshna',
        status: 'Draw Complete',
        members: [
          { id: 'user-joshna', name: 'Joshna', email: 'joshna@example.com' },
          { id: 'user-rahul', name: 'Rahul', email: 'rahul@example.com' },
          { id: 'user-priya', name: 'Priya', email: 'priya@example.com' },
          { id: 'user-ananya', name: 'Ananya', email: 'ananya@example.com' },
        ],
        exclusions: [
          { giverId: 'user-rahul', giverName: 'Rahul', receiverId: 'user-priya', receiverName: 'Priya' },
        ],
        // Phase 1 preview mapping matching the design doc example
        assignments: {
          'user-joshna': 'user-rahul',
          'user-rahul': 'user-priya',
          'user-priya': 'user-ananya',
          'user-ananya': 'user-joshna',
        },
        giftStatuses: {
          'user-joshna': 'Searching',
          'user-rahul': 'Purchased',
        },
        wishlists: {
          'user-joshna': {
            interests: ['Cozy Reads', 'Specialty Coffee', 'Stationery'],
            favouriteColour: 'Forest Green',
            favouriteFood: 'Dark Chocolate & Hazelnut',
            desiredGifts: ['Pour-over coffee dripper', 'Hardcover mystery novel', 'Scented soy candle'],
            dislikes: ['Strong floral scents', 'Novelty mugs'],
            categories: ['Books', 'Home & Cozy', 'Food & Coffee'],
            budgetPreference: '₹600–₹1000',
            wishlistUrl: '',
          },
          'user-rahul': {
            interests: ['Gaming', 'Technology', 'Books'],
            favouriteColour: 'Matte Black',
            favouriteFood: 'Salted Caramel & Cold Brew',
            desiredGifts: ['Mechanical Keyboard Keycaps', 'Gaming Mouse Pad', 'Science Fiction Book'],
            dislikes: ['Perfumes', 'Woollen sweaters'],
            categories: ['Tech & Gaming', 'Books', 'Desk Setup'],
            budgetPreference: '₹500–₹1000',
            wishlistUrl: 'https://example.com/rahul-wishlist',
          },
          'user-priya': {
            interests: ['Botanicals', 'Watercolor Art', 'Baking'],
            favouriteColour: 'Terracotta & Sage',
            favouriteFood: 'Matcha Cookies',
            desiredGifts: ['Watercolor travel tin', 'Ceramic planter', 'Silicone baking mat'],
            dislikes: ['Plastic trinkets', 'Energy drinks'],
            categories: ['Art & Craft', 'Home & Cozy', 'Kitchen'],
            budgetPreference: '₹500–₹1000',
            wishlistUrl: '',
          },
          'user-ananya': {
            interests: ['Fitness', 'Podcasts', 'Travel'],
            favouriteColour: 'Midnight Blue',
            favouriteFood: 'Trail Mix & Espresso',
            desiredGifts: ['Insulated steel bottle', 'Packing cubes', 'Wireless desk charger'],
            dislikes: ['Sugary candies', 'Perfumes'],
            categories: ['Travel & Lifestyle', 'Tech & Accessories'],
            budgetPreference: '₹700–₹1000',
            wishlistUrl: '',
          },
        },
        anonymousThreads: {
          'user-joshna->user-rahul': [
            {
              id: 'msg-1',
              senderRole: 'santa',
              text: 'Hey! Do you prefer sci-fi space operas or cyberpunk thrillers?',
              createdAt: '2026-12-15T10:20:00Z',
            },
            {
              id: 'msg-2',
              senderRole: 'recipient',
              text: 'Love cyberpunk and hard sci-fi! Bonus points if it has sleek matte cover art.',
              createdAt: '2026-12-15T11:05:00Z',
            },
          ],
        },
      },
      {
        id: 'evt-aws-hacks-2026',
        name: 'AWS Winter Hacks Team Swap',
        description:
          'Cloud builders gift exchange before demo day. Open for teammates to join and add wishlists!',
        exchangeDate: '2026-12-21',
        budget: 800,
        currency: 'INR',
        joinCode: 'AWSHACK6',
        minParticipants: 4,
        organizerId: 'user-joshna',
        organizerName: 'Joshna',
        status: 'Registration Open',
        members: [
          { id: 'user-joshna', name: 'Joshna', email: 'joshna@example.com' },
          { id: 'user-rahul', name: 'Rahul', email: 'rahul@example.com' },
          { id: 'user-ananya', name: 'Ananya', email: 'ananya@example.com' },
        ],
        exclusions: [],
        assignments: {},
        giftStatuses: {},
        wishlists: {
          'user-joshna': {
            interests: ['Cloud Architecture', 'Coffee', 'Desk Plants'],
            favouriteColour: 'Amber Gold',
            favouriteFood: 'Cinnamon Roll',
            desiredGifts: ['Mini desk succulent', 'Sticker pack', 'Stainless coffee tumbler'],
            dislikes: ['Perfumes'],
            categories: ['Tech & Desk', 'Home & Cozy'],
            budgetPreference: '₹400–₹800',
            wishlistUrl: '',
          },
        },
        anonymousThreads: {},
      },
    ],
  };
}

function loadStore() {
  try {
    const raw = localStorage.getItem(DATA_STORAGE_KEY);
    if (!raw) {
      const initial = createInitialStore();
      localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw);
  } catch {
    return createInitialStore();
  }
}

function saveStore(store) {
  localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(store));
}

export async function listMyEvents(userId) {
  const store = loadStore();
  if (!userId) return [];
  return store.events.filter((evt) => evt.members.some((m) => m.id === userId));
}

export async function getEventById(eventId) {
  const store = loadStore();
  return store.events.find((evt) => evt.id === eventId) || null;
}

export async function getEventByCode(joinCode) {
  const normalized = joinCode.trim().toUpperCase();
  const store = loadStore();
  return store.events.find((evt) => evt.joinCode.toUpperCase() === normalized) || null;
}

export async function createEvent(payload, organizer) {
  const store = loadStore();
  const normalizedCode = payload.joinCode.trim().toUpperCase();
  if (store.events.some((evt) => evt.joinCode.toUpperCase() === normalizedCode)) {
    throw new Error(`Joining code "${normalizedCode}" is already taken. Generate a new code.`);
  }

  const newEvent = {
    id: `evt-${Date.now().toString(36)}`,
    name: payload.name.trim(),
    description: payload.description.trim(),
    exchangeDate: payload.exchangeDate,
    budget: Number(payload.budget),
    currency: payload.currency || 'INR',
    joinCode: normalizedCode,
    minParticipants: Number(payload.minParticipants) || 4,
    organizerId: organizer.id,
    organizerName: organizer.name,
    status: 'Registration Open',
    members: [{ id: organizer.id, name: organizer.name, email: organizer.email }],
    exclusions: payload.exclusions || [],
    assignments: {},
    giftStatuses: {},
    wishlists: {},
    anonymousThreads: {},
  };

  store.events.unshift(newEvent);
  saveStore(store);
  return newEvent;
}

export async function joinEvent(joinCode, user) {
  const store = loadStore();
  const normalized = joinCode.trim().toUpperCase();
  const idx = store.events.findIndex((evt) => evt.joinCode.toUpperCase() === normalized);
  if (idx === -1) {
    throw new Error('No Secret Santa event found with that joining code.');
  }

  const event = store.events[idx];
  if (event.status === 'Draw Complete') {
    const alreadyMember = event.members.some((m) => m.id === user.id);
    if (!alreadyMember) {
      throw new Error('This event has already locked its Secret Santa draw.');
    }
    return event;
  }

  if (!event.members.some((m) => m.id === user.id)) {
    event.members.push({ id: user.id, name: user.name, email: user.email });
    store.events[idx] = event;
    saveStore(store);
  }
  return event;
}

export async function getWishlist(eventId, userId) {
  const event = await getEventById(eventId);
  if (!event) return null;
  return event.wishlists?.[userId] || null;
}

export async function saveWishlist(eventId, userId, wishlistData) {
  const store = loadStore();
  const idx = store.events.findIndex((evt) => evt.id === eventId);
  if (idx === -1) throw new Error('Event not found.');

  store.events[idx].wishlists = {
    ...store.events[idx].wishlists,
    [userId]: wishlistData,
  };
  saveStore(store);
  return wishlistData;
}

export async function getMyAssignment(eventId, userId) {
  const event = await getEventById(eventId);
  if (!event) return null;
  const recipientId = event.assignments?.[userId];
  if (!recipientId) {
    return {
      event,
      drawn: false,
      recipient: null,
      recipientWishlist: null,
      giftStatus: 'Searching',
    };
  }
  const recipient = event.members.find((m) => m.id === recipientId) || null;
  const recipientWishlist = event.wishlists?.[recipientId] || null;
  const giftStatus = event.giftStatuses?.[userId] || 'Searching';

  return {
    event,
    drawn: true,
    recipient,
    recipientWishlist,
    giftStatus,
  };
}

export async function updateGiftStatus(eventId, userId, status) {
  const store = loadStore();
  const idx = store.events.findIndex((evt) => evt.id === eventId);
  if (idx === -1) throw new Error('Event not found.');

  store.events[idx].giftStatuses = {
    ...store.events[idx].giftStatuses,
    [userId]: status,
  };
  saveStore(store);
  return status;
}

export async function getAnonymousThread(eventId, giverId, recipientId) {
  const event = await getEventById(eventId);
  if (!event) return [];
  const key = `${giverId}->${recipientId}`;
  return event.anonymousThreads?.[key] || [];
}

export async function sendAnonymousQuestion(eventId, giverId, recipientId, text) {
  const store = loadStore();
  const idx = store.events.findIndex((evt) => evt.id === eventId);
  if (idx === -1) throw new Error('Event not found.');

  const key = `${giverId}->${recipientId}`;
  const existing = store.events[idx].anonymousThreads?.[key] || [];
  const newMessage = {
    id: `msg-${Date.now().toString(36)}`,
    senderRole: 'santa',
    text: text.trim(),
    createdAt: new Date().toISOString(),
  };

  store.events[idx].anonymousThreads = {
    ...store.events[idx].anonymousThreads,
    [key]: [...existing, newMessage],
  };
  saveStore(store);
  return store.events[idx].anonymousThreads[key];
}

/**
 * Phase 1 Smart Recommendation Preview (Prepares exact JSON structure for Phase 5 Bedrock LLM).
 */
export async function getGiftRecommendations({
  recipientName,
  interests = [],
  wishlist = [],
  dislikes = [],
  budget = 1000,
  currency = 'INR',
  vibe = 'all',
}) {
  const maxBudget = Math.max(200, Number(budget) || 1000);
  const blockedTerms = dislikes.map((d) => d.toLowerCase().trim()).filter(Boolean);
  const interestText = [...interests, ...wishlist].join(' ').toLowerCase();

  const catalog = [
    {
      id: 'rec-desk-pad',
      gift: 'Extended Matte Desk & Gaming Mat',
      category: 'Tech & Gaming',
      vibe: 'techy',
      ratio: 0.55,
      keywords: ['gaming', 'tech', 'technology', 'keyboard', 'mouse', 'desk'],
      reason: `Elevates ${recipientName}'s desk and gaming setup while staying comfortably below budget.`,
    },
    {
      id: 'rec-scifi-book',
      gift: 'Collector Hardcover Sci-Fi Novel',
      category: 'Books',
      vibe: 'thoughtful',
      ratio: 0.65,
      keywords: ['book', 'books', 'sci-fi', 'science fiction', 'read', 'reads'],
      reason: `Directly matches ${recipientName}'s reading interests with a lasting keepsake edition.`,
    },
    {
      id: 'rec-led-light',
      gift: 'Warm USB-C Desk Monitor Light Bar',
      category: 'Tech & Desk',
      vibe: 'techy',
      ratio: 0.85,
      keywords: ['gaming', 'technology', 'tech', 'cloud', 'desk', 'setup'],
      reason: 'Reduces eye strain during late-night gaming or coding sessions.',
    },
    {
      id: 'rec-keycap-puller',
      gift: 'Custom PBT Accent Keycap & Switch Kit',
      category: 'Tech & Gaming',
      vibe: 'techy',
      ratio: 0.78,
      keywords: ['keyboard', 'mechanical', 'gaming', 'technology'],
      reason: 'A fun, personalised upgrade for mechanical keyboard enthusiasts without overspending.',
    },
    {
      id: 'rec-coffee-box',
      gift: 'Single-Origin Winter Roast & Ceramic Tumbler',
      category: 'Food & Cozy',
      vibe: 'cozy',
      ratio: 0.72,
      keywords: ['coffee', 'cold brew', 'espresso', 'baking', 'food', 'cozy'],
      reason: 'Pairs winter warmth with daily utility for coffee lovers.',
    },
    {
      id: 'rec-watercolor-set',
      gift: 'Pocket Botanical Watercolor & Brush Pen Set',
      category: 'Art & Craft',
      vibe: 'thoughtful',
      ratio: 0.68,
      keywords: ['art', 'watercolor', 'botanical', 'craft', 'plant'],
      reason: 'Compact creative kit tailored for weekend sketching and botanical art.',
    },
    {
      id: 'rec-travel-cubes',
      gift: 'Compression Travel Organizer & Cable Pouch',
      category: 'Travel & Lifestyle',
      vibe: 'budget',
      ratio: 0.62,
      keywords: ['travel', 'fitness', 'podcast', 'lifestyle'],
      reason: 'Practical everyday organizer that keeps cables and essentials tidy.',
    },
    {
      id: 'rec-candle-snack',
      gift: 'Artisanal Dark Chocolate & Winter Tin Gift Box',
      category: 'Festive Treats',
      vibe: 'cozy',
      ratio: 0.48,
      keywords: ['chocolate', 'snack', 'cozy', 'cookie', 'matcha'],
      reason: 'A classic crowd-pleasing festive treat well within the group limit.',
    },
  ];

  const scored = catalog
    .filter((item) => {
      const text = `${item.gift} ${item.category}`.toLowerCase();
      return !blockedTerms.some((term) => text.includes(term));
    })
    .filter((item) => vibe === 'all' || item.vibe === vibe)
    .map((item) => {
      const matchCount = item.keywords.reduce(
        (acc, kw) => (interestText.includes(kw) ? acc + 1 : acc),
        0
      );
      const estimated_budget = Math.min(maxBudget, Math.round((maxBudget * item.ratio) / 50) * 50);
      return {
        ...item,
        estimated_budget,
        currency,
        score: matchCount,
      };
    })
    .sort((a, b) => b.score - a.score || a.estimated_budget - b.estimated_budget);

  return {
    recipient: recipientName,
    currency,
    maxBudget,
    excludedTerms: dislikes,
    recommendations: scored.slice(0, 5),
  };
}
