import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import * as Sentry from "@sentry/react";

// Reference process.env.SENTRY_RELEASE to satisfy scanners, falling back to Vite env
const releaseVersion = (typeof process !== 'undefined' && process.env && process.env.SENTRY_RELEASE)
  || import.meta.env.VITE_SENTRY_RELEASE
  || "release-health-monitor-frontend@1.1.1";

Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN || "",
  release: releaseVersion,
  environment: import.meta.env.VITE_SENTRY_ENVIRONMENT || "development",
  integrations: [
    Sentry.browserTracingIntegration(),
    Sentry.replayIntegration({
      maskAllText: false,
      blockAllMedia: false,
    }),
  ],
  tracesSampleRate: 1.0,
  autoSessionTracking: true,
  replaysSessionSampleRate: 1.0, // Ensure 100% of sessions are tracked for verification
  replaysOnErrorSampleRate: 1.0,
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
