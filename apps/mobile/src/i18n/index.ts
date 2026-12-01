import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import enCommon from './locales/en/common.json';
import esCommon from './locales/es/common.json';
import { progressDashboardEn, progressDashboardEs } from '@trainerpro/shared';
import { coachWorkspaceLocale } from './coach-workspace.locale';
import { useClientPreferencesStore } from '../store/client-preferences.store';
import type { AppLanguage } from '../features/timers/rest-sound.types';

export { getCurrentLocale } from './locale';

const resources = {
  en: { common: { ...enCommon, progressDashboard: progressDashboardEn, ...coachWorkspaceLocale('en') } },
  es: { common: { ...esCommon, progressDashboard: progressDashboardEs, ...coachWorkspaceLocale('es') } },
} as const;

const DEFAULT_LANGUAGE: AppLanguage = 'es';

function applyDocumentLanguage(lng: string): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lng;
  document.documentElement.setAttribute('translate', 'no');
}

function syncLanguage(lng: AppLanguage): void {
  applyDocumentLanguage(lng);
  if (i18next.isInitialized && i18next.language !== lng) {
    void i18next.changeLanguage(lng);
  }
}

const initialLanguage = useClientPreferencesStore.getState().language ?? DEFAULT_LANGUAGE;

void i18next
  .use(initReactI18next)
  .init({
    resources,
    lng: initialLanguage,
    fallbackLng: DEFAULT_LANGUAGE,
    defaultNS: 'common',
    interpolation: { escapeValue: false },
  })
  .then(() => syncLanguage(useClientPreferencesStore.getState().language));

useClientPreferencesStore.persist.onFinishHydration((state) => {
  syncLanguage(state.language);
});

useClientPreferencesStore.subscribe((state, prevState) => {
  if (state.language !== prevState.language) {
    syncLanguage(state.language);
  }
});

export default i18next;
