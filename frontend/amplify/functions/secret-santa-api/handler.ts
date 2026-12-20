import { createHash, randomInt, randomUUID } from 'node:crypto';
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  TransactWriteCommand,
} from '@aws-sdk/lib-dynamodb';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import type { Schema } from '../../data/resource';
import { containsDislikedTerm } from '../../../shared/giftFilters.js';

type EventRecord = {
  id: string;
  name: string;
  description: string;
  exchangeDate: string;
  budget: number;
  currency: string;
  joinCode: string;
  minParticipants: number;
  sustainableDefault: boolean;
  organizerId: string;
  organizerName: string;
  status: string;
  members: Array<{ id: string; name: string; email?: string }>;
  exclusions: Array<{
    giverId: string;
    giverName: string;
    receiverId: string;
    receiverName: string;
  }>;
  assignments: Record<string, string>;
  giftStatuses: Record<string, string>;
  wishlists: Record<string, Record<string, unknown>>;
  anonymousThreads: Record<string, Array<{
    id: string;
    senderRole: 'santa' | 'recipient';
    text: string;
    createdAt: string;
  }>>;
  [key: string]: unknown;
};

type Input = Record<string, unknown>;
type Member = EventRecord['members'][number];

function getTableName() {
  const name = process.env.EVENT_TABLE_NAME;
  if (!name) throw new Error('EVENT_TABLE_NAME is not configured.');
  return name;
}

let cachedDb: DynamoDBDocumentClient | null = null;
function getDb() {
  if (!cachedDb) {
    const endpoint = process.env.AWS_ENDPOINT_URL;
    cachedDb = DynamoDBDocumentClient.from(
      new DynamoDBClient(endpoint ? { endpoint } : {})
    );
  }
  return cachedDb;
}

function requireActor(identity: unknown) {
  const actorId = asInput(identity).sub;
  if (typeof actorId !== 'string' || !actorId) {
    throw new Error('Sign in is required for this operation.');
  }
  return actorId;
}

function asInput(value: unknown): Input {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return value as Input;
}

function eventKey(eventId: string) {
  return { pk: `EVENT#${eventId}`, sk: 'META' };
}

async function loadEvent(eventId: string) {
  const result = await getDb().send(new GetCommand({
    TableName: getTableName(),
    Key: eventKey(eventId),
    ConsistentRead: true,
  }));
  if (!result.Item) throw new Error('Secret Santa event not found.');
  return result.Item as { event: EventRecord; version: number };
}

async function saveEvent(event: EventRecord, version: number) {
  await getDb().send(new PutCommand({
    TableName: getTableName(),
    Item: {
      ...eventKey(event.id),
      eventId: event.id,
      event,
      version: version + 1,
    },
    ConditionExpression: '#version = :version',
    ExpressionAttributeNames: { '#version': 'version' },
    ExpressionAttributeValues: { ':version': version },
  }));
}

async function addUserEventIndex(actorId: string, eventId: string) {
  await getDb().send(new PutCommand({
    TableName: getTableName(),
    Item: {
      pk: `USER#${actorId}`,
      sk: `EVENT#${eventId}`,
      eventId,
    },
  }));
}

async function saveEventAndIndex(event: EventRecord, version: number, actorId: string) {
  await getDb().send(new TransactWriteCommand({
    TransactItems: [
      {
        Put: {
          TableName: getTableName(),
          Item: {
            ...eventKey(event.id),
            eventId: event.id,
            event,
            version: version + 1,
          },
          ConditionExpression: '#version = :version',
          ExpressionAttributeNames: { '#version': 'version' },
          ExpressionAttributeValues: { ':version': version },
        },
      },
      {
        Put: {
          TableName: getTableName(),
          Item: { pk: `USER#${actorId}`, sk: `EVENT#${event.id}`, eventId: event.id },
        },
      },
    ],
  }));
}

async function listActorEvents(actorId: string) {
  const rows = [];
  let lastEvaluatedKey: Record<string, unknown> | undefined;
  do {
    const indexed = await getDb().send(new QueryCommand({
      TableName: getTableName(),
      KeyConditionExpression: 'pk = :pk AND begins_with(sk, :prefix)',
      ExpressionAttributeValues: {
        ':pk': `USER#${actorId}`,
        ':prefix': 'EVENT#',
      },
      ExclusiveStartKey: lastEvaluatedKey,
    }));
    rows.push(...(indexed.Items || []));
    lastEvaluatedKey = indexed.LastEvaluatedKey;
  } while (lastEvaluatedKey);
  const results = await Promise.all(
    rows.map((row) => loadEvent(String(row.eventId)).then((result) => result.event))
  );
  return results;
}

async function findEventByCode(code: string) {
  const normalized = code.trim().toUpperCase();
  const result = await getDb().send(new GetCommand({
    TableName: getTableName(),
    Key: { pk: `CODE#${normalized}`, sk: 'META' },
    ConsistentRead: true,
  }));
  if (!result.Item?.eventId) return null;
  return (await loadEvent(String(result.Item.eventId))).event;
}

function safeEvent(event: EventRecord) {
  const { assignments, giftStatuses, anonymousThreads, wishlists, members, ...publicEvent } = event;
  return {
    ...publicEvent,
    members: members.map(({ id, name }) => ({ id, name })),
    wishlists: Object.fromEntries(Object.keys(wishlists || {}).map((id) => [id, true])),
  };
}

function assertEventAccess(event: EventRecord, actorId: string) {
  if (event.organizerId !== actorId && !event.members.some((member) => member.id === actorId)) {
    throw new Error('You are not a participant in this Secret Santa event.');
  }
}

function assertMember(event: EventRecord, actorId: string) {
  if (!event.members.some((member) => member.id === actorId)) {
    throw new Error('You are not a participant in this Secret Santa event.');
  }
}

function shuffle<T>(values: T[]): T[] {
  const copy = [...values];
  for (let index = copy.length - 1; index > 0; index--) {
    const swapWith = randomInt(0, index + 1);
    [copy[index], copy[swapWith]] = [copy[swapWith], copy[index]];
  }
  return copy;
}

export function validateBedrockRecommendations(
  rawText: string,
  options: {
    maxBudget: number;
    currency: string;
    dislikes: string[];
    sustainableMode: boolean;
    buildRetailers: (giftTitle: string, searchTerm: string, sustainable: boolean) => Array<{ name: string; shortName: string; url: string }>;
  }
) {
  const jsonStart = rawText.indexOf('{');
  const jsonEnd = rawText.lastIndexOf('}');
  if (jsonStart === -1 || jsonEnd <= jsonStart) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText.slice(jsonStart, jsonEnd + 1));
  } catch {
    return null;
  }

  const list = Array.isArray((parsed as { recommendations?: unknown })?.recommendations)
    ? (parsed as { recommendations: Array<Record<string, unknown>> }).recommendations
    : [];
  if (list.length === 0) return null;

  const validated = list
    .map((item, idx) => {
      const gift = String(item.gift || '').trim();
      const reason = String(item.reason || '').trim();
      const category = String(item.category || 'AI Curated Gift').trim();
      const vibe = String(item.vibe || 'thoughtful').trim();
      const ecoBadge = item.ecoBadge ? String(item.ecoBadge).trim() : null;
      const sustainable = Boolean(item.sustainable || ecoBadge);
      const rawBudget = Number(item.estimated_budget);
      const estimated_budget = Number.isFinite(rawBudget) && rawBudget > 0
        ? Math.min(options.maxBudget, Math.max(150, Math.round(rawBudget)))
        : Math.min(options.maxBudget, Math.max(150, Math.round(options.maxBudget * 0.7)));
      if (!gift || !reason) return null;
      if (options.sustainableMode && !sustainable) return null;
      if (containsDislikedTerm(`${gift} ${category} ${ecoBadge || ''} ${reason}`, options.dislikes)) {
        return null;
      }
      const retailers = options.buildRetailers(gift, String(item.searchQuery || gift), sustainable);
      return {
        id: `bedrock-${idx + 1}-${gift.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}`,
        gift,
        category,
        vibe,
        estimated_budget,
        currency: options.currency,
        reason,
        sustainable,
        ecoBadge: sustainable ? ecoBadge || 'Eco-Conscious Pick' : null,
        matchedSignals: Array.isArray(item.matchedSignals)
          ? item.matchedSignals.map(String).slice(0, 3)
          : [],
        buyUrl: retailers[0]?.url || '',
        retailers,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

  return validated.length > 0 ? validated.slice(0, 6) : null;
}

async function tryGenerateWithBedrock(params: {
  recipientName: string;
  interests: string[];
  wishlist: string[];
  dislikes: string[];
  favouriteColour: string;
  favouriteFood: string;
  categories: string[];
  maxBudget: number;
  currency: string;
  vibe: string;
  sustainableMode: boolean;
  buildRetailers: (giftTitle: string, searchTerm: string, sustainable: boolean) => Array<{ name: string; shortName: string; url: string }>;
}) {
  const modelId = process.env.BEDROCK_MODEL_ID?.trim();
  if (!modelId || process.env.AWS_ENDPOINT_URL) {
    return null;
  }
  try {
    const moduleName = '@aws-sdk/client-bedrock-runtime';
    const bedrockModule = (await import(moduleName)) as {
      BedrockRuntimeClient: new (config: { region?: string }) => {
        send: (command: unknown) => Promise<{ body?: Uint8Array }>;
      };
      InvokeModelCommand: new (input: {
        modelId: string;
        contentType: string;
        accept: string;
        body: string;
      }) => unknown;
    };

    const client = new bedrockModule.BedrockRuntimeClient({
      region: process.env.AWS_REGION || 'ap-south-1',
    });

    const prompt = [
      'You are a Secret Santa gift recommendation assistant.',
      'Return ONLY valid JSON of the form {"recommendations":[{gift,category,vibe,estimated_budget,reason,sustainable,ecoBadge,matchedSignals,searchQuery}]}.',
      'Recommend 5 thoughtful, practical gifts.',
      `Recipient: ${params.recipientName}`,
      `Interests: ${params.interests.join(', ') || 'General'}`,
      `Wishlist: ${params.wishlist.join(', ') || 'None specified'}`,
      `Favourite colour: ${params.favouriteColour || 'Any'}`,
      `Favourite food: ${params.favouriteFood || 'Any'}`,
      `Categories: ${params.categories.join(', ') || 'Any'}`,
      `Dislikes (STRICTLY AVOID): ${params.dislikes.join(', ') || 'None'}`,
      `Max budget: ${params.currency} ${params.maxBudget}`,
      `Style vibe: ${params.vibe}`,
      `Sustainable mode only: ${params.sustainableMode ? 'YES (every gift must be handmade, reusable, local, or zero-waste)' : 'NO'}`,
      'Rules: Never recommend disliked items. Keep estimated_budget <= max budget. Prices are illustrative estimates.',
    ].join('\n');

    const command = new bedrockModule.InvokeModelCommand({
      modelId,
      contentType: 'application/json',
      accept: 'application/json',
      body: JSON.stringify({
        anthropic_version: 'bedrock-2023-05-31',
        max_tokens: 900,
        temperature: 0.4,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    const response = await client.send(command);
    if (!response.body) return null;
    const decoded = JSON.parse(Buffer.from(response.body).toString('utf8')) as {
      content?: Array<{ text?: string }>;
      outputText?: string;
    };
    const rawText = decoded.content?.[0]?.text || decoded.outputText || '';
    return validateBedrockRecommendations(rawText, {
      maxBudget: params.maxBudget,
      currency: params.currency,
      dislikes: params.dislikes,
      sustainableMode: params.sustainableMode,
      buildRetailers: params.buildRetailers,
    });
  } catch (error) {
    console.warn('Bedrock recommendation unavailable; falling back to local catalog.', error);
    return null;
  }
}

function getThreadKey(giverId: string, recipientId: string) {
  return `${giverId}->${recipientId}`;
}

function getPublicThreadKey(threadKey: string) {
  return createHash('sha256').update(threadKey).digest('hex');
}

function validateMessage(value: unknown) {
  const message = typeof value === 'string' ? value.trim() : '';
  if (!message || message.length > 2000) {
    throw new Error('Messages must be between 1 and 2,000 characters.');
  }
  return message;
}

export async function execute(action: string, input: Input, actorId: string, claims: Record<string, unknown>) {
  switch (action) {
    case 'listMyEvents': {
      const events = await listActorEvents(actorId);
      return events.map(safeEvent);
    }

    case 'getEventById': {
      const eventId = String(input.eventId || '');
      const { event } = await loadEvent(eventId);
      assertEventAccess(event, actorId);
      return safeEvent(event);
    }

    case 'getEventByCode': {
      const event = await findEventByCode(String(input.joinCode || ''));
      if (!event) return null;
      return safeEvent(event);
    }

    case 'createEvent': {
      const name = String(input.name || '').trim();
      const joinCode = String(input.joinCode || '').trim().toUpperCase();
      const membersInput = Array.isArray(input.participants) ? input.participants : [];
      const includeOrganizer = input.includeOrganizer !== false;
      const actorName = String(claims.name || claims.given_name || input.organizerName || 'Organizer');
      const actorEmail = String(claims.email || '');
      if (!name || name.length > 120 || !/^[A-Z0-9-]{4,32}$/.test(joinCode)) {
        throw new Error('Enter an event name and valid invite code.');
      }
      if (String(input.description || '').length > 2000) {
        throw new Error('Event description must be 2,000 characters or fewer.');
      }
      if (membersInput.length > 50) throw new Error('A Secret Santa group can have at most 50 participants.');
      if (await findEventByCode(joinCode)) {
        throw new Error(`Joining code "${joinCode}" is already taken. Generate a new code.`);
      }
      const participants = membersInput.map((value) => {
        const participant = asInput(value);
        const participantName = String(participant.name || '').trim();
        if (!participantName) throw new Error('Every participant needs a name.');
        return {
          id: String(participant.id || randomUUID()),
          name: participantName,
          email: String(participant.email || '').trim().toLowerCase(),
        };
      });
      const eventId = `evt-${randomUUID()}`;
      const members = includeOrganizer
        ? [{ id: actorId, name: actorName, email: actorEmail }, ...participants]
        : participants;
      if (members.length < 3) throw new Error('A Secret Santa draw needs at least three participants.');
      if (members.length > 50) throw new Error('A Secret Santa group can have at most 50 participants.');
      const uniqueNames = new Set(members.map((member) => member.name.toLowerCase()));
      const uniqueIds = new Set(members.map((member) => member.id));
      if (uniqueNames.size !== members.length || uniqueIds.size !== members.length) {
        throw new Error('Each participant must have a unique name and participant ID.');
      }
      if (
        participants.some(
          (participant) =>
            participant.email &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(participant.email)
        )
      ) {
        throw new Error('Enter a valid email address for each participant or leave it blank.');
      }
      const minimum = Number(input.minParticipants) || 3;
      if (!Number.isInteger(minimum) || minimum < 3 || minimum > 50) {
        throw new Error('Minimum participants must be between 3 and 50.');
      }
      const budget = Number(input.budget);
      if (!Number.isFinite(budget) || budget <= 0) throw new Error('Enter a valid gift budget.');
      const exchangeDate = String(input.exchangeDate || '');
      const parsedExchangeDate = new Date(`${exchangeDate}T00:00:00Z`);
      const validExchangeDate =
        /^\d{4}-\d{2}-\d{2}$/.test(exchangeDate) &&
        Number.isFinite(parsedExchangeDate.getTime()) &&
        parsedExchangeDate.toISOString().slice(0, 10) === exchangeDate;
      if (!validExchangeDate) throw new Error('Choose a valid exchange date.');
      const currency = String(input.currency || 'INR');
      if (!new Set(['INR', 'USD', 'EUR', 'GBP']).has(currency)) {
        throw new Error('Choose a supported currency.');
      }
      const participantNames = new Set(members.map((member) => member.name.toLowerCase()));
      const exclusions: EventRecord['exclusions'] = Array.isArray(input.exclusions)
        ? input.exclusions.map((value) => {
            const rule = asInput(value);
            return {
              giverId: String(rule.giverId || ''),
              giverName: String(rule.giverName || '').trim(),
              receiverId: String(rule.receiverId || ''),
              receiverName: String(rule.receiverName || '').trim(),
            };
          })
        : [];
      for (const rule of exclusions) {
        if (
          !participantNames.has(rule.giverName.toLowerCase()) ||
          !participantNames.has(rule.receiverName.toLowerCase()) ||
          rule.giverName.toLowerCase() === rule.receiverName.toLowerCase()
        ) {
          throw new Error('Every restriction must refer to two different participants in this event.');
        }
      }
      const event: EventRecord = {
        id: eventId,
        name,
        description: String(input.description || '').trim(),
        exchangeDate,
        budget,
        currency,
        joinCode,
        minParticipants: minimum,
        sustainableDefault: Boolean(input.sustainableDefault),
        organizerId: actorId,
        organizerName: actorName,
        status: 'Registration Open',
        members,
        exclusions,
        assignments: {},
        giftStatuses: {},
        wishlists: {},
        anonymousThreads: {},
      };
      await getDb().send(new TransactWriteCommand({
        TransactItems: [
          {
            Put: {
              TableName: getTableName(),
              Item: {
                ...eventKey(eventId),
                eventId,
                event,
                version: 1,
              },
              ConditionExpression: 'attribute_not_exists(pk)',
            },
          },
          {
            Put: {
              TableName: getTableName(),
              Item: { pk: `CODE#${joinCode}`, sk: 'META', eventId },
              ConditionExpression: 'attribute_not_exists(pk)',
            },
          },
          {
            Put: {
              TableName: getTableName(),
              Item: { pk: `USER#${actorId}`, sk: `EVENT#${eventId}`, eventId },
            },
          },
        ],
      }));
      return safeEvent(event);
    }

    case 'joinEvent': {
      const code = String(input.joinCode || '').trim().toUpperCase();
      const participantId = String(input.participantId || '');
      const found = await findEventByCode(code);
      if (!found) throw new Error('No Secret Santa event found with that joining code.');
      const loaded = await loadEvent(found.id);
      const existing = loaded.event;
      if (existing.status === 'Draw Complete') {
        if (!existing.members.some((member) => member.id === actorId)) {
          throw new Error('This event has already locked its Secret Santa draw.');
        }
        return safeEvent(existing);
      }
      if (existing.organizerId === actorId && !existing.members.some((member) => member.id === actorId)) {
        await addUserEventIndex(actorId, existing.id);
        return safeEvent(existing);
      }
      const email = String(claims.email || '').toLowerCase();
      const invited = existing.members.find(
        (member) => member.email?.toLowerCase() === email && member.id !== actorId
      );
      const selectedInvite = participantId
        ? existing.members.find((member) => member.id === participantId)
        : undefined;
      const claimTarget =
        invited || (selectedInvite?.id.startsWith('guest-') ? selectedInvite : undefined);
      if (selectedInvite && !claimTarget && selectedInvite.id !== actorId) {
        throw new Error('That participant name is already linked to another account.');
      }
      let updated = existing;
      if (!existing.members.some((member) => member.id === actorId)) {
        updated = {
          ...existing,
          members: claimTarget
            ? existing.members.map((member) =>
                member.id === claimTarget.id ? { ...member, id: actorId, email } : member
              )
            : [
              ...existing.members,
              {
                id: actorId,
                name: String(claims.name || claims.given_name || email || 'Participant'),
                email,
              },
            ],
        };
        await saveEventAndIndex(updated, loaded.version, actorId);
      } else {
        await addUserEventIndex(actorId, existing.id);
      }
      return safeEvent(updated);
    }

    case 'addDemoParticipant':
      throw new Error('Sample participants are available only in local demo mode.');

    case 'runBlindPreviewDraw': {
      const eventId = String(input.eventId || '');
      const loaded = await loadEvent(eventId);
      const event = loaded.event;
      if (event.organizerId !== actorId) throw new Error('Only the event organiser can trigger the draw.');
      if (event.status === 'Draw Complete') throw new Error('Assignments are already sealed and locked.');
      const pendingInvites = event.members.filter((member) => member.id.startsWith('guest-')).length;
      if (pendingInvites > 0) {
        throw new Error(`All invited participants must join before drawing (pending: ${pendingInvites}).`);
      }
      if (event.members.length < event.minParticipants) {
        throw new Error(`Need at least ${event.minParticipants} participants before drawing (currently ${event.members.length}).`);
      }
      const givers = shuffle(event.members);
      const blockedPairs = new Set(
        event.exclusions.map((rule) => `${rule.giverName.toLowerCase()}->${rule.receiverName.toLowerCase()}`)
      );
      const availableReceivers = new Map(
        givers.map((giver) => [
          giver.id,
          shuffle(event.members).filter((receiver) => {
            const pair = `${giver.name.toLowerCase()}->${receiver.name.toLowerCase()}`;
            return giver.id !== receiver.id && !blockedPairs.has(pair);
          }),
        ])
      );
      const receiverAssignments = new Map<string, Member>();
      const assign = (giver: Member, seen: Set<string>): boolean => {
        for (const receiver of availableReceivers.get(giver.id) || []) {
          if (seen.has(receiver.id)) continue;
          seen.add(receiver.id);
          const previousGiver = receiverAssignments.get(receiver.id);
          if (!previousGiver || assign(previousGiver, seen)) {
            receiverAssignments.set(receiver.id, giver);
            return true;
          }
        }
        return false;
      };
      for (const giver of givers) {
        if (!assign(giver, new Set())) {
          throw new Error('No valid assignment satisfies all restrictions. Remove a restriction and retry.');
        }
      }
      const assignments = Object.fromEntries(
        [...receiverAssignments.entries()].map(([receiverId, giver]) => [giver.id, receiverId])
      );
      const updated = { ...event, status: 'Draw Complete', assignments };
      await saveEvent(updated, loaded.version);
      return {
        status: 'Draw Complete',
        participantCount: event.members.length,
        exclusionsEnforced: event.exclusions.length,
        organizerBlind: true,
      };
    }

    case 'getWishlist': {
      const { event } = await loadEvent(String(input.eventId || ''));
      assertMember(event, actorId);
      return event.wishlists[actorId] || null;
    }

    case 'saveWishlist': {
      const loaded = await loadEvent(String(input.eventId || ''));
      assertMember(loaded.event, actorId);
      const wishlist = asInput(input.wishlistData);
      const updated = {
        ...loaded.event,
        wishlists: { ...loaded.event.wishlists, [actorId]: wishlist },
      };
      await saveEvent(updated, loaded.version);
      return wishlist;
    }

    case 'getMyAssignment': {
      const { event } = await loadEvent(String(input.eventId || ''));
      assertMember(event, actorId);
      const recipientId = event.assignments[actorId];
      const recipient = recipientId
        ? event.members.find((member) => member.id === recipientId)
        : null;
      const { assignments, wishlists, giftStatuses, anonymousThreads, ...safeData } = event;
      return {
        event: {
          ...safeData,
          members: event.members.map(({ id, name }) => ({ id, name })),
        },
        drawn: Boolean(recipient),
        recipient: recipient ? { id: recipient.id, name: recipient.name } : null,
        recipientWishlist: recipientId ? wishlists[recipientId] || null : null,
        giftStatus: giftStatuses[actorId] || 'Searching',
      };
    }

    case 'updateGiftStatus': {
      const loaded = await loadEvent(String(input.eventId || ''));
      assertMember(loaded.event, actorId);
      const status = String(input.status || '').trim();
      if (!status || status.length > 40) throw new Error('Choose a valid gift status.');
      const updated = {
        ...loaded.event,
        giftStatuses: { ...loaded.event.giftStatuses, [actorId]: status },
      };
      await saveEvent(updated, loaded.version);
      return status;
    }

    case 'getAnonymousThread': {
      const { event } = await loadEvent(String(input.eventId || ''));
      const recipientId = String(input.recipientId || '');
      if (event.assignments[actorId] !== recipientId) {
        throw new Error('This anonymous conversation is not available to you.');
      }
      return event.anonymousThreads[getThreadKey(actorId, recipientId)] || [];
    }

    case 'sendAnonymousQuestion': {
      const loaded = await loadEvent(String(input.eventId || ''));
      const recipientId = String(input.recipientId || '');
      if (loaded.event.assignments[actorId] !== recipientId) {
        throw new Error('You can only message your assigned recipient.');
      }
      const key = getThreadKey(actorId, recipientId);
      const message = {
        id: `msg-${randomUUID()}`,
        senderRole: 'santa' as const,
        text: validateMessage(input.text),
        createdAt: new Date().toISOString(),
      };
      const updated = {
        ...loaded.event,
        anonymousThreads: {
          ...loaded.event.anonymousThreads,
          [key]: [...(loaded.event.anonymousThreads[key] || []), message],
        },
      };
      await saveEvent(updated, loaded.version);
      return updated.anonymousThreads[key];
    }

    case 'getIncomingSantaInbox': {
      const events = await listActorEvents(actorId);
      return events.flatMap((event) =>
        Object.entries(event.anonymousThreads).flatMap(([key, messages]) => {
          const [, recipientId] = key.split('->');
          if (recipientId !== actorId || messages.length === 0) return [];
          return [{
            eventId: event.id,
            eventName: event.name,
            threadKey: getPublicThreadKey(key),
            messages,
          }];
        })
      );
    }

    case 'replyToAnonymousSanta': {
      const loaded = await loadEvent(String(input.eventId || ''));
      const threadKey = String(input.threadKey || '');
      const matchingKey = Object.keys(loaded.event.anonymousThreads).find((key) => {
        const [, recipientId] = key.split('->');
        return recipientId === actorId && getPublicThreadKey(key) === threadKey;
      });
      if (!matchingKey) throw new Error('This anonymous conversation is not available to you.');
      const message = {
        id: `msg-${randomUUID()}`,
        senderRole: 'recipient' as const,
        text: validateMessage(input.text),
        createdAt: new Date().toISOString(),
      };
      const updated = {
        ...loaded.event,
        anonymousThreads: {
          ...loaded.event.anonymousThreads,
          [matchingKey]: [...(loaded.event.anonymousThreads[matchingKey] || []), message],
        },
      };
      await saveEvent(updated, loaded.version);
      return updated.anonymousThreads[matchingKey];
    }

    case 'removeParticipant': {
      const loaded = await loadEvent(String(input.eventId || ''));
      const event = loaded.event;
      if (event.organizerId !== actorId) {
        throw new Error('Only the event organiser can remove a participant.');
      }
      const targetId = String(input.participantId || '');
      const target = event.members.find((member) => member.id === targetId);
      if (!target) throw new Error('Participant not found in this event.');
      if (event.status === 'Draw Complete' && !input.resetDraw) {
        throw new Error('Draw is already complete. Pass resetDraw to reopen and re-draw safely.');
      }
      const nextMembers = event.members.filter((member) => member.id !== targetId);
      const nextExclusions = event.exclusions.filter(
        (rule) =>
          rule.giverName.toLowerCase() !== target.name.toLowerCase() &&
          rule.receiverName.toLowerCase() !== target.name.toLowerCase()
      );
      const updated: EventRecord = {
        ...event,
        status: 'Registration Open',
        members: nextMembers,
        exclusions: nextExclusions,
        assignments: {},
        giftStatuses: {},
        anonymousThreads: {},
      };
      await saveEvent(updated, loaded.version);
      await getDb().send(
        new DeleteCommand({
          TableName: getTableName(),
          Key: { pk: `USER#${targetId}`, sk: `EVENT#${event.id}` },
        })
      );
      return safeEvent(updated);
    }

    case 'recommendGifts': {
      let recipientName = String(input.recipientName || 'Your Friend').trim() || 'Your Friend';
      let interests = Array.isArray(input.interests) ? input.interests.map(String) : [];
      let wishlist = Array.isArray(input.wishlist) ? input.wishlist.map(String) : [];
      let dislikes = Array.isArray(input.dislikes) ? input.dislikes.map(String) : [];
      let favouriteColour = String(input.favouriteColour || '');
      let favouriteFood = String(input.favouriteFood || '');
      let categories = Array.isArray(input.categories) ? input.categories.map(String) : [];
      let currency = String(input.currency || 'INR');
      let maxBudget = Math.max(200, Number(input.budget) || 1000);
      let sustainableMode = Boolean(input.sustainableMode);

      if (input.eventId) {
        const { event } = await loadEvent(String(input.eventId));
        assertMember(event, actorId);
        const recipientId = event.assignments[actorId];
        if (!recipientId) throw new Error('No recipient has been assigned to you yet.');
        const recipient = event.members.find((m) => m.id === recipientId);
        const wl = (event.wishlists[recipientId] || {}) as Record<string, unknown>;
        recipientName = recipient?.name || recipientName;
        interests = Array.isArray(wl.interests) ? wl.interests.map(String) : interests;
        wishlist = Array.isArray(wl.desiredGifts) ? wl.desiredGifts.map(String) : wishlist;
        dislikes = Array.isArray(wl.dislikes) ? wl.dislikes.map(String) : dislikes;
        favouriteColour = typeof wl.favouriteColour === 'string' ? wl.favouriteColour : favouriteColour;
        favouriteFood = typeof wl.favouriteFood === 'string' ? wl.favouriteFood : favouriteFood;
        categories = Array.isArray(wl.categories) ? wl.categories.map(String) : categories;
        currency = event.currency;
        maxBudget = Math.min(maxBudget, event.budget);
        if (input.sustainableMode === undefined && (event.sustainableDefault || wl.preferEco)) {
          sustainableMode = true;
        }
      }

      const vibe = String(input.vibe || 'all');
      const allSignals = [...interests, ...wishlist, ...categories, favouriteColour, favouriteFood]
        .filter(Boolean)
        .map((s) => s.trim());
      const signalBlob = allSignals.join(' ').toLowerCase();

      const buildRetailers = (giftTitle: string, searchTerm: string, sustainable: boolean) => {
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
          reason: `Tailored to ${recipientName}'s workspace & gaming setup within budget.`,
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
          reason: `Matches ${recipientName}'s reading interests with a plastic-free keepsake edition.`,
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
          reason: `Practical daily upgrade for ${recipientName}'s desk setup within the group cap.`,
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
          reason: `Hits ${recipientName}'s mechanical keyboard wishlist while staying under budget.`,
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
          reason: 'Replaces disposable cups with a reusable tumbler and locally roasted beans.',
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
          reason: `Made by local ceramic artisans—brings greenery to ${recipientName}'s desk with zero plastic.`,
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
          reason: 'Sleek, refillable everyday carry suited for notes or reading logs without waste.',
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
          reason: `Zero carbon footprint—lets ${recipientName} pick an exact title they love.`,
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
          reason: `Pairs ${recipientName}'s snack tastes with a handmade candle in a reusable jar.`,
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
          reason: 'Durable upcycled organizer built to last years of travel and commutes.',
        },
      ];

      const bedrockRecommendations = await tryGenerateWithBedrock({
        recipientName,
        interests,
        wishlist,
        dislikes,
        favouriteColour,
        favouriteFood,
        categories,
        maxBudget,
        currency,
        vibe,
        sustainableMode,
        buildRetailers,
      });

      if (bedrockRecommendations) {
        return {
          recipient: recipientName,
          currency,
          maxBudget,
          sustainableMode,
          excludedTerms: dislikes,
          source: 'bedrock',
          recommendations: bedrockRecommendations,
        };
      }

      const recommendations = catalog
        .filter((item) => {
          const text = `${item.gift} ${item.category} ${item.ecoBadge || ''} ${item.reason}`;
          return !containsDislikedTerm(text, dislikes);
        })
        .filter((item) => (!sustainableMode ? true : item.sustainable))
        .filter((item) => vibe === 'all' || item.vibe === vibe)
        .map((item) => {
          const matchedSignals = allSignals.filter((signal) => {
            const lower = signal.toLowerCase();
            return item.keywords.some((kw) => lower.includes(kw) || kw.includes(lower));
          });
          const uniqueMatches = [...new Set(matchedSignals)].slice(0, 3);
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
            matchedSignals: uniqueMatches,
            estimated_budget,
            currency,
            buyUrl: retailers[0].url,
            retailers,
            score: keywordHits + (sustainableMode && item.sustainable ? 1 : 0),
          };
        })
        .sort((a, b) => b.score - a.score || a.estimated_budget - b.estimated_budget)
        .slice(0, 6);

      return {
        recipient: recipientName,
        currency,
        maxBudget,
        sustainableMode,
        excludedTerms: dislikes,
        source: 'local-catalog',
        recommendations,
      };
    }

    default:
      throw new Error(`Unsupported Secret Santa operation: ${action}`);
  }
}

type QueryEvent = Parameters<Schema['secretSantaQuery']['functionHandler']>[0];

export const handler: Schema['secretSantaQuery']['functionHandler'] = async (event: QueryEvent) => {
  const actorId = requireActor(event.identity);
  const claims = asInput(asInput(event.identity).claims);
  return execute(
    event.arguments.action,
    asInput(event.arguments.input),
    actorId,
    claims
  );
};
