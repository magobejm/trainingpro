import enCommon from '../../../i18n/locales/en/common.json';
import esCommon from '../../../i18n/locales/es/common.json';
import {
  ADVANCED_TECHNIQUE_IDS,
  advancedTechniqueDescription,
  advancedTechniqueDisplayLabel,
} from '../advanced-technique.utils';

function makeTranslator(dict: Record<string, string>) {
  return (key: string) => dict[key] ?? key;
}

describe('advanced-technique.utils', () => {
  const es = makeTranslator(esCommon as Record<string, string>);
  const en = makeTranslator(enCommon as Record<string, string>);

  it('resolves display labels for all canonical IDs and legacy English labels', () => {
    expect(advancedTechniqueDisplayLabel('topSet', es)).toBe('Top set');
    expect(advancedTechniqueDisplayLabel('Top Set', es)).toBe('Top set');
    expect(advancedTechniqueDisplayLabel('backOffSet', es)).toBe('Back off');
    expect(advancedTechniqueDisplayLabel('Back-Off Set', en)).toBe('Back-off set');
    expect(advancedTechniqueDisplayLabel('clusterSets', en)).toBe('Cluster sets');
    expect(advancedTechniqueDisplayLabel('myoReps', es)).toBe('Myo-reps');
    expect(advancedTechniqueDisplayLabel('dropSet', es)).toBe('Drop set');
    expect(advancedTechniqueDisplayLabel('Drop Set', es)).toBe('Drop set');
    expect(advancedTechniqueDisplayLabel('Custom note', es)).toBe('Custom note');
  });

  it('returns localized descriptions for known techniques and empty string for unknown ones', () => {
    for (const id of ADVANCED_TECHNIQUE_IDS) {
      expect(advancedTechniqueDescription(id, es).length).toBeGreaterThan(20);
      expect(advancedTechniqueDescription(id, en).length).toBeGreaterThan(20);
    }
    expect(advancedTechniqueDescription('Top Set', es)).toContain('serie principal');
    expect(advancedTechniqueDescription('Unknown custom tag', es)).toBe('');
  });
});
