import type { ClientManagementSectionView } from '../../../data/hooks/useClientManagementSections';
import { SECTIONS, type SectionId, type SectionItem } from './ClientProfileSectionsBoard.types';

export type SectionLists = {
  activeSections: SectionItem[];
  archivedSections: SectionItem[];
};

export function buildSectionLists(items: ClientManagementSectionView[]): SectionLists {
  const active = items
    .filter((item) => !item.archived)
    .sort(compareByOrder)
    .map((item) => findSection(item.code))
    .filter(isDefined);
  const archived = items
    .filter((item) => item.archived)
    .sort(compareByOrder)
    .map((item) => findSection(item.code))
    .filter(isDefined);
  return { activeSections: active, archivedSections: archived };
}

export function archiveSection(items: ClientManagementSectionView[], id: SectionId): ClientManagementSectionView[] {
  const next = items.map((item) => (item.code === id ? { ...item, archived: true } : item));
  return normalizeOrder(next);
}

export function restoreSection(items: ClientManagementSectionView[], id: SectionId): ClientManagementSectionView[] {
  const next = items.map((item) => (item.code === id ? { ...item, archived: false } : item));
  return normalizeOrder(next);
}

export function reorderSections(
  items: ClientManagementSectionView[],
  draggedId: SectionId,
  targetId: SectionId,
): ClientManagementSectionView[] {
  if (draggedId === targetId) return items;
  const active = items.filter((item) => !item.archived).sort(compareByOrder);
  const archived = items.filter((item) => item.archived).sort(compareByOrder);
  const from = active.findIndex((item) => item.code === draggedId);
  const to = active.findIndex((item) => item.code === targetId);
  if (from < 0 || to < 0) return items;
  const nextActive = [...active];
  const [moving] = nextActive.splice(from, 1);
  if (!moving) return items;
  nextActive.splice(to, 0, moving);
  return normalizeOrder([...nextActive, ...archived]);
}

export function reorderSectionsByActiveIndex(
  items: ClientManagementSectionView[],
  fromIndex: number,
  toIndex: number,
): ClientManagementSectionView[] {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return items;
  const active = items.filter((item) => !item.archived).sort(compareByOrder);
  const archived = items.filter((item) => item.archived).sort(compareByOrder);
  if (fromIndex >= active.length || toIndex >= active.length) return items;
  const nextActive = [...active];
  const [moving] = nextActive.splice(fromIndex, 1);
  if (!moving) return items;
  nextActive.splice(toIndex, 0, moving);
  return normalizeOrder([...nextActive, ...archived]);
}

export function normalizeOrder(items: ClientManagementSectionView[]): ClientManagementSectionView[] {
  return items.map((item, index) => ({ ...item, sortOrder: index }));
}

export type SectionGroupId = 'attention' | 'plans' | 'tracking' | 'history';

export type SectionActionSignals = {
  hasNextWeekLoad: boolean;
  hasNutritionPlan: boolean;
  hasTrainingPlan: boolean;
  openIncidentsCount: number;
  unreadChat: boolean;
  upcomingTestSoon: boolean;
};

export type SectionGroup = {
  id: SectionGroupId;
  items: SectionItem[];
  titleKey: string;
};

const ATTENTION_RULES: Array<{ id: SectionId; when: (signals: SectionActionSignals) => boolean }> = [
  { id: 'incidents', when: (s) => s.openIncidentsCount > 0 },
  { id: 'chat', when: (s) => s.unreadChat },
  { id: 'mood', when: (s) => s.hasNextWeekLoad },
  { id: 'tests', when: (s) => s.upcomingTestSoon },
  { id: 'training', when: (s) => !s.hasTrainingPlan },
  { id: 'nutrition', when: (s) => !s.hasNutritionPlan },
];

const PLAN_ORDER: SectionId[] = ['training', 'nutrition', 'planning'];
const TRACKING_ORDER: SectionId[] = ['progress', 'mood', 'volume', 'anthropometrics', 'tests', 'external'];
const HISTORY_ORDER: SectionId[] = ['chat', 'incidents', 'timeline', 'compare'];

export function groupSectionsByAction(activeSections: SectionItem[], signals: SectionActionSignals): SectionGroup[] {
  const byId = new Map(activeSections.map((item) => [item.id, item]));
  const used = new Set<SectionId>();
  const take = (ids: SectionId[]): SectionItem[] =>
    ids.flatMap((id) => {
      if (used.has(id)) return [];
      const found = byId.get(id);
      if (!found) return [];
      used.add(id);
      return [found];
    });
  const attentionIds = ATTENTION_RULES.filter((rule) => rule.when(signals)).map((rule) => rule.id);
  const attention = take(attentionIds);
  const plans = take(PLAN_ORDER);
  const tracking = take(TRACKING_ORDER);
  const historyBase = take(HISTORY_ORDER);
  const remaining = activeSections.filter((item) => !used.has(item.id));
  const groups: SectionGroup[] = [
    { id: 'attention', items: attention, titleKey: 'coach.clientProfile.sections.groups.attention' },
    { id: 'plans', items: plans, titleKey: 'coach.clientProfile.sections.groups.plans' },
    { id: 'tracking', items: tracking, titleKey: 'coach.clientProfile.sections.groups.tracking' },
    { id: 'history', items: [...historyBase, ...remaining], titleKey: 'coach.clientProfile.sections.groups.history' },
  ];
  return groups.filter((group) => group.items.length > 0 || group.id === 'plans');
}

function compareByOrder(a: { sortOrder: number }, b: { sortOrder: number }): number {
  return a.sortOrder - b.sortOrder;
}

function findSection(id: SectionId): SectionItem | undefined {
  return SECTIONS.find((section) => section.id === id);
}

function isDefined<T>(value: T | undefined): value is T {
  return value !== undefined;
}
