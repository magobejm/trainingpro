import { afterEach, describe, expect, it, vi } from 'vitest';
import { LIST_KEYS, readListContext, writeListContext } from '../../layout/list-context';
import { openTriageChat, openTriageIncident } from './coach-triage-navigation';

afterEach(() => vi.unstubAllGlobals());

function useStorage() {
  const entries = new Map<string, string>();
  vi.stubGlobal('window', {
    sessionStorage: {
      getItem: (key: string) => entries.get(key) ?? null,
      setItem: (key: string, value: string) => entries.set(key, value),
    },
  });
}

describe('navigation from Today', () => {
  it('selects the clicked conversation before navigating, replacing an older selection', () => {
    useStorage();
    writeListContext(LIST_KEYS.chat, { clientId: 'old', fromProfile: true });
    const go = vi.fn(() => {
      expect(readListContext(LIST_KEYS.chat)).toEqual({ clientId: 'ana', fromProfile: false });
    });
    openTriageChat('ana', go);
    expect(go).toHaveBeenCalledWith('coach.chat');
  });

  it('selects the exact incident and its client before navigating', () => {
    useStorage();
    writeListContext(LIST_KEYS.incidents, { clientId: 'old', incidentId: 'old-incident', fromProfile: true });
    const go = vi.fn(() => {
      expect(readListContext(LIST_KEYS.incidents)).toEqual({ clientId: 'ana', incidentId: 'pain', fromProfile: false });
    });
    openTriageIncident('ana', 'pain', go);
    expect(go).toHaveBeenCalledWith('coach.incidents');
  });
});
