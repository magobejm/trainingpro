const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/pjpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE_BYTES = 1_000_000;
const YOUTUBE_VIDEO_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = new Set(['youtube.com', 'm.youtube.com', 'youtube-nocookie.com']);

export function isHttpUrl(value: null | string | undefined): value is string {
  if (!value) {
    return false;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return false;
  }
  try {
    const { protocol } = new URL(trimmed);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

export async function pickLibraryImageFile(): Promise<File | null> {
  if (typeof document === 'undefined') {
    return null;
  }
  const input = document.createElement('input');
  input.accept = ALLOWED_IMAGE_TYPES.join(',');
  input.type = 'file';
  return new Promise((resolve) => {
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.click();
  });
}

export function validateLibraryImageFile(file: File): null | string {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'coach.library.media.errors.invalidImageType';
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_SIZE_BYTES) {
    return 'coach.library.media.errors.imageTooLarge';
  }
  return null;
}

export function isYouTubeUrl(value: string): boolean {
  return readYouTubeVideoId(value) !== null;
}

export function normalizeYouTubeUrl(value: string): null | string {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  return trimmed;
}

export function toYouTubeEmbedUrl(value: null | string): null | string {
  if (!value) {
    return null;
  }
  const videoId = readYouTubeVideoId(value);
  if (!videoId) {
    return null;
  }
  return `https://www.youtube.com/embed/${videoId}`;
}

export function getYouTubeThumbnailUrl(value: null | string): null | string {
  if (!value) {
    return null;
  }
  const videoId = readYouTubeVideoId(value);
  if (!videoId) {
    return null;
  }
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

export function readYouTubeVideoId(raw: string): null | string {
  if (!isHttpUrl(raw)) {
    return null;
  }
  try {
    const url = new URL(raw.trim());
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    const candidate = extractYouTubeCandidateId(host, url);
    return candidate && YOUTUBE_VIDEO_ID_REGEX.test(candidate) ? candidate : null;
  } catch {
    return null;
  }
}

function extractYouTubeCandidateId(host: string, url: URL): null | string {
  const segments = url.pathname.split('/').filter(Boolean);
  if (host === 'youtu.be') {
    return segments.length === 1 ? (segments[0] ?? null) : null;
  }
  if (!YOUTUBE_HOSTS.has(host)) {
    return null;
  }
  if (url.pathname === '/watch') {
    return url.searchParams.get('v');
  }
  if ((segments[0] === 'embed' || segments[0] === 'shorts') && segments.length === 2) {
    return segments[1] ?? null;
  }
  return null;
}
