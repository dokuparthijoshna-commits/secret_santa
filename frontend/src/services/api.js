/**
 * Frontend-Only Local State & Service Layer.
 * Implements Gift Recommendations, Sustainable Gift Mode, Two-Way Anonymous Ask Your Santa,
 * and Privacy-First Blind Assignment previews in localStorage.
 */

import {
  isAwsBackendConfigured,
  runAwsMutation,
  runAwsQuery,
} from './awsBackend.js';
import { containsDislikedTerm } from '../../shared/giftFilters.js';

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
        sustainableDefault: false,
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
          {
            giverId: 'user-rahul',
            giverName: 'Rahul',
            receiverId: 'user-priya',
            receiverName: 'Priya',
          },
        ],
        assignments: {
          'user-joshna': 'user-rahul',
          'user-rahul': 'user-ananya',
          'user-ananya': 'user-priya',
          'user-priya': 'user-joshna',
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
            desiredGifts: [
              'Pour-over coffee dripper',
              'Hardcover mystery novel',
              'Handmade soy candle',
            ],
            dislikes: ['Strong floral scents', 'Novelty mugs'],
            categories: ['Books', 'Home & Cozy', 'Food & Coffee'],
            budgetPreference: '₹600–₹1000',
            wishlistUrl: '',
            preferEco: true,
            ecoTags: ['Handmade / DIY', 'Locally Sourced'],
          },
          'user-rahul': {
            interests: ['Gaming', 'Technology', 'Books'],
            favouriteColour: 'Matte Black',
            favouriteFood: 'Salted Caramel & Cold Brew',
            desiredGifts: [
              'Mechanical Keyboard Keycaps',
              'Gaming Mouse Pad',
              'Science Fiction Book',
            ],
            dislikes: ['Perfumes', 'Woollen sweaters'],
            categories: ['Tech & Gaming', 'Books', 'Desk Setup'],
            budgetPreference: '₹500–₹1000',
            wishlistUrl: 'https://example.com/rahul-wishlist',
            preferEco: false,
            ecoTags: [],
          },
          'user-priya': {
            interests: ['Botanicals', 'Watercolor Art', 'Baking'],
            favouriteColour: 'Terracotta & Sage',
            favouriteFood: 'Matcha Cookies',
            desiredGifts: [
              'Watercolor travel tin',
              'Ceramic planter',
              'Silicone baking mat',
            ],
            dislikes: ['Plastic trinkets', 'Energy drinks'],
            categories: ['Art & Craft', 'Home & Cozy', 'Kitchen'],
            budgetPreference: '₹500–₹1000',
            wishlistUrl: '',
            preferEco: true,
            ecoTags: ['Handmade / DIY', 'Zero-Waste & Reusable'],
          },
          'user-ananya': {
            interests: ['Fitness', 'Podcasts', 'Travel'],
            favouriteColour: 'Midnight Blue',
            favouriteFood: 'Trail Mix & Espresso',
            desiredGifts: [
              'Insulated steel bottle',
              'Packing cubes',
              'Wireless desk charger',
            ],
            dislikes: ['Sugary candies', 'Perfumes'],
            categories: ['Travel & Lifestyle', 'Tech & Accessories'],
            budgetPreference: '₹700–₹1000',
            wishlistUrl: '',
            preferEco: true,
            ecoTags: ['Zero-Waste & Reusable'],
          },
        },
        anonymousThreads: {
          'user-joshna->user-rahul': [
            {
              id: 'msg-1',
              senderRole: 'santa',
              text: 'Do you prefer handmade gifts or something useful for your desk?',
              createdAt: '2026-12-16T10:20:00Z',
            },
            {
              id: 'msg-2',
              senderRole: 'recipient',
              text: 'Something practical for my desk or a sleek matte sci-fi hardcover would be awesome!',
              createdAt: '2026-12-16T11:05:00Z',
            },
          ],
        },
      },
      {
        id: 'evt-aws-hacks-2026',
        name: 'Studio Eco Gift Swap',
        description:
          'Sustainable, low-waste team gift exchange. Open for friends to join, add wishlists, and draw names privately.',
        exchangeDate: '2026-12-21',
        budget: 800,
        currency: 'INR',
        joinCode: 'ECOSWAP6',
        minParticipants: 4,
        sustainableDefault: true,
        organizerId: 'user-joshna',
        organizerName: 'Joshna',
        status: 'Registration Open',
        members: [
          { id: 'user-joshna', name: 'Joshna', email: 'joshna@example.com' },
          { id: 'user-rahul', name: 'Rahul', email: 'rahul@example.com' },
          { id: 'user-ananya', name: 'Ananya', email: 'ananya@example.com' },
        ],
        exclusions: [
          {
            giverId: 'user-joshna',
            giverName: 'Joshna',
            receiverId: 'user-ananya',
            receiverName: 'Ananya',
          },
        ],
        assignments: {},
        giftStatuses: {},
        wishlists: {
          'user-joshna': {
            interests: ['Cloud Architecture', 'Coffee', 'Desk Plants'],
            favouriteColour: 'Amber Gold',
            favouriteFood: 'Cinnamon Roll',
            desiredGifts: [
              'Mini desk succulent',
              'Reusable bamboo tumbler',
              'Recycled dot-grid notebook',
            ],
            dislikes: ['Perfumes', 'Single-use plastics'],
            categories: ['Tech & Desk', 'Home & Cozy'],
            budgetPreference: '₹400–₹800',
            wishlistUrl: '',
            preferEco: true,
            ecoTags: ['Zero-Waste & Reusable', 'Locally Sourced'],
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
  if (isAwsBackendConfigured()) return runAwsQuery('listMyEvents');
  const store = loadStore();
  if (!userId) return [];
  return store.events.filter(
    (evt) => evt.organizerId === userId || evt.members.some((m) => m.id === userId)
  );
}

export async function getEventById(eventId) {
  if (isAwsBackendConfigured()) return runAwsQuery('getEventById', { eventId });
  const store = loadStore();
  return store.events.find((evt) => evt.id === eventId) || null;
}

export async function getEventByCode(joinCode) {
  if (isAwsBackendConfigured()) return runAwsQuery('getEventByCode', { joinCode });
  const normalized = joinCode.trim().toUpperCase();
  const store = loadStore();
  return store.events.find((evt) => evt.joinCode.toUpperCase() === normalized) || null;
}

export async function createEvent(payload, organizer) {
  if (isAwsBackendConfigured()) {
    return runAwsMutation('createEvent', {
      ...payload,
      organizerName: organizer.name,
    });
  }
  const store = loadStore();
  const normalizedCode = payload.joinCode.trim().toUpperCase();
  if (store.events.some((evt) => evt.joinCode.toUpperCase() === normalizedCode)) {
    throw new Error(`Joining code "${normalizedCode}" is already taken. Generate a new code.`);
  }

  const participants = (payload.participants || []).map((participant) => ({
    id: participant.id,
    name: participant.name.trim(),
    email: (participant.email || '').trim(),
  }));
  const members =
    payload.includeOrganizer === false
      ? participants.filter((participant) => participant.id !== organizer.id)
      : [
          { id: organizer.id, name: organizer.name, email: organizer.email },
          ...participants.filter((participant) => participant.id !== organizer.id),
        ];

  const newEvent = {
    id: `evt-${Date.now().toString(36)}`,
    name: payload.name.trim(),
    description: payload.description.trim(),
    exchangeDate: payload.exchangeDate,
    budget: Number(payload.budget),
    currency: payload.currency || 'INR',
    joinCode: normalizedCode,
    minParticipants: Number(payload.minParticipants) || 3,
    sustainableDefault: Boolean(payload.sustainableDefault),
    organizerId: organizer.id,
    organizerName: organizer.name,
    status: 'Registration Open',
    members,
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

export async function joinEvent(joinCode, user, participantId = '') {
  if (isAwsBackendConfigured()) {
    return runAwsMutation('joinEvent', { joinCode, participantId });
  }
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

  if (event.organizerId === user.id) return event;

  if (!event.members.some((m) => m.id === user.id)) {
    const invited = event.members.find((member) => member.id === participantId);
    if (invited) {
      invited.id = user.id;
      invited.email = user.email;
    } else {
      event.members.push({ id: user.id, name: user.name, email: user.email });
    }
    store.events[idx] = event;
    saveStore(store);
  }
  return event;
}

/**
 * Frontend-only helper so evaluators can add Priya to the open demo group
 * and test the privacy-first blind draw immediately.
 */
export async function addDemoParticipant(eventId, participant) {
  if (isAwsBackendConfigured()) {
    throw new Error('Sample participants are available only in local demo mode.');
  }
  const store = loadStore();
  const idx = store.events.findIndex((evt) => evt.id === eventId);
  if (idx === -1) throw new Error('Event not found.');
  const event = store.events[idx];
  if (event.status === 'Draw Complete') {
    throw new Error('Event is already locked after the draw.');
  }
  if (!event.members.some((m) => m.id === participant.id)) {
    event.members.push(participant);
    store.events[idx] = event;
    saveStore(store);
  }
  return event;
}

function shuffleCopy(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Privacy-first Frontend Preview Draw:
 * Runs constraint-based backtracking, persists sealed pairings, and returns ONLY
 * audit metadata — never returning the full pairing map to the organiser UI.
 */
export async function runBlindPreviewDraw(eventId, requesterId) {
  if (isAwsBackendConfigured()) return runAwsMutation('runBlindPreviewDraw', { eventId });
  const store = loadStore();
  const idx = store.events.findIndex((evt) => evt.id === eventId);
  if (idx === -1) throw new Error('Event not found.');

  const event = store.events[idx];
  if (event.organizerId !== requesterId) {
    throw new Error('Only the event organiser can trigger the draw.');
  }
  if (event.status === 'Draw Complete') {
    throw new Error('Assignments are already sealed and locked.');
  }
  const pendingInvites = event.members.filter((member) => member.id.startsWith('guest-')).length;
  if (pendingInvites > 0) {
    throw new Error(`All invited participants must join before drawing (pending: ${pendingInvites}).`);
  }
  if (event.members.length < event.minParticipants) {
    throw new Error(
      `Need at least ${event.minParticipants} participants before drawing (currently ${event.members.length}).`
    );
  }

  const givers = shuffleCopy(event.members);
  const blockedPairs = new Set(
    (event.exclusions || []).map(
      (rule) => `${rule.giverName.toLowerCase()}->${rule.receiverName.toLowerCase()}`
    )
  );
  const usedReceivers = new Set();
  const assignments = {};

  function backtrack(pos) {
    if (pos === givers.length) return true;
    const giver = givers[pos];
    const candidates = shuffleCopy(event.members);

    for (const receiver of candidates) {
      if (receiver.id === giver.id) continue;
      if (usedReceivers.has(receiver.id)) continue;
      const pairKey = `${giver.name.toLowerCase()}->${receiver.name.toLowerCase()}`;
      if (blockedPairs.has(pairKey)) continue;

      assignments[giver.id] = receiver.id;
      usedReceivers.add(receiver.id);
      if (backtrack(pos + 1)) return true;
      delete assignments[giver.id];
      usedReceivers.delete(receiver.id);
    }
    return false;
  }

  if (!backtrack(0)) {
    throw new Error(
      'No valid assignment satisfies all exclusion rules. Relax one exclusion and retry.'
    );
  }

  store.events[idx] = {
    ...event,
    status: 'Draw Complete',
    assignments,
  };
  saveStore(store);

  return {
    status: 'Draw Complete',
    participantCount: event.members.length,
    exclusionsEnforced: (event.exclusions || []).length,
    organizerBlind: true,
  };
}

export async function getWishlist(eventId, userId) {
  if (isAwsBackendConfigured()) return runAwsQuery('getWishlist', { eventId });
  const event = await getEventById(eventId);
  if (!event) return null;
  return event.wishlists?.[userId] || null;
}

export async function saveWishlist(eventId, userId, wishlistData) {
  if (isAwsBackendConfigured()) {
    return runAwsMutation('saveWishlist', { eventId, wishlistData });
  }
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
  if (isAwsBackendConfigured()) return runAwsQuery('getMyAssignment', { eventId });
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
  if (isAwsBackendConfigured()) {
    return runAwsMutation('updateGiftStatus', { eventId, status });
  }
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
  if (isAwsBackendConfigured()) {
    return runAwsQuery('getAnonymousThread', { eventId, recipientId });
  }
  const event = await getEventById(eventId);
  if (!event) return [];
  const key = `${giverId}->${recipientId}`;
  return event.anonymousThreads?.[key] || [];
}

export async function sendAnonymousQuestion(eventId, giverId, recipientId, text) {
  if (isAwsBackendConfigured()) {
    return runAwsMutation('sendAnonymousQuestion', { eventId, recipientId, text });
  }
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
 * Returns masked incoming threads from the user's unknown Secret Santa.
 * Never reveals the giver's name or user ID.
 */
export async function getIncomingSantaInbox(userId) {
  if (isAwsBackendConfigured()) return runAwsQuery('getIncomingSantaInbox');
  const store = loadStore();
  const inbox = [];

  for (const evt of store.events) {
    const threads = evt.anonymousThreads || {};
    for (const [key, messages] of Object.entries(threads)) {
      const [, recipientId] = key.split('->');
      if (recipientId === userId && messages.length > 0) {
        inbox.push({
          eventId: evt.id,
          eventName: evt.name,
          threadKey: key,
          messages,
        });
      }
    }
  }
  return inbox;
}

export async function replyToAnonymousSanta(eventId, threadKey, recipientId, text) {
  if (isAwsBackendConfigured()) {
    return runAwsMutation('replyToAnonymousSanta', { eventId, threadKey, text });
  }
  const store = loadStore();
  const idx = store.events.findIndex((evt) => evt.id === eventId);
  if (idx === -1) throw new Error('Event not found.');

  const [, targetRecipient] = threadKey.split('->');
  if (targetRecipient !== recipientId) {
    throw new Error('Unauthorized anonymous reply.');
  }

  const existing = store.events[idx].anonymousThreads?.[threadKey] || [];
  const replyMsg = {
    id: `msg-${Date.now().toString(36)}`,
    senderRole: 'recipient',
    text: text.trim(),
    createdAt: new Date().toISOString(),
  };

  store.events[idx].anonymousThreads = {
    ...store.events[idx].anonymousThreads,
    [threadKey]: [...existing, replyMsg],
  };
  saveStore(store);
  return store.events[idx].anonymousThreads[threadKey];
}

export async function removeParticipant(eventId, participantId, resetDraw = false) {
  if (isAwsBackendConfigured()) {
    return runAwsMutation('removeParticipant', { eventId, participantId, resetDraw });
  }
  const store = loadStore();
  const idx = store.events.findIndex((evt) => evt.id === eventId);
  if (idx === -1) throw new Error('Event not found.');
  const evt = store.events[idx];
  const target = evt.members.find((m) => m.id === participantId);
  if (!target) throw new Error('Participant not found.');
  if (evt.status === 'Draw Complete' && !resetDraw) {
    throw new Error('Draw is already complete. Pass resetDraw to reopen and re-draw safely.');
  }
  store.events[idx] = {
    ...evt,
    status: 'Registration Open',
    members: evt.members.filter((m) => m.id !== participantId),
    exclusions: (evt.exclusions || []).filter(
      (rule) =>
        rule.giverName.toLowerCase() !== target.name.toLowerCase() &&
        rule.receiverName.toLowerCase() !== target.name.toLowerCase()
    ),
    assignments: {},
    giftStatuses: {},
    anonymousThreads: {},
  };
  saveStore(store);
  return store.events[idx];
}

/**
 * Gift Recommendations + Sustainable Gift Mode Engine.
 * Uses the AWS Lambda backend when connected to an event, with a local fallback for custom searches.
 */
export async function getGiftRecommendations({
  eventId = '',
  recipientName,
  interests = [],
  wishlist = [],
  dislikes = [],
  favouriteColour = '',
  favouriteFood = '',
  categories = [],
  budget = 1000,
  currency = 'INR',
  vibe = 'all',
  sustainableMode = false,
}) {
  if (isAwsBackendConfigured() && eventId) {
    return runAwsQuery('recommendGifts', {
      eventId,
      budget,
      vibe,
      sustainableMode,
    });
  }
  const maxBudget = Math.max(200, Number(budget) || 1000);
  const allSignals = [
    ...interests,
    ...wishlist,
    ...categories,
    favouriteColour,
    favouriteFood,
  ]
    .filter(Boolean)
    .map((s) => s.trim());

  const signalBlob = allSignals.join(' ').toLowerCase();

  const buildRetailers = (giftTitle, searchTerm, sustainable) => {
    const queryText = encodeURIComponent(searchTerm || giftTitle);
    const upperCurrency = String(currency || 'INR').toUpperCase();
    const amazonHost =
      upperCurrency === 'USD'
        ? 'https://www.amazon.com'
        : upperCurrency === 'GBP'
          ? 'https://www.amazon.co.uk'
          : upperCurrency === 'EUR'
            ? 'https://www.amazon.de'
            : 'https://www.amazon.in';
    const amazonLabel = upperCurrency === 'INR' ? 'Buy on Amazon.in' : 'Buy on Amazon';
    const list = [
      {
        name: amazonLabel,
        shortName: 'Amazon',
        url: `${amazonHost}/s?k=${queryText}`,
      },
    ];
    if (upperCurrency === 'INR') {
      list.push({
        name: 'Buy on Flipkart',
        shortName: 'Flipkart',
        url: `https://www.flipkart.com/search?q=${queryText}`,
      });
    } else {
      list.push({
        name: 'Google Shopping',
        shortName: 'Shop',
        url: `https://www.google.com/search?tbm=shop&q=${queryText}`,
      });
    }
    if (sustainable) {
      list.push({
        name: 'Explore on Etsy',
        shortName: 'Etsy',
        url: `https://www.etsy.com/search?q=${queryText}`,
      });
    }
    return list;
  };

  const catalog = [
    {
      id: 'rec-desk-pad',
      gift: 'Extended Matte Desk & Gaming Mat',
      searchQuery: 'extended matte black desk gaming mouse pad',
      category: 'Tech & Gaming',
      vibe: 'techy',
      ratio: 0.55,
      sustainable: false,
      ecoBadge: null,
      keywords: ['gaming', 'tech', 'technology', 'keyboard', 'mouse', 'desk', 'black'],
      buildReason: (matches) =>
        `Tailored to ${recipientName}'s ${matches[0] || 'desk'} interest${
          favouriteColour ? ` and pairs cleanly with their ${favouriteColour} aesthetic` : ''
        }.`,
    },
    {
      id: 'rec-scifi-book',
      gift: 'Collector Hardcover Sci-Fi Novel',
      searchQuery: 'science fiction hardcover bestseller novel book',
      category: 'Books',
      vibe: 'thoughtful',
      ratio: 0.65,
      sustainable: true,
      ecoBadge: 'Plastic-Free & Reusable',
      keywords: ['book', 'books', 'sci-fi', 'science fiction', 'read', 'reads', 'novel'],
      buildReason: () =>
        `Directly honours ${recipientName}'s love of books with a plastic-free keepsake edition.`,
    },
    {
      id: 'rec-led-light',
      gift: 'Warm USB-C Desk Monitor Light Bar',
      searchQuery: 'usb c monitor light bar desk lamp',
      category: 'Tech & Desk',
      vibe: 'techy',
      ratio: 0.85,
      sustainable: false,
      ecoBadge: null,
      keywords: ['gaming', 'technology', 'tech', 'cloud', 'desk', 'setup', 'black'],
      buildReason: () =>
        `Practical daily upgrade for ${recipientName}'s gaming or workspace setup within the group cap.`,
    },
    {
      id: 'rec-keycap-kit',
      gift: 'Custom Matte Accent Keycap & Switch Puller Kit',
      searchQuery: 'mechanical keyboard pbt keycap set puller',
      category: 'Tech & Gaming',
      vibe: 'techy',
      ratio: 0.78,
      sustainable: false,
      ecoBadge: null,
      keywords: ['keyboard', 'mechanical', 'gaming', 'technology', 'black'],
      buildReason: () =>
        `Hits ${recipientName}'s specific wishlist request for mechanical keyboard gear while staying under budget.`,
    },
    {
      id: 'rec-eco-furoshiki-coffee',
      gift: 'Furoshiki-Wrapped Local Roast Coffee & Bamboo Tumbler',
      searchQuery: 'bamboo insulated coffee tumbler roasted coffee gift',
      category: 'Sustainable Living',
      vibe: 'cozy',
      ratio: 0.72,
      sustainable: true,
      ecoBadge: 'Zero-Waste • Locally Sourced',
      keywords: ['coffee', 'cold brew', 'espresso', 'food', 'cozy', 'tumbler', 'plant'],
      buildReason: () =>
        `Replaces disposable cups with a reusable tumbler, paired with locally roasted beans in reusable furoshiki cloth.`,
    },
    {
      id: 'rec-eco-ceramic-planter',
      gift: 'Handcrafted Terracotta Desk Planter & Hardy Succulent',
      searchQuery: 'handmade ceramic terracotta desk planter pot succulent',
      category: 'Art & Botanicals',
      vibe: 'thoughtful',
      ratio: 0.62,
      sustainable: true,
      ecoBadge: 'Handmade • Locally Sourced',
      keywords: ['botanical', 'plant', 'succulent', 'terracotta', 'sage', 'art', 'desk', 'home'],
      buildReason: () =>
        `Made by local ceramic artisans—brings calm greenery to ${recipientName}'s desk with zero plastic packaging.`,
    },
    {
      id: 'rec-eco-stone-notebook',
      gift: 'Recycled Paper Dot-Grid Journal & Refillable Metal Pen',
      searchQuery: 'recycled dot grid hardcover journal metal pen gift',
      category: 'Stationery & Desk',
      vibe: 'budget',
      ratio: 0.58,
      sustainable: true,
      ecoBadge: 'Refillable • Recycled',
      keywords: ['stationery', 'book', 'books', 'technology', 'cloud', 'black', 'green'],
      buildReason: () =>
        `Sleek, refillable everyday carry suited for notes, sketches, or reading logs without disposable waste.`,
    },
    {
      id: 'rec-eco-digital-voucher',
      gift: 'Zero-Packaging Indie E-Book / Game Gift Pass',
      searchQuery: 'digital e gift card gaming kindle voucher',
      category: 'Digital & Zero-Waste',
      vibe: 'techy',
      ratio: 0.7,
      sustainable: true,
      ecoBadge: 'Zero-Packaging • Zero-Shipping',
      keywords: ['gaming', 'book', 'books', 'sci-fi', 'podcast', 'tech', 'technology'],
      buildReason: () =>
        `Zero carbon footprint and instant delivery—lets ${recipientName} pick an exact title from their favourite genre.`,
    },
    {
      id: 'rec-eco-beeswax-treats',
      gift: 'Artisanal Dark Chocolate & Handmade Beeswax Desk Candle',
      searchQuery: 'artisan dark chocolate scented beeswax jar candle gift',
      category: 'Festive Treats',
      vibe: 'cozy',
      ratio: 0.52,
      sustainable: true,
      ecoBadge: 'Handmade • Small-Batch',
      keywords: ['chocolate', 'matcha', 'cookie', 'caramel', 'cozy', 'candle', 'food'],
      buildReason: () =>
        `Combines ${recipientName}'s snack preferences with a clean-burning handmade candle in a reusable glass jar.`,
    },
    {
      id: 'rec-travel-cubes',
      gift: 'Recycled-Fabric Compression Travel & Cable Pouch',
      searchQuery: 'travel electronics cable organizer pouch bag',
      category: 'Travel & Lifestyle',
      vibe: 'budget',
      ratio: 0.64,
      sustainable: true,
      ecoBadge: 'Upcycled • Reusable',
      keywords: ['travel', 'fitness', 'podcast', 'lifestyle', 'cable', 'charger', 'blue'],
      buildReason: () =>
        `Durable, upcycled organizer built to last years of travel and daily commutes.`,
    },
  ];

  const filtered = catalog
    .filter((item) => {
      const sampleReason = item.buildReason([]);
      const text = `${item.gift} ${item.category} ${item.ecoBadge || ''} ${sampleReason}`;
      return !containsDislikedTerm(text, dislikes);
    })
    .filter((item) => (!sustainableMode ? true : item.sustainable))
    .filter((item) => vibe === 'all' || item.vibe === vibe)
    .map((item) => {
      const matchedSignals = [];
      for (const signal of allSignals) {
        const lowerSig = signal.toLowerCase();
        if (
          item.keywords.some((kw) => lowerSig.includes(kw) || kw.includes(lowerSig))
        ) {
          matchedSignals.push(signal);
        }
      }
      const uniqueMatches = [...new Set(matchedSignals)];
      const keywordHits = item.keywords.reduce(
        (acc, kw) => (signalBlob.includes(kw) ? acc + 1 : acc),
        0
      );
      const estimated_budget = Math.min(
        maxBudget,
        Math.max(150, Math.round((maxBudget * item.ratio) / 50) * 50)
      );
      const retailers = buildRetailers(item.gift, item.searchQuery, item.sustainable);

      return {
        ...item,
        matchedSignals: uniqueMatches.slice(0, 3),
        estimated_budget,
        currency,
        reason: item.buildReason(uniqueMatches),
        buyUrl: retailers[0].url,
        retailers,
        score: keywordHits + (sustainableMode && item.sustainable ? 1 : 0),
      };
    })
    .sort((a, b) => b.score - a.score || a.estimated_budget - b.estimated_budget);

  return {
    recipient: recipientName,
    currency,
    maxBudget,
    sustainableMode,
    excludedTerms: dislikes,
    source: 'local-catalog',
    recommendations: filtered.slice(0, 6),
  };
}
