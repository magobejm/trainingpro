import { describe, expect, it } from 'vitest';
import i18n, { loadLanguageResources } from './index';

describe('i18n lazy language loading', () => {
  it('initializes synchronously with es only and dynamically loads en resources', async () => {
    expect(i18n.language).toBe('es');
    expect(i18n.hasResourceBundle('es', 'common')).toBe(true);
    expect(i18n.hasResourceBundle('en', 'common')).toBe(false);
    expect(i18n.t('routineVersions.close')).toBe('Cerrar');

    await loadLanguageResources('es');
    expect(i18n.hasResourceBundle('en', 'common')).toBe(false);

    await loadLanguageResources('en');
    expect(i18n.hasResourceBundle('en', 'common')).toBe(true);

    const enT = i18n.getFixedT('en', 'common');
    expect(enT('routineVersions.close')).toBe('Close');
    expect(enT('progressDashboard.emptyRoutines')).toBeTruthy();
  });
});
