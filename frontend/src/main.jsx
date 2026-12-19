import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App.jsx';
import { configureAwsBackend, enableLocalAwsBackend } from './services/awsBackend.js';

async function detectLocalAwsBackend() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 900);
  try {
    const res = await fetch('/local-aws/health', {
      cache: 'no-store',
      signal: controller.signal,
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      if (data?.ok) enableLocalAwsBackend('/local-aws');
    }
  } catch {
    // Local AWS backend not running; gracefully fall back to local preview mode
  } finally {
    clearTimeout(timer);
  }
}

async function startApp() {
  try {
    const outputsResponse = await fetch('/amplify_outputs.json', { cache: 'no-store' });
    const contentType = outputsResponse.headers.get('content-type') || '';

    if (outputsResponse.ok && contentType.includes('application/json')) {
      const outputs = await outputsResponse.json();
      if (outputs?.auth?.user_pool_id && outputs?.data?.url) {
        await configureAwsBackend(outputs);
      } else {
        await detectLocalAwsBackend();
      }
    } else {
      await detectLocalAwsBackend();
    }
  } catch {
    await detectLocalAwsBackend();
  }

  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>
  );
}

startApp().catch((error) => {
  console.error('Unable to initialize the application.', error);
  const root = document.getElementById('root');
  if (root) root.textContent = 'Unable to start the application. Please reload and try again.';
});
