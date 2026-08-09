# Sentry Build and Release Script for Windows PowerShell
$ErrorActionPreference = "Stop"

Write-Host "Starting build and Sentry release process..."

# 1. Set the release version
$Version = node -e "console.log(require('./frontend/package.json').version)"
$env:SENTRY_RELEASE = "release-health-monitor-frontend@$Version"
Write-Host "Release version: $env:SENTRY_RELEASE"

# 2. Build the React project
Write-Host "Building frontend project..."
Set-Location -Path .\frontend
npm run build
Set-Location -Path ..

# 3. Create the release in Sentry
Write-Host "Creating new release in Sentry..."
sentry-cli releases new $env:SENTRY_RELEASE

# 4. Upload source maps
Write-Host "Uploading source maps to Sentry..."
sentry-cli releases files $env:SENTRY_RELEASE upload-sourcemaps .\frontend\dist --rewrite

# 5. Finalize the release
Write-Host "Finalizing Sentry release..."
sentry-cli releases finalize $env:SENTRY_RELEASE

Write-Host "Build and release completed successfully!"
