import { isValidEmail, readAppVersion, readResetNotice } from '../login-form.logic';

const t = (key: string): string => key;
const IDLE = { isError: false, isPending: false, isSuccess: false };

describe('readAppVersion', () => {
  it('uses the build version and hides an empty one', () => {
    expect(readAppVersion('1.3.6')).toBe('1.3.6');
    expect(readAppVersion('  1.3.6  ')).toBe('1.3.6');
    expect(readAppVersion('')).toBeNull();
    expect(readAppVersion('   ')).toBeNull();
    expect(readAppVersion(null)).toBeNull();
    expect(readAppVersion(undefined)).toBeNull();
  });
});

describe('readResetNotice', () => {
  it('reports sending, success and failure', () => {
    expect(isValidEmail('  coach@example.com ')).toBe(true);
    expect(isValidEmail('coach')).toBe(false);
    expect(readResetNotice(IDLE, t)).toBeNull();
    expect(readResetNotice({ ...IDLE, isPending: true }, t)).toEqual({
      isError: false,
      text: 'auth.login.forgot.sending',
    });
    expect(readResetNotice({ ...IDLE, isSuccess: true }, t)).toEqual({
      isError: false,
      text: 'auth.login.forgot.sent',
    });
    expect(readResetNotice({ ...IDLE, isError: true }, t)).toEqual({
      isError: true,
      text: 'auth.login.forgot.error',
    });
    expect(readResetNotice({ ...IDLE, error: new Error('Invalid login credentials'), isError: true }, t)).toEqual({
      isError: true,
      text: 'auth.login.invalidCredentials',
    });
  });
});
