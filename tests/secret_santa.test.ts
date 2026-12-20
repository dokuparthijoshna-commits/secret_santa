import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';
import {
  CreateTableCommand,
  DynamoDBClient,
} from '../frontend/node_modules/@aws-sdk/client-dynamodb/dist-es/index.js';
import {
  execute,
  validateBedrockRecommendations,
} from '../frontend/amplify/functions/secret-santa-api/handler.ts';
import { startLocalDynamoDbServer } from './local-dynamodb.ts';

const motoPort = 5111;
const endpointUrl = `http://127.0.0.1:${motoPort}`;
const tableName = 'SecretSantaEventsTest';

process.env.AWS_ENDPOINT_URL = endpointUrl;
process.env.EVENT_TABLE_NAME = tableName;
process.env.AWS_REGION = 'ap-southeast-2';
process.env.AWS_ACCESS_KEY_ID = 'test-key';
process.env.AWS_SECRET_ACCESS_KEY = 'test-secret';

let dynamoServer: Awaited<ReturnType<typeof startLocalDynamoDbServer>> | null = null;

before(async () => {
  dynamoServer = await startLocalDynamoDbServer(motoPort);

  const client = new DynamoDBClient({
    endpoint: endpointUrl,
    region: 'ap-southeast-2',
    credentials: { accessKeyId: 'test-key', secretAccessKey: 'test-secret' },
  });
  await client.send(
    new CreateTableCommand({
      TableName: tableName,
      AttributeDefinitions: [
        { AttributeName: 'pk', AttributeType: 'S' },
        { AttributeName: 'sk', AttributeType: 'S' },
      ],
      KeySchema: [
        { AttributeName: 'pk', KeyType: 'HASH' },
        { AttributeName: 'sk', KeyType: 'RANGE' },
      ],
      BillingMode: 'PAY_PER_REQUEST',
    })
  );
});

after(async () => {
  if (dynamoServer) {
    await dynamoServer.close();
  }
});

test('full end-to-end Secret Santa workflow with exclusion rules, privacy isolation, anonymous Q&A, and AI recommendations in DynamoDB', async () => {
  const joshnaClaims = { name: 'Joshna', email: 'joshna@example.com' };
  const rahulClaims = { name: 'Rahul', email: 'rahul@example.com' };
  const priyaClaims = { name: 'Priya', email: 'priya@example.com' };
  const ananyaClaims = { name: 'Ananya', email: 'ananya@example.com' };

  const created = await execute(
    'createEvent',
    {
      name: 'DynamoDB Winter Exchange',
      description: 'Live Moto DynamoDB test',
      exchangeDate: '2026-12-25',
      budget: 1000,
      currency: 'INR',
      joinCode: 'DYN2026',
      minParticipants: 4,
      sustainableDefault: true,
      includeOrganizer: true,
      participants: [
        { id: 'guest-rahul', name: 'Rahul', email: 'rahul@example.com' },
        { id: 'guest-priya', name: 'Priya', email: 'priya@example.com' },
        { id: 'guest-ananya', name: 'Ananya', email: 'ananya@example.com' },
      ],
      exclusions: [
        { giverId: 'g1', giverName: 'Joshna', receiverId: 'r1', receiverName: 'Rahul' },
      ],
    },
    'user-joshna',
    joshnaClaims
  ) as { id: string; assignments?: unknown };

  // Organiser safeEvent must NEVER contain assignments
  assert.equal(created.assignments, undefined);

  // Guests claim their slots via joinCode
  await execute('joinEvent', { joinCode: 'DYN2026' }, 'user-rahul', rahulClaims);
  await execute('joinEvent', { joinCode: 'DYN2026' }, 'user-priya', priyaClaims);
  await execute('joinEvent', { joinCode: 'DYN2026' }, 'user-ananya', ananyaClaims);

  // Save wishlists
  await execute(
    'saveWishlist',
    {
      eventId: created.id,
      wishlistData: {
        interests: ['Gaming', 'Books', 'Coffee'],
        desiredGifts: ['Sci-Fi Book'],
        dislikes: ['Perfumes'],
        preferEco: true,
      },
    },
    'user-rahul',
    rahulClaims
  );

  // Non-organiser cannot trigger draw
  await assert.rejects(
    execute('runBlindPreviewDraw', { eventId: created.id }, 'user-rahul', rahulClaims),
    /Only the event organiser/
  );

  // Organiser triggers draw — receives ONLY blind audit metadata
  const audit = await execute(
    'runBlindPreviewDraw',
    { eventId: created.id },
    'user-joshna',
    joshnaClaims
  ) as { organizerBlind: boolean; participantCount: number; assignments?: unknown };

  assert.equal(audit.organizerBlind, true);
  assert.equal(audit.participantCount, 4);
  assert.equal(audit.assignments, undefined);

  // Verify bijective matching & exclusion rule across all 4 users
  const actors = [
    { id: 'user-joshna', name: 'Joshna', claims: joshnaClaims },
    { id: 'user-rahul', name: 'Rahul', claims: rahulClaims },
    { id: 'user-priya', name: 'Priya', claims: priyaClaims },
    { id: 'user-ananya', name: 'Ananya', claims: ananyaClaims },
  ];

  const assignedRecipients = new Set<string>();
  let joshnaRecipientId = '';

  for (const actor of actors) {
    const res = await execute(
      'getMyAssignment',
      { eventId: created.id },
      actor.id,
      actor.claims
    ) as { drawn: boolean; recipient: { id: string; name: string } };
    assert.equal(res.drawn, true);
    assert.notEqual(res.recipient.id, actor.id);
    if (actor.id === 'user-joshna') {
      assert.notEqual(res.recipient.name, 'Rahul');
      joshnaRecipientId = res.recipient.id;
    }
    assignedRecipients.add(res.recipient.id);
  }
  assert.equal(assignedRecipients.size, 4);

  // Privacy check: outsider cannot read assignment or thread
  await assert.rejects(
    execute('getMyAssignment', { eventId: created.id }, 'user-outsider', { name: 'Outsider' }),
    /not a participant/
  );

  // Anonymous Ask Your Santa two-way flow
  const threadAfterAsk = await execute(
    'sendAnonymousQuestion',
    { eventId: created.id, recipientId: joshnaRecipientId, text: 'Handmade or practical?' },
    'user-joshna',
    joshnaClaims
  ) as Array<{ text: string }>;
  assert.equal(threadAfterAsk.length, 1);

  const recipientInbox = await execute(
    'getIncomingSantaInbox',
    {},
    joshnaRecipientId,
    {}
  ) as Array<{ eventId: string; threadKey: string; messages: Array<{ text: string }> }>;
  assert.equal(recipientInbox.length, 1);
  assert.equal(recipientInbox[0].messages[0].text, 'Handmade or practical?');

  //threadKey is SHA-256 hashed, never exposing Joshna's userId
  assert.equal(recipientInbox[0].threadKey.includes('user-joshna'), false);

  await execute(
    'replyToAnonymousSanta',
    { eventId: created.id, threadKey: recipientInbox[0].threadKey, text: 'Handmade please!' },
    joshnaRecipientId,
    {}
  );

  // AI Gift Recommendations (backend Lambda action with budget + sustainable mode)
  const recs = await execute(
    'recommendGifts',
    { eventId: created.id, budget: 800, sustainableMode: true },
    'user-joshna',
    joshnaClaims
  ) as { recommendations: Array<{ estimated_budget: number; sustainable: boolean }> };
  assert.ok(recs.recommendations.length > 0);
  assert.ok(recs.recommendations.every((r) => r.sustainable && r.estimated_budget <= 800));

  const candleFiltered = await execute(
    'recommendGifts',
    {
      recipientName: 'Ananya',
      interests: ['Plants'],
      dislikes: ['Candles'],
      budget: 1000,
      sustainableMode: true,
    },
    'user-joshna',
    joshnaClaims
  ) as { recommendations: Array<{ gift: string; reason: string }> };
  assert.ok(candleFiltered.recommendations.length > 0);
  assert.ok(
    candleFiltered.recommendations.every(
      (recommendation) => !/\bcandles?\b/i.test(`${recommendation.gift} ${recommendation.reason}`)
    )
  );
});

test('requires invited guest slots to be claimed before drawing', async () => {
  const hostClaims = { name: 'Host', email: 'host@example.com' };
  const invitedClaims = { name: 'Avery', email: 'avery@example.com' };
  const event = await execute(
    'createEvent',
    {
      name: 'Join Before Draw',
      description: '',
      exchangeDate: '2026-12-25',
      budget: 500,
      currency: 'INR',
      joinCode: 'JOIN123',
      minParticipants: 3,
      includeOrganizer: true,
      participants: [
        { id: 'guest-avery', name: 'Avery', email: '' },
        { id: 'user-sam', name: 'Sam', email: 'sam@example.com' },
      ],
    },
    'user-host',
    hostClaims
  ) as { id: string };

  await assert.rejects(
    execute('runBlindPreviewDraw', { eventId: event.id }, 'user-host', hostClaims),
    /All invited participants must join before drawing/
  );

  await execute(
    'joinEvent',
    { joinCode: 'JOIN123', participantId: 'guest-avery' },
    'user-avery',
    invitedClaims
  );
  const audit = await execute(
    'runBlindPreviewDraw',
    { eventId: event.id },
    'user-host',
    hostClaims
  ) as { participantCount: number; organizerBlind: boolean };

  assert.equal(audit.participantCount, 3);
  assert.equal(audit.organizerBlind, true);
});

test('detects impossible exclusion constraints and supports late participant removal', async () => {
  const hostClaims = { name: 'A', email: 'a@example.com' };
  const evt = await execute(
    'createEvent',
    {
      name: 'Impossible Constraints Swap',
      description: 'Testing constraint detection',
      exchangeDate: '2026-12-25',
      budget: 500,
      currency: 'INR',
      joinCode: 'IMP123',
      minParticipants: 3,
      includeOrganizer: true,
      participants: [
        { id: 'u-b', name: 'B', email: 'b@example.com' },
        { id: 'u-c', name: 'C', email: 'c@example.com' },
      ],
      exclusions: [
        { giverId: 'a', giverName: 'A', receiverId: 'b', receiverName: 'B' },
        { giverId: 'a', giverName: 'A', receiverId: 'c', receiverName: 'C' },
      ],
    },
    'u-a',
    hostClaims
  ) as { id: string };

  await assert.rejects(
    execute('runBlindPreviewDraw', { eventId: evt.id }, 'u-a', hostClaims),
    /No valid assignment satisfies all restrictions/
  );

  // Remove participant B cleanly
  const afterRemove = await execute(
    'removeParticipant',
    { eventId: evt.id, participantId: 'u-b' },
    'u-a',
    hostClaims
  ) as { members: Array<{ id: string }> };
  assert.equal(afterRemove.members.length, 2);
});

test('handles late participant dropout after draw, clears stale state, and safely reassigns', async () => {
  const hostClaims = { name: 'Host', email: 'host@example.com' };
  const evt = await execute(
    'createEvent',
    {
      name: 'Dropout Reassignment Swap',
      description: 'Testing post-draw dropout and safe re-draw',
      exchangeDate: '2026-12-25',
      budget: 1000,
      currency: 'INR',
      joinCode: 'DROP26',
      minParticipants: 3,
      includeOrganizer: true,
      participants: [
        { id: 'u-d1', name: 'Dev', email: 'dev@example.com' },
        { id: 'u-d2', name: 'Maya', email: 'maya@example.com' },
        { id: 'u-d3', name: 'Nia', email: 'nia@example.com' },
      ],
      exclusions: [
        { giverId: 'g', giverName: 'Host', receiverId: 'r', receiverName: 'Nia' },
      ],
    },
    'u-host',
    hostClaims
  ) as { id: string };

  await execute('runBlindPreviewDraw', { eventId: evt.id }, 'u-host', hostClaims);

  // Removing without resetDraw is blocked once draw is locked
  await assert.rejects(
    execute('removeParticipant', { eventId: evt.id, participantId: 'u-d3' }, 'u-host', hostClaims),
    /Draw is already complete/
  );

  // Non-organiser cannot remove participants
  await assert.rejects(
    execute('removeParticipant', { eventId: evt.id, participantId: 'u-d2', resetDraw: true }, 'u-d1', {}),
    /Only the event organiser/
  );

  // Organiser removes dropped participant Nia with resetDraw=true
  const reopened = await execute(
    'removeParticipant',
    { eventId: evt.id, participantId: 'u-d3', resetDraw: true },
    'u-host',
    hostClaims
  ) as { status: string; members: Array<{ id: string }>; exclusions: unknown[] };

  assert.equal(reopened.status, 'Registration Open');
  assert.equal(reopened.members.length, 3);
  assert.equal(reopened.exclusions.length, 0);

  // Re-draw succeeds validly among the remaining 3 members
  const redraw = await execute(
    'runBlindPreviewDraw',
    { eventId: evt.id },
    'u-host',
    hostClaims
  ) as { participantCount: number; organizerBlind: boolean };
  assert.equal(redraw.participantCount, 3);
  assert.equal(redraw.organizerBlind, true);

  // Dropped participant can no longer view the event or assignment
  await assert.rejects(
    execute('getMyAssignment', { eventId: evt.id }, 'u-d3', {}),
    /not a participant/
  );

  const receivers = new Set<string>();
  for (const id of ['u-host', 'u-d1', 'u-d2']) {
    const res = await execute('getMyAssignment', { eventId: evt.id }, id, {}) as {
      drawn: boolean;
      recipient: { id: string };
    };
    assert.equal(res.drawn, true);
    assert.notEqual(res.recipient.id, id);
    receivers.add(res.recipient.id);
  }
  assert.equal(receivers.size, 3);
});

test('validates Bedrock JSON output, enforces budget/dislikes/eco filters, and attaches real store links', () => {
  const buildRetailers = (giftTitle: string) => [
    { name: 'Buy on Amazon.in', shortName: 'Amazon', url: `https://www.amazon.in/s?k=${encodeURIComponent(giftTitle)}` },
    { name: 'Buy on Flipkart', shortName: 'Flipkart', url: `https://www.flipkart.com/search?q=${encodeURIComponent(giftTitle)}` },
  ];

  // Rejects invalid JSON safely
  assert.equal(
    validateBedrockRecommendations('not json at all', {
      maxBudget: 1000,
      currency: 'INR',
      dislikes: ['Perfume'],
      sustainableMode: true,
      buildRetailers,
    }),
    null
  );

  const sampleBedrock = JSON.stringify({
    recommendations: [
      {
        gift: 'Luxury Perfume Set',
        category: 'Fragrance',
        estimated_budget: 700,
        reason: 'Nice gift box.',
        sustainable: true,
      },
      {
        gift: 'Disposable Plastic Gadget',
        category: 'Tech',
        estimated_budget: 500,
        reason: 'Fun novelty item.',
        sustainable: false,
      },
      {
        gift: 'Handcrafted Ceramic Mug',
        category: 'Home & Cozy',
        estimated_budget: 2500,
        reason: 'Locally made stoneware mug.',
        sustainable: true,
        ecoBadge: 'Handmade',
      },
    ],
  });

  const validated = validateBedrockRecommendations(sampleBedrock, {
    maxBudget: 900,
    currency: 'INR',
    dislikes: ['Perfume'],
    sustainableMode: true,
    buildRetailers,
  });

  assert.ok(validated);
  assert.equal(validated.length, 1);
  assert.equal(validated[0].gift, 'Handcrafted Ceramic Mug');
  assert.equal(validated[0].estimated_budget, 900);
  assert.ok(validated[0].buyUrl.startsWith('https://www.amazon.in/s?k='));
  assert.equal(validated[0].retailers.length, 2);
});
