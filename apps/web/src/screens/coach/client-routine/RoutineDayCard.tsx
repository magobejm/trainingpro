import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Badge, Button, Card, colors, fontSize, space, useBreakpoint, type BadgeTone } from '@trainerpro/ui';
import type { RoutineEditorDay, RoutineEditorItemKind, RoutineEditorItemMeta } from '@trainerpro/shared';
import { DayGrouping, GroupFrame, type GroupMember, type GroupType, type OnGroup } from './DayGrouping';
import { DayWarmups, type OnWarmups } from './DayWarmups';
import type { WarmupEditActions } from './WarmupExercisesModal';
import type { SetPatch } from './ClientSeriesTable';
import { DropSlot } from './ItemDrag';
import { RoutineItemCard, type CardItem, type CardSelection, type ItemActions } from './RoutineItemCard';
import { isWeekPeriod } from './routine-period';

type Translate = (key: string) => string;
type Ref = { id: string; kind: RoutineEditorItemKind };

const OUTCOME_TONE: Record<string, BadgeTone> = {
  done: 'success',
  in_progress: 'info',
  incomplete: 'warning',
  pending: 'neutral',
  skipped: 'neutral',
};
const FOLD = { closed: '▸', open: '▾' };

function dayStatus(
  day: RoutineEditorDay,
  cycleDays: number,
  readOnlyPreview: boolean,
  t: Translate,
): { label: string; tone: BadgeTone } {
  const outcome = day.outcome ?? 'pending';
  if (outcome !== 'pending') {
    return { label: t(`coach.clientRoutine.outcome.${outcome}`), tone: OUTCOME_TONE[outcome] ?? 'neutral' };
  }
  if (day.editable || readOnlyPreview) {
    return { label: t('coach.clientRoutine.outcome.pending'), tone: OUTCOME_TONE.pending ?? 'neutral' };
  }
  const lockKey = isWeekPeriod(cycleDays) ? 'coach.clientRoutine.lock.week' : 'coach.clientRoutine.lock.cycle';
  return { label: t(lockKey), tone: 'warning' };
}

export type RoutineDayActions = {
  onAddExercise: (dayId: string) => void;
  onAddSet: (ref: Ref) => void;
  onDuplicate: (ref: Ref) => void;
  onGroup: OnGroup;
  onMeta: (ref: Ref, meta: RoutineEditorItemMeta) => void;
  onDeleteDay: (day: { id: string; title: string }) => void;
  onRenameDay: (day: { id: string; title: string }) => void;
  onPlace: (ref: Ref, toIndex: number) => Promise<void> | void;
  onPatchSet: (ref: Ref, setId: string, patch: SetPatch) => void;
  onRemoveItem: (ref: Ref) => void;
  onRemoveSet: (ref: Ref, setId: string) => void;
  onReplace: (ref: Ref) => void;
  onWarmups: OnWarmups;
  warmup: WarmupEditActions;
};

/** Exercises and blocks share one order in the day. */
function dayItems(day: RoutineEditorDay): Array<CardItem & { sortOrder: number }> {
  const exercises = day.exercises.map((exercise) => ({ ...exercise, kind: 'exercise' as const }));
  return [...exercises, ...day.blocks].sort((a, b) => a.sortOrder - b.sortOrder);
}

function bind(actions: RoutineDayActions, item: CardItem, index: number): ItemActions {
  const ref = { id: item.id, kind: item.kind };
  return {
    onAddSet: () => actions.onAddSet(ref),
    onDuplicate: () => actions.onDuplicate(ref),
    onMeta: (meta) => actions.onMeta(ref, meta),
    onMove: (direction) => {
      void actions.onPlace(ref, direction === 'up' ? index - 1 : index + 1);
    },
    onPatchSet: (setId, patch) => actions.onPatchSet(ref, setId, patch),
    onRemove: () => actions.onRemoveItem(ref),
    onRemoveSet: (setId) => actions.onRemoveSet(ref, setId),
    onReplace: () => actions.onReplace(ref),
  };
}

function DayHeader(props: {
  count: number;
  cycleDays: number;
  day: RoutineEditorDay;
  onDelete: () => void;
  onRename: () => void;
  onToggle: () => void;
  open: boolean;
  readOnlyPreview?: boolean;
  t: Translate;
}) {
  const { day, t } = props;
  const narrow = useBreakpoint() === 'sm';
  const status = dayStatus(day, props.cycleDays, Boolean(props.readOnlyPreview), t);
  return (
    <View style={[styles.header, narrow && styles.headerNarrow]}>
      <TouchableOpacity onPress={props.onToggle} style={styles.titleBlock}>
        <Text style={styles.title}>{`${props.open ? FOLD.open : FOLD.closed} ${day.title}`}</Text>
        <Text style={styles.dates}>{day.scheduledDates.join(' · ') || t('coach.clientRoutine.unscheduled')}</Text>
      </TouchableOpacity>
      <View style={[styles.badges, narrow && styles.badgesNarrow]}>
        {day.extra ? <Badge label={t('coach.clientRoutine.day.own')} tone="info" /> : null}
        {day.extra && day.editable ? (
          <>
            <Button label={t('coach.clientRoutine.day.rename.open')} onPress={props.onRename} size="sm" variant="ghost" />
            <Button label={t('coach.clientRoutine.day.delete.open')} onPress={props.onDelete} size="sm" variant="ghost" />
          </>
        ) : null}
        <Badge label={`${props.count} ${t('coach.clientRoutine.itemsCount')}`} tone="neutral" />
        <Badge label={status.label} tone={status.tone} />
      </View>
    </View>
  );
}

type ListedItem = CardItem & { sortOrder: number };
type PickState = { members: GroupMember[]; toggle: (member: GroupMember) => void };
type RunMember = { index: number; item: ListedItem };
type ItemRun = { groupId: string | null; key: string; members: RunMember[] };

export type DayCopyControls = {
  count: number;
  mode: boolean;
  onCancel: () => void;
  onPaste: () => void;
  onToggleMode: () => void;
  onTogglePick: (ref: Ref) => void;
  picks: Ref[];
};

const sameRef = (a: Ref, b: Ref) => a.id === b.id && a.kind === b.kind;

function groupRuns(items: ListedItem[]): ItemRun[] {
  const runs: ItemRun[] = [];
  const seen = new Set<string>();
  items.forEach((item, index) => {
    if (item.groupId && seen.has(item.groupId)) return;
    if (item.groupId) seen.add(item.groupId);
    const members = item.groupId
      ? items.flatMap((candidate, candidateIndex) =>
          candidate.groupId === item.groupId ? [{ index: candidateIndex, item: candidate }] : [],
        )
      : [{ index, item }];
    runs.push({ groupId: item.groupId, key: item.groupId ?? `${item.kind}-${item.id}`, members });
  });
  return runs;
}

function buildSlotSelection(item: ListedItem, copy?: DayCopyControls, picking?: PickState | null): CardSelection | null {
  const member = { id: item.id, kind: item.kind };
  if (copy?.mode) {
    return {
      onToggle: () => copy.onTogglePick(member),
      selected: copy.picks.some((pick) => sameRef(pick, member)),
    };
  }
  if (picking && !item.groupId) {
    return {
      onToggle: () => picking.toggle(member),
      selected: picking.members.some((candidate) => sameRef(candidate, member)),
    };
  }
  return null;
}

function ExerciseSlot(props: {
  actions: RoutineDayActions;
  copy?: DayCopyControls;
  day: RoutineEditorDay;
  index: number;
  item: ListedItem;
  lastIndex: number;
  onDrop: (from: number, to: number) => void;
  onOver: (index: number | null) => void;
  over: number | null;
  picking: PickState | null;
  t: Translate;
}): React.JSX.Element {
  const { copy, day, index, item, picking } = props;
  const copying = Boolean(copy?.mode);
  const canEdit = day.editable && !copying && !picking;
  const selection = buildSlotSelection(item, copy, picking);
  return (
    <DropSlot
      active={props.over === index}
      dayId={day.id}
      editable={canEdit}
      index={index}
      onDrop={(from) => props.onDrop(from, index)}
      onOver={props.onOver}
    >
      <RoutineItemCard
        actions={bind(props.actions, item, index)}
        drag={canEdit ? { dayId: day.id, index, onDragEnd: () => props.onOver(null) } : null}
        editable={canEdit}
        first={index === 0}
        item={item}
        last={index === props.lastIndex}
        selection={selection}
        t={props.t}
      />
    </DropSlot>
  );
}

function GroupedRun(props: {
  actions: RoutineDayActions;
  copy?: DayCopyControls;
  day: RoutineEditorDay;
  lastIndex: number;
  onDrop: (from: number, to: number) => void;
  onOver: (index: number | null) => void;
  onUngroup: (items: GroupMember[]) => void;
  over: number | null;
  picking: PickState | null;
  run: ItemRun;
  t: Translate;
}): React.JSX.Element {
  const { day, run, t } = props;
  const cards = run.members.map(({ index, item }) => (
    <ExerciseSlot
      actions={props.actions}
      copy={props.copy}
      day={day}
      index={index}
      item={item}
      key={`${item.kind}-${item.id}`}
      lastIndex={props.lastIndex}
      onDrop={props.onDrop}
      onOver={props.onOver}
      over={props.over}
      picking={props.picking}
      t={t}
    />
  ));
  if (!run.groupId) return <>{cards}</>;
  const group = day.groups.find((item) => item.id === run.groupId);
  const members = run.members.map(({ item }) => ({ id: item.id, kind: item.kind }));
  return (
    <GroupFrame
      count={members.length}
      editable={day.editable}
      label={t(`coach.clientRoutine.group.${group?.groupType ?? 'CIRCUIT'}`)}
      onUngroup={() => props.onUngroup(members)}
      t={t}
    >
      {cards}
    </GroupFrame>
  );
}

function DayItemList(props: {
  actions: RoutineDayActions;
  copy?: DayCopyControls;
  day: RoutineEditorDay;
  items: ListedItem[];
  onUngroup: (items: GroupMember[]) => void;
  picking: PickState | null;
  t: Translate;
}): React.JSX.Element {
  const { actions, copy, day, items, picking, t } = props;
  const [over, setOver] = useState<number | null>(null);
  const place = (from: number, to: number) => {
    const moved = items[from];
    if (from === to || !moved) return;
    setOver(null);
    void Promise.resolve(actions.onPlace({ id: moved.id, kind: moved.kind }, to)).catch(() => undefined);
  };
  return (
    <>
      {groupRuns(items).map((run) => (
        <GroupedRun
          actions={actions}
          copy={copy}
          day={day}
          key={run.key}
          lastIndex={items.length - 1}
          onDrop={place}
          onOver={setOver}
          onUngroup={props.onUngroup}
          over={over}
          picking={picking}
          run={run}
          t={t}
        />
      ))}
    </>
  );
}

function CopyBar(props: { copy: DayCopyControls; t: Translate }): React.JSX.Element {
  const { copy, t } = props;
  return (
    <View style={styles.body}>
      <View style={styles.copyRow}>
        <Button
          label={copy.mode ? t('coach.routine.copy.cancel') : t('coach.routine.copy.start')}
          onPress={copy.onToggleMode}
          size="sm"
          variant="secondary"
        />
        <Button
          disabled={copy.count === 0}
          label={(t as unknown as (key: string, options: object) => string)('coach.routine.copy.paste', {
            count: copy.count,
          })}
          onPress={copy.onPaste}
          size="sm"
        />
      </View>
      {copy.mode ? (
        <Text style={styles.dates}>
          {(t as unknown as (key: string, options: object) => string)('coach.routine.copy.hint', { count: copy.count })}
        </Text>
      ) : null}
    </View>
  );
}
export function RoutineDayCard(props: {
  actions: RoutineDayActions;
  copy?: DayCopyControls;
  cycleDays: number;
  day: RoutineEditorDay;
  readOnlyPreview?: boolean;
  t: Translate;
}): React.JSX.Element {
  const { actions, day, t } = props;
  const [open, setOpen] = useState(true);
  const [mode, setMode] = useState<GroupType | null>(null);
  const [picked, setPicked] = useState<GroupMember[]>([]);
  const items = dayItems(day);
  const clearPick = () => {
    setMode(null);
    setPicked([]);
  };
  const togglePick = (member: GroupMember) =>
    setPicked((current) =>
      current.some((item) => item.id === member.id && item.kind === member.kind)
        ? current.filter((item) => item.id !== member.id || item.kind !== member.kind)
        : [...current, member],
    );
  return (
    <Card>
      <View style={styles.body}>
        <DayHeader
          count={items.length}
          cycleDays={props.cycleDays}
          day={day}
          onDelete={() => actions.onDeleteDay({ id: day.id, title: day.title })}
          onRename={() => actions.onRenameDay({ id: day.id, title: day.title })}
          onToggle={() => setOpen(!open)}
          open={open}
          readOnlyPreview={props.readOnlyPreview}
          t={t}
        />
        {open ? (
          <>
            <DayWarmups actions={actions.warmup} day={day} editable={day.editable} onChange={actions.onWarmups} t={t} />
            {day.editable ? (
              <DayGrouping
                day={day}
                mode={mode}
                onCancel={clearPick}
                onConfirm={() => {
                  if (!mode || picked.length < 2) return;
                  actions.onGroup(day.id, picked, mode);
                  clearPick();
                }}
                onStart={(type) => {
                  props.copy?.onCancel();
                  setMode(type);
                  setPicked([]);
                }}
                selectedCount={picked.length}
                t={t}
              />
            ) : null}
            {props.copy && day.editable ? (
              <CopyBar
                copy={{
                  ...props.copy,
                  onToggleMode: () => {
                    clearPick();
                    props.copy?.onToggleMode();
                  },
                }}
                t={t}
              />
            ) : null}
            <DayItemList
              actions={actions}
              copy={props.copy}
              day={day}
              items={items}
              onUngroup={(grouped) => actions.onGroup(day.id, grouped, null)}
              picking={mode ? { members: picked, toggle: togglePick } : null}
              t={t}
            />
            {items.length === 0 ? <Text style={styles.dates}>{t('coach.clientRoutine.emptyDay')}</Text> : null}
            {day.editable ? (
              <Button
                label={t('coach.clientRoutine.addExercise')}
                onPress={() => actions.onAddExercise(day.id)}
                size="sm"
                variant="secondary"
              />
            ) : null}
          </>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  badges: { flexDirection: 'row', flexShrink: 1, flexWrap: 'wrap', gap: space.sm, maxWidth: '100%', minWidth: 0 },
  badgesNarrow: { width: '100%' },
  body: { gap: space.md },
  copyRow: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  dates: { color: colors.textMuted, fontSize: fontSize.xs },
  header: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'space-between' },
  headerNarrow: { alignItems: 'stretch', flexDirection: 'column' },
  title: { color: colors.text, fontSize: fontSize.md, fontWeight: '700' },
  titleBlock: { gap: 2 },
});
