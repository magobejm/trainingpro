import { describe, expect, it } from 'vitest';
import { colors } from '@trainerpro/ui';
import { SIDEBAR_LOGOUT_LABEL_COLOR, SIDEBAR_SETTINGS_LABEL_KEY } from './sidebar-footer';

describe('sidebar footer', () => {
  it('paints Cerrar sesión with the same readable inverse text as the rest of the menu', () => {
    expect(SIDEBAR_LOGOUT_LABEL_COLOR).toBe(colors.textInverseMuted);
    expect(SIDEBAR_LOGOUT_LABEL_COLOR).not.toBe(colors.dangerSoft);
  });

  it('gives Ajustes a visible label key', () => {
    expect(SIDEBAR_SETTINGS_LABEL_KEY).toBe('app.nav.settings');
  });
});
