/**
 * Phase 1 Local Auth Service (Cognito-ready contract).
 * In Phase 3/4, these async functions swap cleanly to Amazon Cognito calls.
 */

const AUTH_STORAGE_KEY = 'sss_auth_session_v1';
const USERS_STORAGE_KEY = 'sss_demo_users_v1';

const SEEDED_USERS = [
  {
    id: 'user-joshna',
    name: 'Joshna',
    email: 'joshna@example.com',
    verified: true,
  },
  {
    id: 'user-rahul',
    name: 'Rahul',
    email: 'rahul@example.com',
    verified: true,
  },
  {
    id: 'user-priya',
    name: 'Priya',
    email: 'priya@example.com',
    verified: true,
  },
  {
    id: 'user-ananya',
    name: 'Ananya',
    email: 'ananya@example.com',
    verified: true,
  },
];

function loadUsers() {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(SEEDED_USERS));
      return SEEDED_USERS;
    }
    return JSON.parse(raw);
  } catch {
    return SEEDED_USERS;
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
}

export function getCurrentUser() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getDemoProfiles() {
  return loadUsers();
}

export async function signIn({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !password) {
    throw new Error('Please enter both email and password.');
  }

  const users = loadUsers();
  const existing = users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (!existing) {
    throw new Error(
      'No account found for that email in Phase 1 local demo. Sign up or use a Demo Account.'
    );
  }
  if (!existing.verified) {
    return { requiresVerification: true, user: existing };
  }

  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(existing));
  window.dispatchEvent(new Event('sss-auth-change'));
  return { requiresVerification: false, user: existing };
}

export async function signUp({ name, email, password }) {
  const cleanName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();
  if (!cleanName || !normalizedEmail || password.length < 8) {
    throw new Error('Please provide your name, valid email, and an 8+ character password.');
  }

  const users = loadUsers();
  if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    throw new Error('An account with this email already exists. Try logging in.');
  }

  const newUser = {
    id: `user-${Date.now().toString(36)}`,
    name: cleanName,
    email: normalizedEmail,
    verified: false,
  };
  saveUsers([...users, newUser]);
  return { user: newUser, verificationCodeHint: '123456' };
}

export async function verifyEmail({ email, code }) {
  if (!code || code.trim().length < 4) {
    throw new Error('Enter the 6-digit verification code (demo hint: 123456).');
  }
  const normalizedEmail = email.trim().toLowerCase();
  const users = loadUsers();
  const idx = users.findIndex((u) => u.email.toLowerCase() === normalizedEmail);
  if (idx === -1) {
    throw new Error('Account not found.');
  }

  const verifiedUser = { ...users[idx], verified: true };
  users[idx] = verifiedUser;
  saveUsers(users);
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(verifiedUser));
  window.dispatchEvent(new Event('sss-auth-change'));
  return verifiedUser;
}

export async function demoSignIn(userId = 'user-joshna') {
  const users = loadUsers();
  const user = users.find((u) => u.id === userId) || users[0];
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event('sss-auth-change'));
  return user;
}

export async function signOut() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
  window.dispatchEvent(new Event('sss-auth-change'));
}
