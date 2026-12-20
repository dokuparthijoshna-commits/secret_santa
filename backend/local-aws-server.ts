import { createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import http from 'node:http';
import {
  CreateTableCommand,
  DescribeTableCommand,
  DynamoDBClient,
} from '../frontend/node_modules/@aws-sdk/client-dynamodb/dist-es/index.js';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
} from '../frontend/node_modules/@aws-sdk/lib-dynamodb/dist-es/index.js';
import { execute } from '../frontend/amplify/functions/secret-santa-api/handler.ts';
import { startLocalDynamoDbServer } from '../tests/local-dynamodb.ts';

const PORT = Number(process.env.LOCAL_AWS_PORT || 4000);
const ENDPOINT_URL = process.env.AWS_ENDPOINT_URL || 'http://127.0.0.1:5000';
const USE_EMBEDDED_DB = process.argv.includes('--embedded-db') || process.env.USE_EMBEDDED_DYNAMODB === 'true';
const TABLE_NAME = process.env.EVENT_TABLE_NAME || 'SecretSantaEvents';
const TOKEN_SECRET = process.env.LOCAL_AUTH_SECRET || randomBytes(32).toString('hex');

process.env.AWS_ENDPOINT_URL = ENDPOINT_URL;
process.env.EVENT_TABLE_NAME = TABLE_NAME;
process.env.AWS_REGION = process.env.AWS_REGION || 'ap-southeast-2';
process.env.AWS_ACCESS_KEY_ID = process.env.AWS_ACCESS_KEY_ID || 'local-aws-key';
process.env.AWS_SECRET_ACCESS_KEY = process.env.AWS_SECRET_ACCESS_KEY || 'local-aws-secret';

const rawClient = new DynamoDBClient({
  endpoint: ENDPOINT_URL,
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const docClient = DynamoDBDocumentClient.from(rawClient);

type LocalUser = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  verified: boolean;
};

function hashPassword(password: string, salt = randomBytes(16).toString('hex')) {
  const derived = scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string) {
  const [salt, expectedHex] = stored.split(':');
  if (!salt || !expectedHex) return false;
  const actual = scryptSync(password, salt, 32);
  const expected = Buffer.from(expectedHex, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function signToken(user: { id: string; name: string; email: string }) {
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      name: user.name,
      email: user.email,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    })
  ).toString('base64url');
  const sig = createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(authHeader?: string) {
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  if (typeof decoded.exp !== 'number' || decoded.exp < Date.now()) return null;
  return decoded as { sub: string; name: string; email: string };
}

async function ensureTableExists() {
  try {
    await rawClient.send(new DescribeTableCommand({ TableName: TABLE_NAME }));
  } catch {
    await rawClient.send(
      new CreateTableCommand({
        TableName: TABLE_NAME,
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
  }
}

async function getUserByEmail(email: string): Promise<LocalUser | null> {
  const clean = email.trim().toLowerCase();
  const res = await docClient.send(
    new GetCommand({
      TableName: TABLE_NAME,
      Key: { pk: `AUTH#${clean}`, sk: 'PROFILE' },
    })
  );
  return (res.Item?.user as LocalUser) || null;
}

async function saveUser(user: LocalUser) {
  await docClient.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: {
        pk: `AUTH#${user.email.toLowerCase()}`,
        sk: 'PROFILE',
        user,
      },
    })
  );
}

async function seedDemoData() {
  const demoUsers = [
    { id: 'user-joshna', name: 'Joshna', email: 'joshna@example.com' },
    { id: 'user-rahul', name: 'Rahul', email: 'rahul@example.com' },
    { id: 'user-priya', name: 'Priya', email: 'priya@example.com' },
    { id: 'user-ananya', name: 'Ananya', email: 'ananya@example.com' },
  ];

  for (const profile of demoUsers) {
    const existing = await getUserByEmail(profile.email);
    if (!existing) {
      await saveUser({
        ...profile,
        passwordHash: hashPassword('Winter2026!'),
        verified: true,
      });
    }
  }

  const existingSampleCode = await docClient.send(
    new GetCommand({
      TableName: TABLE_NAME,
      Key: { pk: 'CODE#WINTER26', sk: 'META' },
    })
  );
  if (existingSampleCode.Item) return;

  const sampleEvents = [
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
          desiredGifts: ['Pour-over coffee dripper', 'Hardcover mystery novel', 'Handmade soy candle'],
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
          desiredGifts: ['Mechanical Keyboard Keycaps', 'Gaming Mouse Pad', 'Science Fiction Book'],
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
          desiredGifts: ['Watercolor travel tin', 'Ceramic planter', 'Silicone baking mat'],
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
          desiredGifts: ['Insulated steel bottle', 'Packing cubes', 'Wireless desk charger'],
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
          desiredGifts: ['Mini desk succulent', 'Reusable bamboo tumbler', 'Recycled dot-grid notebook'],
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
  ];

  for (const evt of sampleEvents) {
    await docClient.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: {
          pk: `EVENT#${evt.id}`,
          sk: 'META',
          eventId: evt.id,
          event: evt,
          version: 1,
        },
      })
    );
    await docClient.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: { pk: `CODE#${evt.joinCode}`, sk: 'META', eventId: evt.id },
      })
    );
    for (const member of evt.members) {
      await docClient.send(
        new PutCommand({
          TableName: TABLE_NAME,
          Item: { pk: `USER#${member.id}`, sk: `EVENT#${evt.id}`, eventId: evt.id },
        })
      );
    }
  }
}

function readJsonBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) reject(new Error('Request too large.'));
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON request body.'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: http.ServerResponse, status: number, body: unknown) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  });
  res.end(JSON.stringify(body));
}

async function start() {
  if (USE_EMBEDDED_DB) {
    const dbPort = Number(new URL(ENDPOINT_URL).port || 5000);
    await startLocalDynamoDbServer(dbPort);
    console.log(`Embedded DynamoDB-compatible store listening at ${ENDPOINT_URL}`);
  }
  await ensureTableExists();
  await seedDemoData();

  const server = http.createServer(async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      });
      res.end();
      return;
    }

    const url = req.url?.split('?')[0] || '/';

    try {
      if (req.method === 'GET' && url === '/health') {
        sendJson(res, 200, {
          ok: true,
          mode: 'local-aws-dynamodb',
          endpoint: ENDPOINT_URL,
          tableName: TABLE_NAME,
        });
        return;
      }

      if (req.method === 'POST' && url === '/auth/signup') {
        const body = await readJsonBody(req);
        const name = String(body.name || '').trim();
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        if (!name || !email || password.length < 8) {
          throw new Error('Provide your name, valid email, and an 8+ character password.');
        }
        if (await getUserByEmail(email)) {
          throw new Error('An account with this email already exists.');
        }
        const newUser: LocalUser = {
          id: `user-${randomUUID()}`,
          name,
          email,
          passwordHash: hashPassword(password),
          verified: false,
        };
        await saveUser(newUser);
        sendJson(res, 200, {
          user: { id: newUser.id, name: newUser.name, email: newUser.email },
          requiresVerification: true,
          verificationCodeHint: '123456',
        });
        return;
      }

      if (req.method === 'POST' && url === '/auth/verify') {
        const body = await readJsonBody(req);
        const email = String(body.email || '').trim().toLowerCase();
        const code = String(body.code || '').trim();
        if (code.length < 4) throw new Error('Enter the 6-digit verification code.');
        const existing = await getUserByEmail(email);
        if (!existing) throw new Error('Account not found.');
        const verified = { ...existing, verified: true };
        await saveUser(verified);
        const user = { id: verified.id, name: verified.name, email: verified.email, verified: true };
        sendJson(res, 200, { user, token: signToken(user) });
        return;
      }

      if (req.method === 'POST' && url === '/auth/signin') {
        const body = await readJsonBody(req);
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        const existing = await getUserByEmail(email);
        if (!existing || !verifyPassword(password, existing.passwordHash)) {
          throw new Error('Invalid email or password.');
        }
        if (!existing.verified) {
          sendJson(res, 200, { requiresVerification: true });
          return;
        }
        const user = { id: existing.id, name: existing.name, email: existing.email, verified: true };
        sendJson(res, 200, { requiresVerification: false, user, token: signToken(user) });
        return;
      }

      if (req.method === 'POST' && url === '/auth/demo') {
        const body = await readJsonBody(req);
        const userId = String(body.userId || 'user-joshna');
        const map: Record<string, string> = {
          'user-joshna': 'joshna@example.com',
          'user-rahul': 'rahul@example.com',
          'user-priya': 'priya@example.com',
          'user-ananya': 'ananya@example.com',
        };
        const existing = await getUserByEmail(map[userId] || 'joshna@example.com');
        if (!existing) throw new Error('Demo user not found in DynamoDB.');
        const user = { id: existing.id, name: existing.name, email: existing.email, verified: true };
        sendJson(res, 200, { user, token: signToken(user) });
        return;
      }

      if (req.method === 'POST' && url === '/api/execute') {
        const claims = verifyToken(req.headers.authorization);
        if (!claims) {
          sendJson(res, 401, { error: 'Sign in is required for this operation.' });
          return;
        }
        const body = await readJsonBody(req);
        const action = String(body.action || '');
        const input = (body.input && typeof body.input === 'object' ? body.input : {}) as Record<string, unknown>;
        const data = await execute(action, input, claims.sub, claims);
        sendJson(res, 200, { data });
        return;
      }

      sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      sendJson(res, 400, { error: err instanceof Error ? err.message : 'Request failed' });
    }
  });

  server.listen(PORT, '127.0.0.1', () => {
    console.log(`Local AWS Secret Santa API listening at http://127.0.0.1:${PORT} (DynamoDB endpoint: ${ENDPOINT_URL})`);
  });
}

start().catch((err) => {
  console.error('Failed to start Local AWS server:', err);
  process.exit(1);
});
