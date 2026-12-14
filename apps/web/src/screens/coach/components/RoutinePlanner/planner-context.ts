import { humanizePlanName } from '../../client-profile-format';

type Translate = (key: string, options?: Record<string, string | number>) => string;

export type PlannerContextInput = {
  clientName?: string | null;
  editingId?: string | null;
  isClientPlan: boolean;
  isGlobal: boolean;
  isReadOnly: boolean;
  routineName?: string | null;
};

export type PlannerContextBanner = {
  badge: string;
  kind: 'client' | 'template';
  subtitle: string;
  title: string;
};

/** Resolves a clear human banner indicating whether the coach is editing a template or a client's plan. */
export function resolvePlannerContextBanner(input: PlannerContextInput, t: Translate): PlannerContextBanner {
  const routineTitle = input.routineName?.trim() ? humanizePlanName(input.routineName) : null;
  const clientTitle = input.clientName?.trim() || null;

  if (input.isClientPlan) {
    return {
      badge: t('coach.routine.context.clientBadge'),
      kind: 'client',
      subtitle: t(input.isReadOnly ? 'coach.routine.context.clientReadOnlyHint' : 'coach.routine.context.clientHint'),
      title: resolveClientTitle(clientTitle, routineTitle, t),
    };
  }
  if (input.isGlobal) {
    return {
      badge: t('coach.routine.context.globalBadge'),
      kind: 'template',
      subtitle: t('coach.routine.context.globalHint'),
      title: routineTitle ?? t('coach.routine.context.globalBadge'),
    };
  }
  if (input.editingId) {
    return {
      badge: t('coach.routine.context.templateBadge'),
      kind: 'template',
      subtitle: t('coach.routine.context.templateHint'),
      title: routineTitle ?? t('coach.routine.context.templateBadge'),
    };
  }
  return {
    badge: t('coach.routine.context.newTemplateBadge'),
    kind: 'template',
    subtitle: t('coach.routine.context.templateHint'),
    title: routineTitle ?? t('coach.routine.context.newTemplateTitle'),
  };
}

function resolveClientTitle(clientTitle: string | null, routineTitle: string | null, t: Translate): string {
  if (clientTitle && routineTitle) {
    return t('coach.routine.context.clientWithName', { client: clientTitle, name: routineTitle });
  }
  if (clientTitle) return t('coach.routine.context.clientNew', { client: clientTitle });
  return routineTitle ?? t('coach.routine.context.clientBadge');
}
