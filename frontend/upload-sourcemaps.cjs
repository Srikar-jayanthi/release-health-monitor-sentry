const { execSync } = require('child_process');
const pkg = require('./package.json');

// Formulate Sentry release version tag
const release = process.env.SENTRY_RELEASE || `release-health-monitor-frontend@${pkg.version}`;

// Skip if Auth Token is missing to prevent build crash in non-sentry configured local environments
if (!process.env.SENTRY_AUTH_TOKEN) {
  console.warn('SENTRY_AUTH_TOKEN is not set. Skipping Sentry source map upload.');
  process.exit(0);
}

try {
  console.log(`Creating Sentry release: ${release}`);
  execSync(`sentry-cli releases new "${release}"`, { stdio: 'inherit' });

  console.log(`Uploading source maps to release ${release}...`);
  execSync(`sentry-cli releases files "${release}" upload-sourcemaps ./dist --rewrite`, { stdio: 'inherit' });

  console.log(`Finalizing Sentry release: ${release}`);
  execSync(`sentry-cli releases finalize "${release}"`, { stdio: 'inherit' });

  console.log('Sentry source map automation completed successfully.');
} catch (error) {
  console.error('Sentry source map upload failed:', error.message);
  process.exit(1);
}
