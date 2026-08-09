#!/bin/bash

# Exit immediately if any command fails
set -e

echo "Starting build and Sentry release process..."

# 1. Set the release version
export SENTRY_RELEASE=release-health-monitor-frontend@$(node -p "require('./frontend/package.json').version")
echo "Release version: $SENTRY_RELEASE"

# 2. Build the React project
echo "Building frontend project..."
cd frontend
npm run build
cd ..

# 3. Create the release in Sentry
echo "Creating new release in Sentry: $SENTRY_RELEASE"
sentry-cli releases new "$SENTRY_RELEASE"

# 4. Upload source maps
echo "Uploading source maps to Sentry..."
sentry-cli releases files "$SENTRY_RELEASE" upload-sourcemaps ./frontend/dist --rewrite

# 5. Finalize the release
echo "Finalizing Sentry release..."
sentry-cli releases finalize "$SENTRY_RELEASE"

echo "Build and release completed successfully!"
