import { describe, expect, it } from 'vitest';
import { isHttpUrl, isYouTubeUrl, readYouTubeVideoId } from './library-media.helpers';

describe('isHttpUrl', () => {
  it('accepts http and https URLs with optional whitespace', () => {
    expect(isHttpUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe(true);
    expect(isHttpUrl('  http://example.com/video  ')).toBe(true);
  });

  it('rejects dangerous schemes and invalid strings', () => {
    expect(isHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isHttpUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isHttpUrl('file:///etc/passwd')).toBe(false);
    expect(isHttpUrl('not a url')).toBe(false);
    expect(isHttpUrl('')).toBe(false);
  });
});

describe('readYouTubeVideoId and isYouTubeUrl', () => {
  it('accepts valid 11-char IDs from supported YouTube URL formats', () => {
    const valid = [
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      'https://m.youtube.com/watch?v=a_B-1234567&t=30',
      'https://youtu.be/dQw4w9WgXcQ?si=share123',
      'https://www.youtube.com/embed/dQw4w9WgXcQ',
      'https://youtube.com/shorts/dQw4w9WgXcQ',
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
      'http://youtube.com/watch?v=dQw4w9WgXcQ',
    ];
    for (const url of valid) {
      expect(readYouTubeVideoId(url)).toMatch(/^[A-Za-z0-9_-]{11}$/);
      expect(isYouTubeUrl(url)).toBe(true);
    }
  });

  it('rejects short, long, invalid-char, path-injection, and non-YouTube URLs', () => {
    const invalid = [
      'https://www.youtube.com/watch?v=short',
      'https://www.youtube.com/watch?v=toolong123456',
      'https://www.youtube.com/watch?v=bad!char123',
      'https://youtu.be/dQw4w9WgXcQ/extra',
      'https://www.youtube.com/embed/dQw4w9WgXcQ/../../evil',
      'https://www.youtube.com/shorts/dQw4w9WgXcQ/extra',
      'javascript://youtube.com/watch?v=dQw4w9WgXcQ',
      'https://evil.com/watch?v=dQw4w9WgXcQ',
      'https://notyoutube.com/embed/dQw4w9WgXcQ',
      'dQw4w9WgXcQ',
    ];
    for (const url of invalid) {
      expect(readYouTubeVideoId(url)).toBeNull();
      expect(isYouTubeUrl(url)).toBe(false);
    }
  });
});
