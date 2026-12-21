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
  | 'password'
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
  | 'password'
  | 'physicalTests'
  | 'planning'
  | 'tools'
  | 'volume';

export function dispatchMoreMenu(
  id: MoreMenuId,
  openOverlay: (id: OverlayId) => void,
  openProgress: (mode: ProgressMode) => void,
): void {
  if (id === 'help') openOverlay('help');
  else if (id === 'glossary') openOverlay('glossary');
  else if (id === 'incidents') openOverlay('incidents');
  else if (id === 'calendar') openOverlay('calendar');
  else if (id === 'measures') openOverlay('measures');
  else if (id === 'password') openOverlay('password');
  else if (id === 'physicalTests') openOverlay('physicalTests');
  else if (id === 'planning') openOverlay('planning');
  else if (id === 'library') openOverlay('library');
  else if (id === 'notes') openOverlay('notes');
  else if (id === 'tools') openOverlay('tools');
  else if (id === 'volume') openProgress('volume');
}

export const SLIDE_MS = 420;

export const WEB_BLUR_SM = { backdropFilter: 'blur(16px)' } as unknown as ViewStyle;
