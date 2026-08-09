# Release Health Monitor with Sentry Integration

A full-stack Notes CRUD application built with Node/Express and React (Vite). The application is instrumented with Sentry to enable issue tracking, release health monitoring, source map debugging, and alerts.

---

## Setup and Running Instructions

### 1. Prerequisites
Ensure you have **Node.js** (v18+) and **npm** installed.

### 2. Sentry Project Configuration
1. Sign up for a free developer account on [Sentry.io](https://sentry.io/).
2. Create **two separate projects**:
   - A **React** project for the frontend.
   - A **Node.js (Express)** project for the backend.
3. Obtain the **DSN** strings for both projects.
4. Generate a Sentry **Auth Token** with `project:write` permissions for uploading source maps.
5. Create a `.env` file in the root of this project by copying `.env.example` and filling in the values:
   ```bash
   cp .env.example .env
   ```

### 3. Installation
Install dependencies for both projects. In the root directory, run:
```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 4. Running the Application
To run the project locally, start the backend and frontend servers in separate terminals.

**Start the Backend API:**
```bash
cd backend
# Set SENTRY_DSN in your environment or load it from the root .env
npm start
```
The backend server runs on `http://localhost:5000`.

**Start the Frontend SPA:**
```bash
cd frontend
# Vite will pick up the VITE_SENTRY_DSN from the root .env
npm run dev
```
The frontend application runs on `http://localhost:3000` (or `http://localhost:5173`).

### 5. Automated CRUD Verification Testing
To quickly verify that all 5 CRUD endpoints are functioning correctly, you can run the automated test suite in the root directory:
```bash
node verify-endpoints.js
```
This script will automatically start the backend server on a test port, execute mock HTTP requests against all CRUD routes, validate the response payloads, check correct HTTP status codes, and shut down gracefully.

---

## Triggering Simulated Errors

The application features a built-in **Sentry Error Simulator** card on the control panel. The buttons dynamically change based on the active release version injected during the build.

### 1. Unhandled Exception (v1.0.0 Frontend)
- **Goal**: Trigger an unhandled error captured by Sentry with full source map de-obfuscation.
- **Trigger**: Click the red button **"Trigger Unhandled Exception (v1.0.0)"**.
- **Action**: It throws `new Error('Intentional Unhandled Exception!')` inside `App.jsx`, crashing the React render/event loop. Sentry captures this automatically.
- **Sentry Verification**: View this under the `v1.0.0` release tag. You will see a readable stack trace pointing to `App.jsx` instead of a compiled build file.

### 2. Unhandled Async Rejection (v1.0.0 Backend)
- **Goal**: Trigger an unhandled promise rejection in the Node backend.
- **Trigger**: Click the red button **"Trigger Backend Async Rejection (v1.0.0)"**.
- **Action**: The frontend sends a GET request to `/api/error/unhandled-async`. The Express route triggers `Promise.reject(new Error('Intentional Backend Async Rejection!'))`.
- **Sentry Verification**: Sentry captures the rejection on the backend under the `v1.0.0` backend release.

### 3. Handled Exception (v1.1.0 Frontend)
- **Goal**: Trigger an error captured manually within a `try...catch` block.
- **Trigger**: Click the blue button **"Trigger Handled Exception (v1.1.0+)"**.
- **Action**: It executes:
  ```javascript
  try {
    throw new Error('Intentional Handled Exception!');
  } catch (error) {
    Sentry.captureException(error);
  }
  ```
- **Sentry Verification**: Reported manually to Sentry under the `v1.1.0` release.

### 4. Release v1.1.1 (Bug Fix)
- **Goal**: Update the release to `v1.1.1` where the unhandled exception bug is resolved.
- **Trigger**: Re-build the app with `VITE_SENTRY_RELEASE=release-health-monitor-frontend@1.1.1`.
- **Action**: Clicking the unhandled error button will gracefully show a toast notification instead of throwing a crashing error, increasing the **Crash-Free Session Rate**.

---

## Build and Source Map Upload Automation

Vite compiles JavaScript into minified bundles. To make stack traces readable:
1. Vite is configured with `sourcemap: true` in `vite.config.js`.
2. Build commands can use the Sentry CLI to compile and upload source maps:
   ```bash
   # 1. Set the release version
   export SENTRY_RELEASE=release-health-monitor-frontend@1.1.1
   
   # 2. Build production assets
   npm run build
   
   # 3. Create release and upload source maps using sentry-cli
   sentry-cli releases new "$SENTRY_RELEASE"
   sentry-cli releases files "$SENTRY_RELEASE" upload-sourcemaps ./dist --rewrite
   sentry-cli releases finalize "$SENTRY_RELEASE"
   ```

---

## Release Health & Alerts Setup

### 1. Release Health Session Tracking
Session tracking is enabled by default in the initialization using `autoSessionTracking: true`. As users interact with the app, session statistics (such as crash-free session and user rates) are logged on the **Releases** tab in Sentry. Compare version `v1.1.0` and `v1.1.1` to see the improvements in the crash-free rate after resolving the unhandled error.

### 2. Configure an Alert Rule
1. Navigate to the **Alerts** page in Sentry.
2. Click **Create Alert**.
3. Select **Issues** or **Errors** category.
4. Set the condition: **"The number of errors is more than 5 in 1 hour"**.
5. Set actions to send notifications to your preferred destination (e.g., email or Slack integration).
6. Save the alert rule.

### 3. Firing the Alert
1. Run the application locally.
2. Click the **"Trigger Handled Exception (v1.1.0+)"** button more than 5 times within a minute.
3. This fires a spike of errors, triggering the active Sentry alert and dispatching the notification.

