import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

type HeaderEntry = { key: string; value: string };
type HeaderRule = { headers: HeaderEntry[]; source: string };
type HostingTarget = { headers: HeaderRule[]; target: string };
type FirebaseConfig = { hosting: HostingTarget[] };

const FIREBASE_JSON_PATH = resolve(__dirname, '../../../../firebase.json');

function loadTargetHeaders(targetName: string): HeaderEntry[] {
  const raw = readFileSync(FIREBASE_JSON_PATH, 'utf8');
  const config = JSON.parse(raw) as FirebaseConfig;
  const target = config.hosting.find((entry) => entry.target === targetName);
  if (!target) {
    throw new Error(`Missing Firebase hosting target: ${targetName}`);
  }
  const catchAll = target.headers.find((rule) => rule.source === '**');
  if (!catchAll) {
    throw new Error(`Missing ** header rule for target: ${targetName}`);
  }
  return catchAll.headers;
}

function parseDirectives(policy: string): Map<string, string[]> {
  const directives = new Map<string, string[]>();
  for (const part of policy.split(';')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const [name, ...sources] = trimmed.split(/\s+/);
    if (name) {
      directives.set(name, sources);
    }
  }
  return directives;
}

describe('Firebase Hosting CSP contract', () => {
  it('enforces blocking Content-Security-Policy on web without Report-Only', () => {
    const headers = loadTargetHeaders('web');
    expect(headers.some((h) => h.key === 'Content-Security-Policy-Report-Only')).toBe(false);

    const csp = headers.find((h) => h.key === 'Content-Security-Policy');
    expect(csp).toBeDefined();

    const directives = parseDirectives(csp!.value);

    expect(directives.get('default-src')).toEqual(["'self'"]);
    expect(directives.get('script-src')).toEqual(["'self'", 'https://challenges.cloudflare.com']);
    expect(directives.get('script-src')).not.toContain("'unsafe-inline'");
    expect(directives.get('script-src')).not.toContain("'unsafe-eval'");

    expect(directives.get('connect-src')).toEqual(
      expect.arrayContaining([
        "'self'",
        'https://*.supabase.co',
        'wss://*.supabase.co',
        'https://*.run.app',
        'https://challenges.cloudflare.com',
      ]),
    );
    expect(directives.get('connect-src')).not.toContain('https:');
    expect(directives.get('connect-src')).not.toContain('wss:');

    expect(directives.get('img-src')).toEqual(
      expect.arrayContaining([
        "'self'",
        'https://*.supabase.co',
        'https://*.run.app',
        'https://img.youtube.com',
        'https://i.ytimg.com',
        'https://images.unsplash.com',
        'blob:',
        'data:',
      ]),
    );
    expect(directives.get('img-src')).not.toContain('https:');

    expect(directives.get('media-src')).toEqual(
      expect.arrayContaining(["'self'", 'https://*.supabase.co', 'https://*.run.app', 'blob:', 'data:']),
    );
    expect(directives.get('media-src')).not.toContain('https:');

    expect(directives.get('frame-src')).toEqual(
      expect.arrayContaining([
        'https://www.youtube.com',
        'https://www.youtube-nocookie.com',
        'https://challenges.cloudflare.com',
      ]),
    );

    expect(directives.get('object-src')).toEqual(["'none'"]);
    expect(directives.get('base-uri')).toEqual(["'self'"]);
    expect(directives.get('form-action')).toEqual(["'self'"]);
    expect(directives.get('frame-ancestors')).toEqual(["'none'"]);
  });

  it('keeps strict blocking Content-Security-Policy on landing', () => {
    const headers = loadTargetHeaders('landing');
    expect(headers.some((h) => h.key === 'Content-Security-Policy-Report-Only')).toBe(false);

    const csp = headers.find((h) => h.key === 'Content-Security-Policy');
    expect(csp).toBeDefined();

    const directives = parseDirectives(csp!.value);
    expect(directives.get('script-src')).toEqual(["'self'"]);
    expect(directives.get('object-src')).toEqual(["'none'"]);
    expect(directives.get('form-action')).toEqual(["'none'"]);
    expect(directives.get('frame-ancestors')).toEqual(["'none'"]);
  });
});
