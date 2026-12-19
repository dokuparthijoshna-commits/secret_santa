import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import test, { after, before } from 'node:test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CreateTableCommand,
  DynamoDBClient,
} from '../frontend/node_modules/@aws-sdk/client-dynamodb/dist-es/index.js';
import { execute } from '../frontend/amplify/functions/secret-santa-api/handler.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const motoPort = 5111;
const endpointUrl = `http://127.0.0.1:${motoPort}`;
const tableName = 'SecretSantaEventsTest';

process.env.AWS_ENDPOINT_URL = endpointUrl;
process.env.EVENT_TABLE_NAME = tableName;
process.env.AWS_REGION = 'ap-southeast-2';
process.env.AWS_ACCESS_KEY_ID = 'test-key';
process.env.AWS_SECRET_ACCESS_KEY = 'test-secret';

let motoProcess: ReturnType<typeof spawn> | null = null;

async function waitForMoto() {
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch(`${endpointUrl}/moto-api/`);
      if (res.ok) return;
    } catch {
      // Wait for Moto server startup
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Moto AWS server did not start in time.');
}

before(async () => {
  const pythonPath = path.join(rootDir, '.venv', 'Scripts', 'python.exe');
  motoProcess = spawn(pythonPath, ['-m', 'moto.server', '-H', '127.0.0.1', '-p', String(motoPort)], {
    cwd: rootDir,
    stdio: 'ignore',
  });
  await waitForMoto();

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

after(() => {
  if (motoProcess && !motoProcess.killed) {
    motoProcess.kill();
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
