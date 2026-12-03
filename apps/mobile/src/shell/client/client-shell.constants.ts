import type { ViewStyle } from 'react-native';

export type OverlayId =
  | 'help'
  | 'glossary'
  | 'calendar'
  | 'incidents'
  | 'library'
  | 'measures'
  | 'mood'
  | 'notes'
  | 'nutrition'
  | 'shopping'
  | 'physicalTests'
  | 'planning'
  | 'profile'
  | 'progress'
  | 'routine'
  | 'routineDay'
  | 'scheduledTest'
  | 'session'
  | 'tools'
  | null;

export type ProgressMode = 'progress' | 'volume';

export type TabId = 'chat' | 'home' | 'more';

export type MoreMenuId =
  | 'calendar'
  | 'glossary'
  | 'help'
  | 'incidents'
  | 'library'
  | 'measures'
  | 'notes'
  | 'physicalTests'
  | 'planning'
  | 'tools'
  | 'volume';

export const SLIDE_MS = 420;

export const WEB_BLUR_SM = { backdropFilter: 'blur(16px)' } as unknown as ViewStyle;
