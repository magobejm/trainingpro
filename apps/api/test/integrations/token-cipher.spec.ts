import { createHmac } from 'node:crypto';
import { decryptToken, encryptToken, readState, safeSecretEqual, signState } from '../../src/common/crypto/token-cipher';

describe('integration tokens', () => {
  const secret = 'integrations-test-secret';

  it('round-trips a token and rejects a tampered payload', () => {
    const encoded = encryptToken('access-token', secret);
    expect(decryptToken(encoded, secret)).toBe('access-token');
    expect(() => decryptToken(`${encoded}x`, secret)).toThrow();
  });

  it('signs and reads OAuth state within TTL and rejects expired, malformed, or tampered states', () => {
    const now = 1_700_000_000_000;
    const token = signState({ clientId: 'abc', provider: 'polar' }, secret, 10 * 60 * 1000, now);
    expect(readState(token, secret, now + 5 * 60 * 1000)).toEqual({ clientId: 'abc', provider: 'polar' });
    expect(readState(token, secret, now + 10 * 60 * 1000)).toBeNull();
    expect(readState(token, secret, now + 10 * 60 * 1000 + 1000)).toBeNull();
    expect(readState(`${token}x`, secret, now)).toBeNull();
    expect(readState(`${token}.extra`, secret, now)).toBeNull();

    const badJsonEncoded = Buffer.from('{not-json').toString('base64url');
    const badJsonSig = createHmac('sha256', secret).update(badJsonEncoded).digest('base64url');
    expect(readState(`${badJsonEncoded}.${badJsonSig}`, secret, now)).toBeNull();
  });

  it('compares secrets in constant time with safeSecretEqual', () => {
    expect(safeSecretEqual('my-secret', 'my-secret')).toBe(true);
    expect(safeSecretEqual('my-secret', 'my-secrex')).toBe(false);
    expect(safeSecretEqual('my-secret', 'short')).toBe(false);
    expect(safeSecretEqual(undefined, 'my-secret')).toBe(false);
    expect(safeSecretEqual('my-secret', undefined)).toBe(false);
    expect(safeSecretEqual('', '')).toBe(false);
  });
});
