import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { Banner, EmptyState, colors, fontSize, space, useToast } from '@trainerpro/ui';
import type { RoutineEditorItemKind, RoutineEditorResponse, RoutineEditorWeek } from '@trainerpro/shared';
import '../../../i18n';
import { LoadingState } from '../../../components/AsyncStatus';
import { ApiClientError } from '../../../data/api-client';
import { useClientRoutineQuery, useClientRoutineWeekQuery } from '../../../data/hooks/useClientRoutine';
import { ExercisePickerModal } from '../components/RoutinePlanner/ExercisePickerModal';
import { PhaseBanner, ScreenModals, WeekBar, WeekDayTabs } from './ClientRoutineScreen.bars';
import { RoutineDayCard, type RoutineDayActions } from './RoutineDayCard';
import { RoutineDayModal, type DayModalState } from './RoutineDayModal';
import { RoutineWeekNeats } from './RoutineWeekNeats';
import { useClientRoutineDrafts } from './useClientRoutineDrafts';
import type { BlockKind, DraftOp } from './week-draft.types';

type Picker = { dayId: string; mode: 'add' } | { id: string; kind: RoutineEditorItemKind; mode: 'replace' } | null;
type Translate = ReturnType<typeof useTranslation>['t'];

const ADD_TYPES = [
  'strength' as const,
  'cardio' as const,
  'plio' as const,
  'isometric' as const,
  'sport' as const,
  'mobility' as const,
];
const REPLACE_TYPES: Record<RoutineEditorItemKind, Array<(typeof ADD_TYPES)[number]>> = {
  cardio: ['cardio'],
  exercise: ['strength'],
  isometric: ['isometric'],
  mobility: ['mobility'],
  plio: ['plio'],
  sport: ['sport'],
};
const DEFAULT_SETS = 3;

function routineLoadMessage(error: unknown, t: Translate): string {
  const status = error instanceof ApiClientError ? error.status : 0;
  if (status === 408 || status === 504) return t('coach.clientRoutine.timeout');
  return t('coach.clientRoutine.error');
}

function defaultWeekId(data: RoutineEditorResponse): string {
  const current = data.weeks.find((week) => week.phase === 'current');
  const next = data.weeks.find((week) => week.phase === 'future');
  return (current ?? next ?? data.weeks.at(-1))?.id ?? '';
}

function useRoutineWeek(clientId: string, response: RoutineEditorResponse | undefined, selected: string) {
  const known = response?.weeks.find((week) => week.id === selected) ?? null;
  const older = useClientRoutineWeekQuery(clientId, known || !selected ? null : selected);
  return known ?? older.data ?? null;
}

export function ClientRoutineScreen(props: { clientId: string }): React.JSX.Element {
  const { t } = useTranslation();
  const toast = useToast();
  const query = useClientRoutineQuery(props.clientId);
  const drafts = useClientRoutineDrafts(props.clientId, t as never);
  const [picked, setPicked] = useState('');
  const [drawer, setDrawer] = useState(false);
  const [command, setCommand] = useState(false);
  const [feedback, setFeedback] = useState(false);
  const selected = picked || (query.data ? defaultWeekId(query.data) : '');
  const serverWeek = useRoutineWeek(props.clientId, query.data, selected);
  if (query.isLoading) return <LoadingState label={t('coach.clientRoutine.loading')} />;
  if (query.isError || !query.data) return <Text style={styles.empty}>{routineLoadMessage(query.error, t)}</Text>;
  if (!query.data.routine) {
    return <EmptyState message={t('coach.clientRoutine.noRoutine.hint')} title={t('coach.clientRoutine.noRoutine.title')} />;
  }
  if (query.data.weeks.length === 0) {
    if (query.data.pendingWeeks) return <LoadingState label={t('coach.clientRoutine.loading')} />;
    return <Banner subtitle={t('coach.clientRoutine.noWeeks.hint')} title={t('coach.clientRoutine.noWeeks.title')} />;
  }
  const cycleDays = query.data.routine.cycleDays;
  const activeDraft = serverWeek ? drafts.drafts[serverWeek.id] : undefined;
  const isEditing = Boolean(activeDraft);
  const displayedWeek = activeDraft?.current ?? serverWeek;
  return (
    <View style={styles.page}>
      {query.data.pendingWeeks ? <Text style={styles.empty}>{t('coach.clientRoutine.syncing')}</Text> : null}
      <WeekBar
        canEdit={Boolean(serverWeek && !serverWeek.readOnly && serverWeek.phase !== 'completed')}
        cycleDays={cycleDays}
        draft={activeDraft}
        drafts={drafts.drafts}
        isEditing={isEditing}
        onDiscardEdit={() => serverWeek && drafts.discardEdit(serverWeek.id)}
        onOpenCommand={() => setCommand(true)}
        onOpenFeedback={() => setFeedback(true)}
        onOpenOlder={() => setDrawer(true)}
        onRequestSave={() => serverWeek && drafts.openConfirm(serverWeek.id)}
        onSelect={setPicked}
        onStartEdit={() => serverWeek && drafts.startEdit(serverWeek)}
        response={query.data}
        selected={selected}
        t={t}
      />
      {displayedWeek && serverWeek ? (
        <WeekPanel
          activeDayId={drafts.activeDayByWeek[displayedWeek.id]}
          activeItemByDay={drafts.activeItemByDay}
          cycleDays={cycleDays}
          onDispatch={(op) => drafts.dispatch(serverWeek, op)}
          onSelectDay={(dayId) => drafts.setActiveDay(displayedWeek.id, dayId)}
          onSelectItem={(dayId, key) => drafts.setActiveItem(dayId, key)}
          readOnlyView={!isEditing}
          t={t}
          week={displayedWeek}
        />
      ) : (
        <LoadingState label={t('coach.clientRoutine.loading')} />
      )}
      <ScreenModals
        clientId={props.clientId}
        command={command}
        cycleDays={cycleDays}
        drafts={drafts}
        drawer={drawer}
        feedback={feedback}
        onCloseCommand={() => setCommand(false)}
        onCloseDrawer={() => setDrawer(false)}
        onCloseFeedback={() => setFeedback(false)}
        onPickOlder={(id) => {
          setPicked(id);
          setDrawer(false);
        }}
        onSaved={() => toast.success(t('coach.clientRoutine.edit.saved'))}
        response={query.data}
        t={t}
      />
    </View>
  );
}

function useCopyControls(
  onDispatch: (op: DraftOp) => void,
  activeDay: RoutineEditorWeek['days'][number] | undefined,
  t: Translate,
  toast: ReturnType<typeof useToast>,
  resetKey: string,
) {
  const [copyMode, setCopyMode] = useState(false);
  const [picks, setPicks] = useState<Array<{ id: string; kind: RoutineEditorItemKind }>>([]);
  const stopCopy = () => {
    setCopyMode(false);
    setPicks([]);
  };
  useEffect(() => {
    stopCopy();
  }, [resetKey]);
  return {
    count: picks.length,
    mode: copyMode,
    onCancel: stopCopy,
    onPaste: () => {
      if (!activeDay || picks.length === 0) return;
      onDispatch({ dayId: activeDay.id, items: picks, type: 'pasteItems' });
      toast.success(
        (t as unknown as (key: string, options: object) => string)('coach.routine.copy.pasted', {
          count: picks.length,
          day: activeDay.title,
        }),
      );
      stopCopy();
    },
    onToggleMode: () => (copyMode ? stopCopy() : setCopyMode(true)),
    onTogglePick: (ref: { id: string; kind: RoutineEditorItemKind }) =>
      setPicks((current) =>
        current.some((pick) => pick.id === ref.id && pick.kind === ref.kind)
          ? current.filter((pick) => pick.id !== ref.id || pick.kind !== ref.kind)
          : [...current, ref],
      ),
    picks,
  };
}

function buildDayActions(
  dayId: string,
  onDispatch: (op: DraftOp) => void,
  setPicker: (picker: Picker) => void,
  setDayModal: (modal: DayModalState) => void,
): RoutineDayActions {
  return {
    onAddExercise: (id) => setPicker({ dayId: id, mode: 'add' }),
    onAddSet: (ref) => onDispatch({ ref, type: 'addSet' }),
    onDeleteDay: (target) => setDayModal({ dayId: target.id, mode: 'delete', title: target.title }),
    onDuplicate: (ref) => onDispatch({ ref, type: 'duplicateItem' }),
    onGroup: (id, items, groupType) => onDispatch({ dayId: id, groupType, items, type: 'setGroup' }),
    onMeta: (ref, meta) => onDispatch({ meta, ref, type: 'updateMeta' }),
    onPatchSet: (ref, setId, patch) => onDispatch({ patch, ref, setId, type: 'patchSet' }),
    onPlace: (ref, toIndex) => onDispatch({ dayId, ref, toIndex, type: 'moveItem' }),
    onRemoveItem: (ref) => onDispatch({ ref, type: 'removeItem' }),
    onRemoveSet: (ref, setId) => onDispatch({ ref, setId, type: 'removeSet' }),
    onRenameDay: (target) => setDayModal({ dayId: target.id, mode: 'rename', title: target.title }),
    onReplace: (ref) => setPicker({ id: ref.id, kind: ref.kind, mode: 'replace' }),
    onWarmups: (id, warmups) => onDispatch({ dayId: id, type: 'setWarmups', warmups }),
    warmup: {
      onAddItem: (ref, item) => onDispatch({ item, ref, type: 'addWarmupItem' }),
      onAddSet: (ref) => onDispatch({ ref, type: 'addWarmupSet' }),
      onMeta: (ref, meta) => onDispatch({ meta, ref, type: 'updateWarmupItem' }),
      onPatchSet: (ref, setId, patch) => onDispatch({ patch, ref, setId, type: 'patchWarmupSet' }),
      onRemoveItem: (ref) => onDispatch({ ref, type: 'removeWarmupItem' }),
      onRemoveSet: (ref, setId) => onDispatch({ ref, setId, type: 'removeWarmupSet' }),
      onReplaceItem: (ref, next) => onDispatch({ ...next, ref, type: 'replaceWarmupItem' }),
    },
  };
}

function WeekPanel(props: {
  activeDayId?: string;
  activeItemByDay: Record<string, string>;
  cycleDays: number;
  onDispatch: (op: DraftOp) => void;
  onSelectDay: (dayId: string) => void;
  onSelectItem: (dayId: string, itemKey: string) => void;
  readOnlyView: boolean;
  t: Translate;
  week: RoutineEditorWeek;
}): React.JSX.Element {
  const { onDispatch, t, week } = props;
  const toast = useToast();
  const [picker, setPicker] = useState<Picker>(null);
  const [dayModal, setDayModal] = useState<DayModalState>(null);
  const activeDay = week.days.find((day) => day.id === props.activeDayId) ?? week.days[0];
  const copy = useCopyControls(onDispatch, activeDay, t, toast, `${week.id}:${String(props.readOnlyView)}`);
  const dayActions = activeDay ? buildDayActions(activeDay.id, onDispatch, setPicker, setDayModal) : null;
  const closed = week.phase === 'completed';
  return (
    <View style={styles.page}>
      <PhaseBanner cycleDays={props.cycleDays} t={t} week={week} />
      <WeekDayTabs
        activeId={activeDay?.id ?? ''}
        onAdd={props.readOnlyView ? undefined : () => setDayModal({ mode: 'add' })}
        onSelect={props.onSelectDay}
        t={t}
        week={week}
      />
      {activeDay && dayActions ? (
        <RoutineDayCard
          actions={dayActions}
          activeItemKey={props.activeItemByDay[activeDay.id]}
          copy={props.readOnlyView ? undefined : copy}
          cycleDays={props.cycleDays}
          day={props.readOnlyView ? { ...activeDay, editable: false } : activeDay}
          key={activeDay.id}
          onSelectItemKey={(key) => props.onSelectItem(activeDay.id, key)}
          readOnlyPreview={props.readOnlyView && activeDay.editable}
          t={t}
        />
      ) : null}
      <RoutineDayModal
        onAdd={(title) => onDispatch({ title, type: 'addDay' })}
        onClose={() => setDayModal(null)}
        onDelete={(dayId) => onDispatch({ dayId, type: 'removeDay' })}
        onRename={(dayId, title) => onDispatch({ dayId, title, type: 'renameDay' })}
        state={dayModal}
        t={t as never}
      />
      <RoutineWeekNeats
        closed={closed}
        neats={week.neats}
        onSave={(neats) => onDispatch({ neats, type: 'saveNeats' })}
        readOnly={props.readOnlyView || closed}
        t={t as never}
      />
      <ExercisePickerModal
        allowedTypes={picker?.mode === 'replace' ? REPLACE_TYPES[picker.kind] : ADD_TYPES}
        blockType={picker ? (picker.mode === 'replace' && picker.kind !== 'exercise' ? picker.kind : 'strength') : null}
        onCancel={() => setPicker(null)}
        onSelect={(exerciseLibraryId, displayName, kind) => {
          if (picker?.mode === 'add' && kind && kind !== 'strength') {
            onDispatch({
              block: { displayName, kind: kind as BlockKind, libraryId: exerciseLibraryId },
              dayId: picker.dayId,
              type: 'addBlock',
            });
          } else if (picker?.mode === 'add') {
            onDispatch({
              dayId: picker.dayId,
              displayName,
              exerciseLibraryId,
              setsCount: DEFAULT_SETS,
              type: 'addExercise',
            });
          } else if (picker?.mode === 'replace') {
            onDispatch({
              displayName,
              libraryId: exerciseLibraryId,
              ref: { id: picker.id, kind: picker.kind },
              type: 'replaceItem',
            });
            setPicker(null);
          }
        }}
        t={t as never}
        title={picker?.mode === 'replace' ? t('coach.clientRoutine.replace') : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { color: colors.textMuted, fontSize: fontSize.sm },
  page: { gap: space.lg, padding: space.md },
});
