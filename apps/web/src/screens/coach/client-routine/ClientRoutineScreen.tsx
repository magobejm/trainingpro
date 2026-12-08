import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { Banner, Button, EmptyState, FilterChips, Modal, colors, fontSize, space, useToast } from '@trainerpro/ui';
import type { RoutineEditorItemKind, RoutineEditorResponse, RoutineEditorWeek } from '@trainerpro/shared';
import '../../../i18n';
import { LoadingState } from '../../../components/AsyncStatus';
import { FolderTabs } from '../../../components/FolderTabs';
import {
  useClientRoutineActions,
  useClientRoutineQuery,
  useClientRoutineWeekQuery,
} from '../../../data/hooks/useClientRoutine';
import { useFormatDate } from '../../../i18n/useFormatDate';
import { ExercisePickerModal } from '../components/RoutinePlanner/ExercisePickerModal';
import { ProgressionCommandModal } from './command/ProgressionCommandModal';
import { ClientFeedbackModal } from './feedback/ClientFeedbackModal';
import { RoutineDayCard } from './RoutineDayCard';
import { RoutineDayModal, type DayModalState } from './RoutineDayModal';
import { RoutineWeekNeats } from './RoutineWeekNeats';
import { isWeekPeriod } from './routine-period';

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

function defaultWeekId(data: RoutineEditorResponse): string {
  const current = data.weeks.find((week) => week.phase === 'current');
  const next = data.weeks.find((week) => week.phase === 'future');
  return (current ?? next ?? data.weeks.at(-1))?.id ?? '';
}

function PhaseBanner(props: { cycleDays: number; t: Translate; week: RoutineEditorWeek }): React.JSX.Element {
  const phase = props.week.phase;
  const weekPeriod = isWeekPeriod(props.cycleDays);
  const hint =
    weekPeriod || phase !== 'future'
      ? `coach.clientRoutine.phase.${phase}.hint`
      : 'coach.clientRoutine.phase.future.cycleHint';
  return (
    <Banner
      subtitle={props.t(hint)}
      title={props.t(`coach.clientRoutine.phase.${phase}.${weekPeriod ? 'title' : 'cycleTitle'}`)}
    />
  );
}

function OlderWeeksDrawer(props: {
  cycleDays: number;
  onClose: () => void;
  onPick: (weekId: string) => void;
  response: RoutineEditorResponse;
  t: Translate;
}): React.JSX.Element {
  const format = useFormatDate();
  const weekPeriod = isWeekPeriod(props.cycleDays);
  const name = weekPeriod ? 'coach.clientRoutine.week' : 'coach.clientRoutine.cycle';
  return (
    <Modal
      closeLabel={props.t('common.close')}
      onClose={props.onClose}
      title={props.t(weekPeriod ? 'coach.clientRoutine.older.title' : 'coach.clientRoutine.older.cycleTitle')}
      visible
    >
      <View style={styles.drawer}>
        {weekPeriod ? null : (
          <Text style={styles.size}>{props.t('coach.clientRoutine.cycleSize', { count: props.cycleDays })}</Text>
        )}
        {props.response.olderWeeks.map((week) => (
          <Button
            key={week.id}
            label={`${props.t(name, { n: week.weekIndex })} · ${format(week.startsOn)}`}
            onPress={() => props.onPick(week.id)}
            variant="secondary"
          />
        ))}
      </View>
    </Modal>
  );
}

function useRoutineWeek(clientId: string, response: RoutineEditorResponse | undefined, selected: string) {
  const known = response?.weeks.find((week) => week.id === selected) ?? null;
  const older = useClientRoutineWeekQuery(clientId, known || !selected ? null : selected);
  return known ?? older.data ?? null;
}

export function ClientRoutineScreen(props: { clientId: string }): React.JSX.Element {
  const { t } = useTranslation();
  const query = useClientRoutineQuery(props.clientId);
  const [picked, setPicked] = useState('');
  const [drawer, setDrawer] = useState(false);
  const [command, setCommand] = useState(false);
  const [feedback, setFeedback] = useState(false);
  const [clientView, setClientView] = useState(false);
  const selected = picked || (query.data ? defaultWeekId(query.data) : '');
  const week = useRoutineWeek(props.clientId, query.data, selected);
  if (query.isLoading) return <LoadingState label={t('coach.clientRoutine.loading')} />;
  if (query.isError || !query.data) return <Text style={styles.empty}>{t('coach.clientRoutine.error')}</Text>;
  if (!query.data.routine) {
    return <EmptyState message={t('coach.clientRoutine.noRoutine.hint')} title={t('coach.clientRoutine.noRoutine.title')} />;
  }
  if (query.data.weeks.length === 0) {
    return <Banner subtitle={t('coach.clientRoutine.noWeeks.hint')} title={t('coach.clientRoutine.noWeeks.title')} />;
  }
  const cycleDays = query.data.routine.cycleDays;
  return (
    <View style={styles.page}>
      <WeekBar
        clientId={props.clientId}
        cycleDays={cycleDays}
        clientView={clientView}
        onToggleView={() => setClientView((value) => !value)}
        onOpenCommand={() => setCommand(true)}
        onOpenFeedback={() => setFeedback(true)}
        onOpenOlder={() => setDrawer(true)}
        onSelect={setPicked}
        response={query.data}
        selected={selected}
        t={t}
      />
      {week ? (
        <WeekPanel clientId={props.clientId} cycleDays={cycleDays} readOnlyView={clientView} t={t} week={week} />
      ) : (
        <LoadingState label={t('coach.clientRoutine.loading')} />
      )}
      {feedback ? (
        <ClientFeedbackModal
          clientId={props.clientId}
          cycleDays={cycleDays}
          onClose={() => setFeedback(false)}
          weeks={query.data.weeks}
        />
      ) : null}
      {command ? (
        <ProgressionCommandModal clientId={props.clientId} onClose={() => setCommand(false)} response={query.data} />
      ) : null}
      {drawer ? (
        <OlderWeeksDrawer
          cycleDays={cycleDays}
          onClose={() => setDrawer(false)}
          onPick={(id) => {
            setPicked(id);
            setDrawer(false);
          }}
          response={query.data}
          t={t}
        />
      ) : null}
    </View>
  );
}

function WeekBar(props: {
  clientId: string;
  clientView: boolean;
  cycleDays: number;
  onToggleView: () => void;
  onOpenCommand: () => void;
  onOpenFeedback: () => void;
  onOpenOlder: () => void;
  onSelect: (id: string) => void;
  response: RoutineEditorResponse;
  selected: string;
  t: Translate;
}): React.JSX.Element {
  const items = useMemo(
    () =>
      props.response.weeks.map((week) => ({
        id: week.id,
        label: props.t(isWeekPeriod(props.cycleDays) ? 'coach.clientRoutine.week' : 'coach.clientRoutine.cycle', {
          n: week.weekIndex,
        }),
      })),
    [props.cycleDays, props.response.weeks, props.t],
  );
  return (
    <View style={styles.bar}>
      <View style={styles.chips}>
        <FilterChips activeId={props.selected} items={items} onSelect={props.onSelect} />
        {isWeekPeriod(props.cycleDays) ? null : (
          <Text style={styles.size}>{props.t('coach.clientRoutine.cycleSize', { count: props.cycleDays })}</Text>
        )}
      </View>
      <View style={styles.actions}>
        {props.clientView ? null : (
          <Button label={props.t('coach.clientRoutine.command.open')} onPress={props.onOpenCommand} size="sm" />
        )}
        <Button
          label={props.t(props.clientView ? 'coach.clientRoutine.view.coach' : 'coach.clientRoutine.view.client')}
          onPress={props.onToggleView}
          size="sm"
          variant="secondary"
        />
        <Button label={props.t('coach.clientFeedback.open')} onPress={props.onOpenFeedback} size="sm" variant="secondary" />
        {props.response.olderWeeks.length > 0 ? (
          <Button
            label={props.t(
              isWeekPeriod(props.cycleDays) ? 'coach.clientRoutine.older.open' : 'coach.clientRoutine.older.cycleOpen',
              { count: props.response.olderWeeks.length },
            )}
            onPress={props.onOpenOlder}
            size="sm"
            variant="secondary"
          />
        ) : null}
      </View>
    </View>
  );
}

/** What sits under the days of a week: the button and dialog for own days, and the week's NEAT. */
function WeekExtras(props: {
  actions: ReturnType<typeof useClientRoutineActions>;
  dayModal: DayModalState;
  fail: () => void;
  onDayModal: (state: DayModalState) => void;
  readOnlyView: boolean;
  t: Translate;
  week: RoutineEditorWeek;
}): React.JSX.Element {
  const { actions, t, week } = props;
  const toast = useToast();
  const closed = week.phase === 'completed';
  return (
    <>
      <RoutineDayModal
        onAdd={(title) => actions.addDay.mutate(title, { onError: props.fail })}
        onClose={() => props.onDayModal(null)}
        onDelete={(dayId) =>
          actions.removeDay.mutate(dayId, { onError: () => toast.error(t('coach.clientRoutine.day.delete.blocked')) })
        }
        onRename={(dayId, title) => actions.renameDay.mutate({ dayId, title }, { onError: props.fail })}
        state={props.dayModal}
        t={t as never}
      />
      <RoutineWeekNeats
        closed={closed}
        neats={week.neats}
        onSave={(neats) => actions.saveNeats.mutate(neats, { onError: props.fail })}
        readOnly={props.readOnlyView || closed}
        t={t as never}
      />
    </>
  );
}

function WeekDayTabs(props: {
  activeId: string;
  onAdd?: () => void;
  onSelect: (id: string) => void;
  t: Translate;
  week: RoutineEditorWeek;
}): React.JSX.Element {
  const { t } = props;
  const withOptions = t as unknown as (key: string, options: object) => string;
  return (
    <FolderTabs
      activeId={props.activeId}
      addLabel={t('coach.clientRoutine.day.add.open')}
      ariaLabel={t('coach.routine.dayTabs.aria')}
      onAdd={props.onAdd}
      onSelect={(id) => props.onSelect(id)}
      tabs={props.week.days.map((day, index) => ({
        id: day.id,
        label: day.title,
        number: String(index + 1).padStart(2, '0'),
        sub: withOptions('coach.routine.dayTabs.count', { count: day.exercises.length + day.blocks.length }),
      }))}
      testID="day-tabs"
    />
  );
}
type RoutineActions = ReturnType<typeof useClientRoutineActions>;

function useWeekDayTabs(props: { actions: RoutineActions; fail: () => void; t: Translate; week: RoutineEditorWeek }) {
  const { actions, fail, t, week } = props;
  const toast = useToast();
  const [activeDayId, setActiveDayId] = useState(week.days[0]?.id ?? '');
  const seenDays = useRef(week.days.map((day) => day.id));
  useEffect(() => {
    const added = week.days.find((day) => !seenDays.current.includes(day.id));
    seenDays.current = week.days.map((day) => day.id);
    if (added) setActiveDayId(added.id);
  }, [week.days]);
  const [copyMode, setCopyMode] = useState(false);
  const [picks, setPicks] = useState<Array<{ id: string; kind: RoutineEditorItemKind }>>([]);
  const activeDay = week.days.find((day) => day.id === activeDayId) ?? week.days[0];
  const stopCopy = () => {
    setCopyMode(false);
    setPicks([]);
  };
  const copy = {
    count: picks.length,
    mode: copyMode,
    onCancel: stopCopy,
    onPaste: () => {
      if (!activeDay || picks.length === 0) return;
      const count = picks.length;
      actions.pasteItems.mutate(
        { dayId: activeDay.id, items: picks },
        {
          onError: fail,
          onSuccess: () =>
            toast.success(
              (t as unknown as (key: string, options: object) => string)('coach.routine.copy.pasted', {
                count,
                day: activeDay.title,
              }),
            ),
        },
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
  const place = async (ref: { id: string; kind: RoutineEditorItemKind }, toIndex: number) => {
    try {
      await actions.moveItem.mutateAsync({ ref, toIndex });
    } catch (error) {
      fail();
      throw error;
    }
  };
  return { activeDay, copy, place, setActiveDayId };
}

function WeekPanel(props: {
  clientId: string;
  cycleDays: number;
  readOnlyView: boolean;
  t: Translate;
  week: RoutineEditorWeek;
}): React.JSX.Element {
  const { t, week } = props;
  const toast = useToast();
  const actions = useClientRoutineActions(props.clientId, week.id);
  const [picker, setPicker] = useState<Picker>(null);
  const [dayModal, setDayModal] = useState<DayModalState>(null);
  const fail = () => toast.error(t('coach.clientRoutine.saveError'));
  const { activeDay, copy, place, setActiveDayId } = useWeekDayTabs({ actions, fail, t, week });
  return (
    <View style={styles.page}>
      <PhaseBanner cycleDays={props.cycleDays} t={t} week={week} />
      <WeekDayTabs
        activeId={activeDay?.id ?? ''}
        onAdd={props.readOnlyView ? undefined : () => setDayModal({ mode: 'add' })}
        onSelect={setActiveDayId}
        t={t}
        week={week}
      />
      {(activeDay ? [activeDay] : []).map((source) => {
        const day = props.readOnlyView ? { ...source, editable: false } : source;
        return (
          <RoutineDayCard
            copy={props.readOnlyView ? undefined : copy}
            cycleDays={props.cycleDays}
            actions={{
              onAddExercise: (dayId) => setPicker({ dayId, mode: 'add' }),
              onDeleteDay: (target) => setDayModal({ dayId: target.id, mode: 'delete', title: target.title }),
              onRenameDay: (target) => setDayModal({ dayId: target.id, mode: 'rename', title: target.title }),
              warmup: {
                onAddItem: (ref, item) => actions.addWarmupItem.mutate({ item, ref }, { onError: fail }),
                onAddSet: (ref) => actions.addWarmupSet.mutate(ref, { onError: fail }),
                onMeta: (ref, meta) => actions.updateWarmupItem.mutate({ meta, ref }, { onError: fail }),
                onPatchSet: (ref, setId, patch) => actions.patchWarmupSet.mutate({ patch, ref, setId }, { onError: fail }),
                onRemoveItem: (ref) => actions.removeWarmupItem.mutate(ref, { onError: fail }),
                onRemoveSet: (ref, setId) => actions.removeWarmupSet.mutate({ ref, setId }, { onError: fail }),
                onReplaceItem: (ref, next) => actions.replaceWarmupItem.mutate({ ...next, ref }, { onError: fail }),
              },
              onWarmups: (dayId, warmupTemplateIds) =>
                actions.setWarmups.mutate({ dayId, warmupTemplateIds }, { onError: fail }),
              onGroup: (dayId, items, groupType) => actions.setGroup.mutate({ dayId, groupType, items }, { onError: fail }),
              onAddSet: (ref) => actions.addSet.mutate(ref, { onError: fail }),
              onDuplicate: (ref) => actions.duplicateItem.mutate(ref, { onError: fail }),
              onMeta: (ref, meta) => actions.updateMeta.mutate({ meta, ref }, { onError: fail }),
              onMove: (ref, direction) => actions.moveItem.mutate({ direction, ref }, { onError: fail }),
              onPlace: (ref, toIndex) => place(ref, toIndex),

              onPatchSet: (ref, setId, patch) => actions.patchItemSet.mutate({ patch, ref, setId }, { onError: fail }),
              onRemoveItem: (ref) =>
                ref.kind === 'exercise'
                  ? actions.removeExercise.mutate(ref.id, { onError: fail })
                  : actions.removeItem.mutate(ref, { onError: fail }),
              onRemoveSet: (ref, setId) => actions.removeSet.mutate({ ref, setId }, { onError: fail }),
              onReplace: (ref) => setPicker({ id: ref.id, kind: ref.kind, mode: 'replace' }),
            }}
            day={day}
            key={day.id}
            t={t}
          />
        );
      })}
      <WeekExtras
        actions={actions}
        dayModal={dayModal}
        fail={fail}
        onDayModal={setDayModal}
        readOnlyView={props.readOnlyView}
        t={t}
        week={week}
      />
      <ExercisePickerModal
        allowedTypes={picker?.mode === 'replace' ? REPLACE_TYPES[picker.kind] : ADD_TYPES}
        title={picker?.mode === 'replace' ? t('coach.clientRoutine.replace') : undefined}
        blockType={picker ? (picker.mode === 'replace' && picker.kind !== 'exercise' ? picker.kind : 'strength') : null}
        onCancel={() => setPicker(null)}
        onSelect={(exerciseLibraryId, displayName, kind) => {
          if (picker?.mode === 'add' && kind && kind !== 'strength') {
            const block = { displayName, kind, libraryId: exerciseLibraryId };
            actions.addBlock.mutate({ block, dayId: picker.dayId }, { onError: fail });
          } else if (picker?.mode === 'add') {
            const sets = Array.from({ length: DEFAULT_SETS }, () => ({}));
            const exercise = { displayName, exerciseLibraryId, sets };
            actions.addExercise.mutate({ dayId: picker.dayId, exercise }, { onError: fail });
          }
          if (picker?.mode === 'replace') {
            const ref = { id: picker.id, kind: picker.kind };
            actions.replaceItem.mutate({ displayName, libraryId: exerciseLibraryId, ref }, { onError: fail });
            setPicker(null);
          }
        }}
        t={t as never}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  addDay: { alignItems: 'flex-start' },
  actions: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  bar: { gap: space.md },
  chips: { maxWidth: '100%', width: '100%' },
  drawer: { gap: space.sm },
  empty: { color: colors.textMuted, fontSize: fontSize.sm },
  size: { color: colors.textMuted, fontSize: fontSize.xs },
  page: { gap: space.lg, padding: space.md },
});
