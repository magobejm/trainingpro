import { LIST_KEYS, writeListContext } from '../../layout/list-context';
import type { ShellRoute } from '../../layout/usePersistentShellRoute';

export function openTriageChat(clientId: string, go: (route: ShellRoute) => void): void {
  writeListContext(LIST_KEYS.chat, { clientId, fromProfile: false });
  go('coach.chat');
}

export function openTriageIncident(clientId: string, incidentId: string, go: (route: ShellRoute) => void): void {
  writeListContext(LIST_KEYS.incidents, { clientId, fromProfile: false, incidentId });
  go('coach.incidents');
}
