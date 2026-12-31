import { describe, expect, it } from 'vitest';
import { signedOutRedirect } from './signed-out-location';

describe('signedOutRedirect', () => {
  it('sends a chat URL with a client back to login', () => {
    expect(signedOutRedirect('/coach/chat', '?client=abc')).toBe('/login');
  });

  it('stays on login when the address is already the login screen', () => {
    expect(signedOutRedirect('/login', '')).toBeNull();
  });

  it('drops leftover query parameters from the login address', () => {
    expect(signedOutRedirect('/login', '?client=abc')).toBe('/login');
  });
});
