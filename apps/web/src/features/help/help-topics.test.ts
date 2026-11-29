import { describe, expect, it } from 'vitest';
import { findHelpTopic, helpLocale, helpTopicForRoute, helpTopics, searchHelpTopics } from './help-topics';
import { parseShellPath, isPathAllowedForRole } from '../../layout/shell-routes';

describe('help guides', () => {
  it('contains seven bilingual guides with actionable steps and results', () => {
    expect(helpTopics).toHaveLength(7);
    expect(new Set(helpTopics.map((topic) => topic.id)).size).toBe(7);
    for (const topic of helpTopics)
      for (const locale of ['es', 'en'] as const) {
        expect(topic.copy[locale].steps.length).toBeGreaterThan(1);
        expect(topic.copy[locale].needs).toBeTruthy();
        expect(topic.copy[locale].result).toBeTruthy();
      }
  });
  it('finds tasks by accents, synonyms and multiple terms', () => {
    expect(searchHelpTopics('NUTRICION dieta', 'es').map((topic) => topic.id)).toEqual(['nutrition']);
    expect(searchHelpTopics('invite', 'en').map((topic) => topic.id)).toEqual(['clients']);
    expect(searchHelpTopics('sustituir', 'es').some((topic) => topic.id === 'assignment')).toBe(true);
    expect(searchHelpTopics('no-such-task', 'es')).toEqual([]);
  });
  it('resolves contextual and linked guides with a safe unknown-topic fallback', () => {
    expect(helpTopicForRoute('coach.calendar')?.id).toBe('calendar');
    expect(findHelpTopic('today')?.id).toBe('today');
    expect(findHelpTopic('unknown')).toBeUndefined();
    expect(helpLocale('es-ES')).toBe('es');
    expect(helpLocale('en-GB')).toBe('en');
    expect(parseShellPath('/coach/help')?.route).toBe('coach.help');
    expect(isPathAllowedForRole('/coach/help', 'admin')).toBe(false);
  });
});
