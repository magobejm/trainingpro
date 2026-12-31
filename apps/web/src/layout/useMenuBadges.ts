import { useCoachTriage } from '../data/hooks/useCoachTriage';
import { totalOpenCount } from '../screens/coach/coach-triage.sections';
import type { ShellRoute } from './usePersistentShellRoute';

export type MenuBadges = Partial<Record<ShellRoute, number>>;

/**
 * Contadores del menú. Inicio suma las categorías del centro de mando que no
 * están plegadas; Chat cuenta las conversaciones con mensajes sin leer;
 * Incidencias cuenta las pendientes de responder. Todo sale de la misma bandeja que la pantalla.
 */
export function useCoachMenuBadges(): MenuBadges {
  const triage = useCoachTriage().query.data;
  return {
    'coach.chat': triage?.chat.length ?? 0,
    'coach.home': totalOpenCount(triage, triage?.collapsed ?? []),
    'coach.incidents': triage?.openIncidentCount ?? triage?.incidents.length ?? 0,
  };
}
