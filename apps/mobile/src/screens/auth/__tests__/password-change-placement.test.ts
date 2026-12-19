import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { dispatchMoreMenu } from '../../../shell/client/client-shell.constants';

const srcRoot = resolve(__dirname, '../../..');

function readSource(relativePath: string): string {
  return readFileSync(resolve(srcRoot, relativePath), 'utf8');
}

describe('password change placement across roles (#233)', () => {
  it('removes PasswordChangeForm from client profile, coach account, and admin subscription', () => {
    for (const file of [
      'shell/client/ClientShellPanels.tsx',
      'features/coach/CoachSettingsScreen.tsx',
      'shell/admin/AdminSubscriptionScreen.tsx',
    ]) {
      const source = readSource(file);
      expect(source).not.toContain('PasswordChangeForm');
    }
  });

  it('keeps PasswordChangeForm in mandatory temp-password and dedicated ChangePasswordScreen', () => {
    expect(readSource('screens/auth/MustChangePasswordScreen.tsx')).toContain('<PasswordChangeForm />');
    expect(readSource('screens/auth/ChangePasswordScreen.tsx')).toContain('<PasswordChangeForm />');
  });

  it('wires separate password change entry for client, coach, and admin', () => {
    const openOverlay = jest.fn();
    const openProgress = jest.fn();
    dispatchMoreMenu('password', openOverlay, openProgress);
    expect(openOverlay).toHaveBeenCalledWith('password');
    expect(openProgress).not.toHaveBeenCalled();

    expect(readSource('shell/client/MoreScreen.tsx')).toContain("id: 'password'");
    expect(readSource('shell/client/ClientShell.tsx')).toContain("st.overlay === 'password'");
    expect(readSource('shell/coach/CoachShell.tsx')).toContain("'passwordChange'");
    expect(readSource('features/coach/CoachFeatureScreen.tsx')).toContain("props.feature === 'passwordChange'");
    expect(readSource('shell/admin/AdminShell.tsx')).toContain("id: 'password'");
  });

  it('defines admin password tab translations in es and en locales', () => {
    const es = JSON.parse(readSource('i18n/locales/es/common.json')) as Record<string, string>;
    const en = JSON.parse(readSource('i18n/locales/en/common.json')) as Record<string, string>;
    expect(es['mobile.admin.tab.password']).toBe('Contraseña');
    expect(en['mobile.admin.tab.password']).toBe('Password');
  });
});
