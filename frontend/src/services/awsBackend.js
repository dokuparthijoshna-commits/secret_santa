const LOCAL_TOKEN_KEY = 'sss_local_aws_token_v1';

let dataClient;
let localAwsBaseUrl = '';

export async function configureAwsBackend(outputs) {
  const [{ Amplify }, { generateClient }] = await Promise.all([
    import('aws-amplify'),
    import('aws-amplify/data'),
  ]);
  Amplify.configure(outputs);
  dataClient = generateClient();
}

export function enableLocalAwsBackend(baseUrl = '/local-aws') {
  localAwsBaseUrl = baseUrl;
}

export function isCloudAmplifyConfigured() {
  return Boolean(dataClient);
}

export function isLocalAwsConfigured() {
  return Boolean(!dataClient && localAwsBaseUrl);
}

export function isAwsBackendConfigured() {
  return Boolean(dataClient || localAwsBaseUrl);
}

export function getLocalAwsToken() {
  try {
    return localStorage.getItem(LOCAL_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setLocalAwsToken(token) {
  if (token) {
    localStorage.setItem(LOCAL_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(LOCAL_TOKEN_KEY);
  }
}

export async function localAwsAuthPost(path, body = {}) {
  if (!localAwsBaseUrl) throw new Error('Local AWS backend is not active.');
  const response = await fetch(`${localAwsBaseUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || 'Authentication request failed.');
  }
  return payload;
}

async function invoke(operationType, action, input) {
  if (dataClient) {
    const operation =
      operationType === 'query'
        ? dataClient.queries.secretSantaQuery
        : dataClient.mutations.secretSantaMutation;
    const result = await operation({ action, input });
    if (result.errors?.length) {
      throw new Error(result.errors.map((error) => error.message).join('; '));
    }
    return result.data;
  }

  if (localAwsBaseUrl) {
    const token = getLocalAwsToken();
    if (!token) throw new Error('Sign in is required for this operation.');
    const response = await fetch(`${localAwsBaseUrl}/api/execute`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action, input }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 401) {
        setLocalAwsToken('');
        try {
          localStorage.removeItem('sss_auth_session_v1');
        } catch {
          // ignore storage errors
        }
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('sss-auth-change'));
        }
      }
      throw new Error(payload.error || 'AWS backend operation failed.');
    }
    return payload.data;
  }

  throw new Error('AWS backend is not configured.');
}

export function runAwsQuery(action, input = {}) {
  return invoke('query', action, input);
}

export function runAwsMutation(action, input = {}) {
  return invoke('mutation', action, input);
}
