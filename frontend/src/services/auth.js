/**
 * Authentication Service (supports AWS Cognito via Amplify, Local AWS DynamoDB auth, or browser demo mode).
 */

import {
  getLocalAwsToken,
  isCloudAmplifyConfigured,
  isLocalAwsConfigured,
  localAwsAuthPost,
  setLocalAwsToken,
} from './awsBackend.js';

let amplifyAuth;

function loadAmplifyAuth() {
  if (!amplifyAuth) amplifyAuth = import('aws-amplify/auth');
  return amplifyAuth;
}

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

export async function refreshCurrentUser() {
  if (isLocalAwsConfigured()) {
    const token = getLocalAwsToken();
    const user = getCurrentUser();
    if (!token || !user) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      return null;
    }
    return user;
  }

  if (!isCloudAmplifyConfigured()) return getCurrentUser();

  const { fetchAuthSession, fetchUserAttributes, getCurrentUser: amplifyGetCurrentUser } =
    await loadAmplifyAuth();
  const session = await fetchAuthSession();
  if (!session.tokens?.idToken) {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }

  const [cognitoUser, attributes] = await Promise.all([
    amplifyGetCurrentUser(),
    fetchUserAttributes(),
  ]);
  const user = {
    id: cognitoUser.userId,
    name: attributes.name || attributes.given_name || cognitoUser.username,
    email: attributes.email || '',
    verified: true,
  };
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
  return user;
}

export function getDemoProfiles() {
  if (isCloudAmplifyConfigured()) return [];
  return loadUsers();
}

export async function signIn({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !password) {
    throw new Error('Please enter both email and password.');
  }

  if (isLocalAwsConfigured()) {
    const res = await localAwsAuthPost('/auth/signin', { email: normalizedEmail, password });
    if (res.requiresVerification) return { requiresVerification: true };
    setLocalAwsToken(res.token);
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(res.user));
    window.dispatchEvent(new Event('sss-auth-change'));
    return { requiresVerification: false, user: res.user };
  }

  if (isCloudAmplifyConfigured()) {
    try {
      const { signIn: amplifySignIn } = await loadAmplifyAuth();
      const result = await amplifySignIn({ username: normalizedEmail, password });
      if (result.isSignedIn) {
        await refreshCurrentUser();
        window.dispatchEvent(new Event('sss-auth-change'));
        return { requiresVerification: false };
      }
      if (result.nextStep.signInStep === 'CONFIRM_SIGN_UP') {
        return { requiresVerification: true };
      }
      throw new Error(`Additional sign-in step required: ${result.nextStep.signInStep}.`);
    } catch (error) {
      if (error.name === 'UserNotConfirmedException') {
        return { requiresVerification: true };
      }
      throw error;
    }
  }

  const users = loadUsers();
  const existing = users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (!existing) {
    throw new Error(
      'No account found for that email. Create a free account or choose a guest profile below.'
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

  if (isLocalAwsConfigured()) {
    return localAwsAuthPost('/auth/signup', { name: cleanName, email: normalizedEmail, password });
  }

  if (isCloudAmplifyConfigured()) {
    const { signUp: amplifySignUp } = await loadAmplifyAuth();
    const result = await amplifySignUp({
      username: normalizedEmail,
      password,
      options: {
        userAttributes: {
          email: normalizedEmail,
          name: cleanName,
        },
      },
    });
    return {
      user: { name: cleanName },
      requiresVerification: result.nextStep.signUpStep === 'CONFIRM_SIGN_UP',
    };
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

  if (isLocalAwsConfigured()) {
    const res = await localAwsAuthPost('/auth/verify', { email: normalizedEmail, code: code.trim() });
    setLocalAwsToken(res.token);
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(res.user));
    window.dispatchEvent(new Event('sss-auth-change'));
    return res.user;
  }

  if (isCloudAmplifyConfigured()) {
    const { confirmSignUp: amplifyConfirmSignUp } = await loadAmplifyAuth();
    await amplifyConfirmSignUp({
      username: normalizedEmail,
      confirmationCode: code.trim(),
    });
    return { email: normalizedEmail };
  }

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
  if (isCloudAmplifyConfigured()) {
    throw new Error('Demo profiles are disabled when AWS Cognito authentication is configured.');
  }
  if (isLocalAwsConfigured()) {
    const res = await localAwsAuthPost('/auth/demo', { userId });
    setLocalAwsToken(res.token);
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(res.user));
    window.dispatchEvent(new Event('sss-auth-change'));
    return res.user;
  }

  const users = loadUsers();
  const user = users.find((u) => u.id === userId) || users[0];
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event('sss-auth-change'));
  return user;
}

export async function ensureGuestUser(name, { forceSwitch = false } = {}) {
  const cleanName = (name || '').trim() || 'Organiser';
  const existing = getCurrentUser();
  if (
    existing &&
    (!forceSwitch || existing.name.toLowerCase() === cleanName.toLowerCase()) &&
    (!isLocalAwsConfigured() || Boolean(getLocalAwsToken()))
  ) {
    return existing;
  }
  if (isCloudAmplifyConfigured()) {
    throw new Error('Create an account or sign in before creating a Secret Santa group.');
  }

  if (isLocalAwsConfigured()) {
    const matchedDemo = SEEDED_USERS.find(
      (u) => u.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (matchedDemo) return demoSignIn(matchedDemo.id);

    const guestEmail = `${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'guest'}-${Date.now().toString(36)}@example.com`;
    await signUp({ name: cleanName, email: guestEmail, password: 'Winter2026Guest!' });
    return verifyEmail({ email: guestEmail, code: '123456' });
  }

  const users = loadUsers();
  const matched = users.find((u) => u.name.toLowerCase() === cleanName.toLowerCase());
  if (matched) {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(matched));
    window.dispatchEvent(new Event('sss-auth-change'));
    return matched;
  }

  const guest = {
    id: `user-${Date.now().toString(36)}`,
    name: cleanName,
    email: `${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'guest'}@example.com`,
    verified: true,
  };
  saveUsers([...users, guest]);
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(guest));
  window.dispatchEvent(new Event('sss-auth-change'));
  return guest;
}

export async function signOut() {
  try {
    if (isCloudAmplifyConfigured()) {
      const { signOut: amplifySignOut } = await loadAmplifyAuth();
      await amplifySignOut();
    }
  } finally {
    setLocalAwsToken('');
    localStorage.removeItem(AUTH_STORAGE_KEY);
    window.dispatchEvent(new Event('sss-auth-change'));
  }
}
