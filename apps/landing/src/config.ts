const env = import.meta.env;

export const config = {
  siteUrl: env.VITE_SITE_URL || 'https://trainerpro-landing.web.app',
  coachWebUrl: env.VITE_COACH_WEB_URL || 'https://trainerpro-prod.web.app',
  mobileWebUrl: env.VITE_MOBILE_WEB_URL || 'https://trainer-pro-mobile.expo.app',
  apkUrl: env.VITE_APK_URL || 'https://github.com/magobejm/trainerpro-releases/releases/latest/download/trainerpro.apk',
  apkVersion: env.VITE_APK_VERSION || '1.3.4',
  apkSize: env.VITE_APK_SIZE || '95 MB',
  contactEmail: env.VITE_CONTACT_EMAIL || 'jose_manuel_gonzalez_benito@hotmail.com',
};

export const brand = {
  primary: '#2563eb',
  primarySoft: '#eff6ff',
  violet: '#7C5CFF',
  bg: '#F5F6FA',
  border: '#E6E8F0',
  text: '#0E1525',
  muted: '#5B6478',
  success: '#0E9F6E',
  successSoft: '#E6F7F0',
  warning: '#B45309',
  warningSoft: '#FEF3E2',
  logoBlue: '#2563EB',
};
