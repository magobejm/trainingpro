import i18next from 'i18next';

export function getCurrentLocale(): string {
  const lang = i18next.language;
  if (typeof lang === 'string' && lang.startsWith('en')) {
    return 'en-US';
  }
  return 'es-ES';
}
