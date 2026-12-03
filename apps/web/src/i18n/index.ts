import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import esCommon from './locales/es/common.json';
import { progressDashboardEs } from '../screens/coach/progress/dashboard.locale';

const resources = {
  es: { common: { ...esCommon, progressDashboard: progressDashboardEs } },
};

const UI_LANGUAGE = 'es';

function applyDocumentLanguage(lng: string): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lng;
  document.documentElement.setAttribute('translate', 'no');
}

const initPromise = i18next
  .use(initReactI18next)
  .init({
    resources,
    lng: UI_LANGUAGE,
    fallbackLng: UI_LANGUAGE,
    defaultNS: 'common',
    interpolation: { escapeValue: false },
  })
  .then(() => applyDocumentLanguage(UI_LANGUAGE));

export async function loadLanguageResources(lng: 'en' | 'es'): Promise<void> {
  await initPromise;
  if (lng !== 'en') return;
  const [{ default: enCommon }, { progressDashboardEn }] = await Promise.all([
    import('./locales/en/common.json'),
    import('../screens/coach/progress/dashboard.locale'),
  ]);
  i18next.addResourceBundle('en', 'common', { ...enCommon, progressDashboard: progressDashboardEn }, true, true);
}

export default i18next;
