export type LibraryTabId = 'cardio' | 'isometric' | 'mobility' | 'plio' | 'sport' | 'strength';

export type LibraryTab = {
  id: LibraryTabId;
  labelKey: string;
};

export const LIBRARY_TABS: LibraryTab[] = [
  { id: 'strength', labelKey: 'client.library.tabs.strength' },
  { id: 'cardio', labelKey: 'client.library.tabs.cardio' },
  { id: 'plio', labelKey: 'client.library.tabs.plio' },
  { id: 'mobility', labelKey: 'client.library.tabs.mobility' },
  { id: 'isometric', labelKey: 'client.library.tabs.isometric' },
  { id: 'sport', labelKey: 'client.library.tabs.sport' },
];

export type LibraryBadgeTone = { bg: string; text: string };

const LIBRARY_TYPE_BADGE_LIGHT: Record<LibraryTabId, LibraryBadgeTone> = {
  cardio: { bg: '#ffedd5', text: '#9a3412' },
  isometric: { bg: '#ccfbf1', text: '#115e59' },
  mobility: { bg: '#dcfce7', text: '#166534' },
  plio: { bg: '#fef3c7', text: '#92400e' },
  sport: { bg: '#fce7f3', text: '#be185d' },
  strength: { bg: '#e0e7ff', text: '#3730a3' },
};

const LIBRARY_TYPE_BADGE_DARK: Record<LibraryTabId, LibraryBadgeTone> = {
  cardio: { bg: '#431407', text: '#fdba74' },
  isometric: { bg: '#042f2e', text: '#5eead4' },
  mobility: { bg: '#052e16', text: '#86efac' },
  plio: { bg: '#422006', text: '#fde047' },
  sport: { bg: '#500724', text: '#f9a8d4' },
  strength: { bg: '#1e1b4b', text: '#a5b4fc' },
};

export const LIBRARY_TYPE_BADGE: Record<LibraryTabId, LibraryBadgeTone> = LIBRARY_TYPE_BADGE_LIGHT;

export function getLibraryTypeBadge(tab: LibraryTabId, isDark = false): LibraryBadgeTone {
  return isDark ? LIBRARY_TYPE_BADGE_DARK[tab] : LIBRARY_TYPE_BADGE_LIGHT[tab];
}

export type LibraryDisplayItem = {
  coachInstructions?: null | string;
  description?: null | string;
  equipment?: null | string;
  icon?: string;
  id: string;
  instructions?: null | string;
  isometricType?: null | string;
  mediaType?: null | string;
  mediaUrl?: null | string;
  methodType?: null | string;
  mobilityType?: null | string;
  muscleGroups?: Array<{ id: string; label: string }>;
  name: string;
  notes?: null | string;
  plioType?: null | string;
  scope: string;
  youtubeUrl?: null | string;
};

export function getItemTypeChip(item: LibraryDisplayItem): null | string {
  return item.methodType ?? item.plioType ?? item.mobilityType ?? item.isometricType ?? item.icon ?? null;
}

/** Misma normalización que la API: sin tildes, mayúsculas ni signos. */
export function normalizeLibrarySearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
}

export function filterLibraryItems<T extends { name: string }>(items: T[], search: string): T[] {
  const needle = normalizeLibrarySearch(search);
  if (!needle) return items;
  return items.filter((item) => normalizeLibrarySearch(item.name).includes(needle));
}
