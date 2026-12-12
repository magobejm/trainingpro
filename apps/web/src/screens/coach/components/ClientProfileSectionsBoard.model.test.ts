import { describe, expect, it } from 'vitest';
import type {
  ClientManagementSectionCode,
  ClientManagementSectionView,
} from '../../../data/hooks/useClientManagementSections';
import { buildSectionLists, groupSectionsByAction, type SectionActionSignals } from './ClientProfileSectionsBoard.model';

const CODES: ClientManagementSectionCode[] = [
  'training',
  'nutrition',
  'tests',
  'mood',
  'volume',
  'progress',
  'anthropometrics',
  'planning',
  'external',
  'incidents',
  'chat',
];

const allSections: ClientManagementSectionView[] = CODES.map((code, sortOrder) => ({ archived: false, code, sortOrder }));

const calmSignals: SectionActionSignals = {
  hasNextWeekLoad: false,
  hasNutritionPlan: true,
  hasTrainingPlan: true,
  openIncidentsCount: 0,
  unreadChat: false,
  upcomingTestSoon: false,
};

describe('groupSectionsByAction', () => {
  it('omits attention group when no module requires action and keeps thematic order', () => {
    const active = buildSectionLists(allSections).activeSections;
    const groups = groupSectionsByAction(active, calmSignals);
    expect(groups.map((g) => g.id)).toEqual(['plans', 'tracking', 'history']);
    expect(groups[0]?.items.map((i) => i.id)).toEqual(['training', 'nutrition', 'planning']);
    expect(groups[1]?.items.map((i) => i.id)).toEqual([
      'progress',
      'mood',
      'volume',
      'anthropometrics',
      'tests',
      'external',
    ]);
    expect(groups[2]?.items.map((i) => i.id)).toEqual(['chat', 'incidents']);
  });

  it('moves urgent modules to attention group without duplicating them in lower groups', () => {
    const active = buildSectionLists(allSections).activeSections;
    const groups = groupSectionsByAction(active, {
      hasNextWeekLoad: true,
      hasNutritionPlan: false,
      hasTrainingPlan: true,
      openIncidentsCount: 2,
      unreadChat: true,
      upcomingTestSoon: true,
    });
    expect(groups.map((g) => g.id)).toEqual(['attention', 'plans', 'tracking']);
    expect(groups[0]?.items.map((i) => i.id)).toEqual(['incidents', 'chat', 'mood', 'tests', 'nutrition']);
    expect(groups[1]?.items.map((i) => i.id)).toEqual(['training', 'planning']);
    expect(groups[2]?.items.map((i) => i.id)).toEqual(['progress', 'volume', 'anthropometrics', 'external']);
  });

  it('excludes archived sections from grouped output', () => {
    const withArchived = allSections.map((row) =>
      row.code === 'incidents' || row.code === 'external' ? { ...row, archived: true } : row,
    );
    const active = buildSectionLists(withArchived).activeSections;
    const groups = groupSectionsByAction(active, { ...calmSignals, openIncidentsCount: 1 });
    const ids = groups.flatMap((g) => g.items.map((i) => i.id));
    expect(ids).not.toContain('incidents');
    expect(ids).not.toContain('external');
  });
});
