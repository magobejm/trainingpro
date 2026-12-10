import { useEffect, useMemo, useState } from 'react';
import { useMutationFeedback } from '../../data/hooks/useFeedbackMutation';
import { useTranslation } from 'react-i18next';
import { useAssignRoutineMutation } from '../../data/hooks/useClientMutations';
import type { CopyTarget } from '../../data/hooks/useCopyLibraryItem';
import { isInUseError } from './library-delete';
import { useDeleteRoutineTemplateMutation, type RoutineTemplateView } from '../../data/hooks/useRoutineTemplates';
import { useDeleteWarmupTemplateMutation, type WarmupTemplateView } from '../../data/hooks/useWarmupTemplates';
import { useExerciseMediaMap } from '../../data/hooks/useExerciseThumbnail';
import { useRoutineTemplatesPagedQuery, useWarmupTemplatesPagedQuery } from '../../data/hooks/usePagedResources';
import { loadNextPage } from '../../data/hooks/usePagedList';
import { LIST_KEYS, readRouteClientId, writeRouteClientId } from '../../layout/list-context';
import { useListContext, useRouteClient } from '../../layout/useListContext';
import { useCalendarContextStore } from '../../store/calendarContext.store';
import { useRoutinePlannerContextStore } from '../../store/routinePlannerContext.store';
import { useWarmupPlannerContextStore } from '../../store/warmupPlannerContext.store';
import { type RoutineAssignOptions } from './routine-handoff';
import type { ShellRoute } from '../../layout/usePersistentShellRoute';

export type RoutineLibraryTab = 'routines' | 'warmups';
type MediaMap = Record<string, string | null>;

export function useViewModel(defaultTab: RoutineLibraryTab, onRouteChange: (route: ShellRoute) => void) {
  const { t } = useTranslation();
  const { query, setQuery, setTab, tab } = useRoutineLibraryList(defaultTab);
  const [assignTemplate, setAssignTemplate] = useState<RoutineTemplateView | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState('');
  const [deleteKind, setDeleteKind] = useState<RoutineLibraryTab>('routines');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [copyTarget, setCopyTarget] = useState<CopyTarget | null>(null);
  const catalogs = useLibraryCatalogs(query);
  const routines = catalogs.routinesQuery.items;
  const warmups = catalogs.warmupsQuery.items;
  const clientId = useLibraryAssignmentClient();
  const openForEdit = useRoutinePlannerContextStore((s) => s.openForEdit);
  const openForView = useRoutinePlannerContextStore((s) => s.openForView);
  const clearRoutine = useRoutinePlannerContextStore((s) => s.clear);
  const openBlankRoutine = useRoutinePlannerContextStore((s) => s.openBlankFromLibrary);
  const setWarmupInitial = useWarmupPlannerContextStore((s) => s.setInitialTemplate);
  const openBlankWarmup = useWarmupPlannerContextStore((s) => s.openBlankFromLibrary);
  const assignRoutine = useAssignRoutineMutation();
  useMutationFeedback(assignRoutine);
  const deleteRoutine = useDeleteRoutineTemplateMutation();
  const deleteWarmup = useDeleteWarmupTemplateMutation();
  const pendingName = useMemo(() => {
    const all = [...routines, ...warmups] as Array<{ id: string; name: string }>;
    return all.find((item) => item.id === pendingDeleteId)?.name ?? '';
  }, [pendingDeleteId, routines, warmups]);
  const onConfirmDelete = buildConfirmDelete(
    pendingDeleteId,
    deleteKind,
    deleteRoutine,
    deleteWarmup,
    setPendingDeleteId,
    pendingName,
    setDeleteError,
  );
  return {
    assignTemplate,
    clientId,
    copyTarget,
    setCopyTarget,
    deleteError,
    filteredRoutines: routines,
    filteredWarmups: warmups,
    mediaMap: catalogs.mediaMap,
    onListScroll: (event: Parameters<typeof loadNextPage>[0]) =>
      loadNextPage(event, tab === 'warmups' ? catalogs.warmupsQuery : catalogs.routinesQuery),
    onAssignRoutine: (tpl: RoutineTemplateView) => setAssignTemplate(tpl),
    onCloseAssign: () => setAssignTemplate(null),
    onConfirmAssign: bindConfirmAssign(assignRoutine, clearRoutine, assignTemplate?.id ?? '', onRouteChange),
    onConfirmDelete,
    onCreateRoutine: () => {
      openBlankRoutine();
      onRouteChange('coach.routine.planner');
    },
    onCreateWarmup: () => {
      openBlankWarmup();
      onRouteChange('coach.warmup.planner');
    },
    onDeleteRoutine: (id: string) => {
      setDeleteError(null);
      setDeleteKind('routines');
      setPendingDeleteId(id);
    },
    onDeleteWarmup: (id: string) => {
      setDeleteError(null);
      setDeleteKind('warmups');
      setPendingDeleteId(id);
    },
    onEditRoutine: (tpl: RoutineTemplateView) => {
      openForEdit(tpl.id);
      onRouteChange('coach.routine.planner');
    },
    onEditWarmup: (tpl: WarmupTemplateView) => {
      setWarmupInitial(tpl.id);
      onRouteChange('coach.warmup.planner');
    },
    onViewRoutine: (tpl: RoutineTemplateView) => {
      openForView(tpl.id, clientId ?? undefined);
      onRouteChange('coach.routine.planner');
    },
    onViewWarmup: (tpl: WarmupTemplateView) => {
      setWarmupInitial(tpl.id, true);
      onRouteChange('coach.warmup.planner');
    },
    pendingDeleteId,
    pendingName,
    query,
    routinesQuery: catalogs.routinesQuery,
    setDeleteError,
    setPendingDeleteId,
    setQuery,
    setTab,
    t,
    tab,
    warmupsQuery: catalogs.warmupsQuery,
  };
}

function useLibraryCatalogs(query: string) {
  const routinesQuery = useRoutineTemplatesPagedQuery(query);
  const warmupsQuery = useWarmupTemplatesPagedQuery(query);
  const libraryIds = useMemo(
    () => visibleLibraryIds(routinesQuery.items as RoutineTemplateView[], warmupsQuery.items as WarmupTemplateView[]),
    [routinesQuery.items, warmupsQuery.items],
  );
  const mediaQuery = useExerciseMediaMap(libraryIds);
  const mediaMap = useMemo<MediaMap>(() => mediaQuery.data ?? {}, [mediaQuery.data]);
  return { mediaMap, routinesQuery, warmupsQuery };
}

const IDS_PER_TEMPLATE = 8;

/** Exercises that can give a card its picture: the first ones of each listed template. */
function visibleLibraryIds(routines: RoutineTemplateView[], warmups: WarmupTemplateView[]): string[] {
  const ids: string[] = [];
  for (const tpl of routines) {
    const own = tpl.days.flatMap((day) => (day.exercises ?? []).map((ex) => ex.exerciseLibraryId));
    ids.push(...own.filter((id): id is string => Boolean(id)).slice(0, IDS_PER_TEMPLATE));
  }
  for (const tpl of warmups) {
    const own = tpl.items.map(
      (item) =>
        item.exerciseLibraryId ?? item.mobilityExerciseLibraryId ?? item.plioExerciseLibraryId ?? item.cardioMethodLibraryId,
    );
    ids.push(...own.filter((id): id is string => Boolean(id)).slice(0, IDS_PER_TEMPLATE));
  }
  return ids;
}

function useRoutineLibraryList(defaultTab: RoutineLibraryTab) {
  const key = defaultTab === 'warmups' ? LIST_KEYS.libraryWarmups : LIST_KEYS.libraryRoutines;
  const [list, setList] = useListContext(key, { query: '', tab: defaultTab });
  return {
    query: list.query,
    setQuery: (query: string) => setList((prev) => ({ ...prev, query })),
    setTab: (tab: RoutineLibraryTab) => setList((prev) => ({ ...prev, tab })),
    tab: list.tab,
  };
}

function useLibraryAssignmentClient(): string | null {
  const clientId = useRoutinePlannerContextStore((state) => state.clientId);
  const prepare = useRoutinePlannerContextStore((state) => state.prepareClientAssignment);
  useEffect(() => {
    if (clientId) return;
    const urlClient = readRouteClientId();
    if (urlClient) prepare(urlClient, '');
  }, [clientId, prepare]);
  useRouteClient(clientId ?? '');
  return clientId;
}

function bindConfirmAssign(
  assignRoutine: {
    mutateAsync: (input: { clientId: string; templateId: string } & RoutineAssignOptions) => Promise<unknown>;
  },
  clearRoutine: () => void,
  templateId: string,
  onRouteChange: (route: ShellRoute) => void,
) {
  return (nextClientId: string, options?: RoutineAssignOptions) =>
    confirmLibraryAssign(assignRoutine, clearRoutine, nextClientId, templateId, onRouteChange, options);
}

function confirmLibraryAssign(
  assignRoutine: {
    mutateAsync: (input: { clientId: string; templateId: string } & RoutineAssignOptions) => Promise<unknown>;
  },
  clearRoutine: () => void,
  clientId: string,
  templateId: string,
  onRouteChange: (route: ShellRoute) => void,
  options?: RoutineAssignOptions,
): Promise<void> {
  return assignRoutine.mutateAsync({ clientId, templateId, ...options }).then(() => {
    clearRoutine();
    useCalendarContextStore.getState().openForClient(clientId);
    writeRouteClientId(clientId);
    onRouteChange('coach.calendar');
  });
}

type DeleteMutation = {
  mutate: (id: string, opts: { onSuccess: () => void; onError: (err: unknown) => void }) => void;
};

function buildConfirmDelete(
  pendingDeleteId: string,
  deleteKind: RoutineLibraryTab,
  deleteRoutine: DeleteMutation,
  deleteWarmup: DeleteMutation,
  setPendingDeleteId: (id: string) => void,
  pendingName: string,
  setDeleteError: (msg: string | null) => void,
) {
  return () => {
    if (!pendingDeleteId) return;
    const onSuccess = () => setPendingDeleteId('');
    const onError = (err: unknown) => {
      const raw = (err as { message?: string })?.message ?? '';
      const isAssigned = raw.toLowerCase().includes('assigned');
      const name = pendingName ? `"${pendingName}"` : 'esta rutina';
      if (isInUseError(err)) {
        setDeleteError(`No se puede eliminar ${name} porque está en una rutina activa. Quítalo de la rutina primero.`);
        return;
      }
      setDeleteError(
        isAssigned
          ? `No se puede eliminar ${name} porque está asignada a uno o más clientes activos. Desasígnala primero.`
          : `No se pudo eliminar ${name}. ${raw}`,
      );
    };
    if (deleteKind === 'routines') {
      deleteRoutine.mutate(pendingDeleteId, { onSuccess, onError });
    } else {
      deleteWarmup.mutate(pendingDeleteId, { onSuccess, onError });
    }
  };
}
