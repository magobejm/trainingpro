import {
  LOGIN_FAILURES_BEFORE_CAPTCHA,
  clearLoginFailures,
  isAuthRateLimited,
  loginCaptchaRequired,
  mapLoginError,
  readLoginFailures,
  recordLoginFailure,
} from '../login-guard';

describe('login guard', () => {
  const email = 'coach1@example.com';

  afterEach(() => {
    clearLoginFailures(email);
  });

  it('asks for a captcha only after several failures', () => {
    expect(loginCaptchaRequired(LOGIN_FAILURES_BEFORE_CAPTCHA - 1)).toBe(false);
    expect(loginCaptchaRequired(LOGIN_FAILURES_BEFORE_CAPTCHA)).toBe(true);
  });

  it('counts failures for the same email and clears them', () => {
    expect(readLoginFailures(email)).toBe(0);
    for (let attempt = 0; attempt < LOGIN_FAILURES_BEFORE_CAPTCHA; attempt += 1) {
      recordLoginFailure(`  ${email.toUpperCase()} `);
    }
    expect(readLoginFailures(email)).toBe(LOGIN_FAILURES_BEFORE_CAPTCHA);
    clearLoginFailures(email);
    expect(readLoginFailures(email)).toBe(0);
  });

  it('recognizes a rate-limit message from the auth server', () => {
    expect(isAuthRateLimited('Request rate limit reached')).toBe(true);
    expect(isAuthRateLimited('Invalid login credentials')).toBe(false);
  });

  it('translates captcha and rate-limit failures', () => {
    const translate = (key: string) => key;
    expect(mapLoginError(null, translate)).toBeNull();
    expect(mapLoginError(new Error('captcha_required'), translate)).toBe('auth.login.captchaRequired');
    expect(mapLoginError(new Error('Request rate limit reached'), translate)).toBe('auth.login.tooManyAttempts');
    expect(mapLoginError(new Error('Invalid login credentials'), translate)).toBe('Invalid login credentials');
  });
});
