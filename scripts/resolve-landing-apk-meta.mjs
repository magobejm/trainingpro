import { appendFileSync } from 'node:fs';

const DEFAULT_RELEASES_REPO = 'magobejm/trainerpro-releases';
const DEFAULT_APK_ASSET_NAME = 'trainerpro.apk';
const DEFAULT_APK_VERSION = '1.3.1';
const DEFAULT_APK_SIZE = '95 MB';
const FETCH_TIMEOUT_MS = 8000;
const BYTES_PER_MB = 1024 * 1024;

function readEnv(name, fallback) {
  const value = process.env[name]?.trim();
  return value ? value : fallback;
}

function formatApkSize(bytes) {
  return `${Number((bytes / BYTES_PER_MB).toFixed(1))} MB`;
}

function extractReleaseMetadata(release, assetName) {
  const rawTag = typeof release?.tag_name === 'string' ? release.tag_name.trim() : '';
  const version = rawTag.replace(/^v/i, '').trim();
  const assets = Array.isArray(release?.assets) ? release.assets : [];
  const asset =
    assets.find((item) => item?.name === assetName) ??
    assets.find((item) => typeof item?.name === 'string' && item.name.toLowerCase().endsWith('.apk'));
  const size = typeof asset?.size === 'number' && asset.size > 0 ? formatApkSize(asset.size) : '';
  return { version, size };
}

async function fetchLatestRelease(releasesRepo) {
  const url = `https://api.github.com/repos/${releasesRepo}/releases/latest`;
  const response = await fetch(url, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'trainerpro-landing-ci',
    },
  });
  if (!response.ok) {
    throw new Error(`GitHub API responded with ${response.status}`);
  }
  return response.json();
}

async function resolveApkMetadata() {
  const releasesRepo = readEnv('RELEASES_REPO', DEFAULT_RELEASES_REPO);
  const assetName = readEnv('APK_ASSET_NAME', DEFAULT_APK_ASSET_NAME);
  const fallbackVersion = readEnv('FALLBACK_APK_VERSION', DEFAULT_APK_VERSION);
  const fallbackSize = readEnv('FALLBACK_APK_SIZE', DEFAULT_APK_SIZE);

  try {
    const release = await fetchLatestRelease(releasesRepo);
    const extracted = extractReleaseMetadata(release, assetName);
    const version = extracted.version || fallbackVersion;
    const size = extracted.size || fallbackSize;
    const source = extracted.version && extracted.size ? 'github-release' : 'fallback';
    return { version, size, source };
  } catch {
    return { version: fallbackVersion, size: fallbackSize, source: 'fallback' };
  }
}

const result = await resolveApkMetadata();
const githubOutput = process.env.GITHUB_OUTPUT?.trim();
if (githubOutput) {
  appendFileSync(githubOutput, `version=${result.version}\nsize=${result.size}\n`, 'utf8');
}
process.stdout.write(`${JSON.stringify(result)}\n`);
