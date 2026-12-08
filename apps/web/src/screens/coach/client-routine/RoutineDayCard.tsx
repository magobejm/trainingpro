import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Badge, Button, Card, colors, fontSize, space, useBreakpoint, type BadgeTone } from '@trainerpro/ui';
import type { RoutineEditorDay, RoutineEditorItemKind, RoutineEditorItemMeta } from '@trainerpro/shared';
import { DayGrouping, GroupFrame, type GroupMember, type GroupType, type OnGroup } from './DayGrouping';
import { DayWarmups, type OnWarmups } from './DayWarmups';
import type { WarmupEditActions } from './WarmupExercisesModal';
import type { SetPatch } from './ClientSeriesTable';
import { FolderTabs } from '../../../components/FolderTabs';
import { RoutineItemCard, type CardItem, type ItemActions } from './RoutineItemCard';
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

function bind(actions: RoutineDayActions, item: CardItem, index: number, onKeepActive?: () => void): ItemActions {
  const ref = { id: item.id, kind: item.kind };
  return {
    onAddSet: () => actions.onAddSet(ref),
    onDuplicate: () => actions.onDuplicate(ref),
    onMeta: (meta) => actions.onMeta(ref, meta),
    onMove: (direction) => {
      onKeepActive?.();
      void actions.onPlace(ref, direction === 'left' ? index - 1 : index + 1);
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
  const closed = day.outcome && day.outcome !== 'pending';
  const lockKey = closed
    ? 'coach.clientRoutine.lock.day'
    : isWeekPeriod(props.cycleDays)
      ? 'coach.clientRoutine.lock.week'
      : 'coach.clientRoutine.lock.cycle';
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
        <Badge
          label={t(`coach.clientRoutine.outcome.${day.outcome ?? 'pending'}`)}
          tone={OUTCOME_TONE[day.outcome ?? 'pending']}
        />
        {day.editable ? null : props.readOnlyPreview ? (
          <Badge label={t('coach.clientRoutine.readOnly')} tone="neutral" />
        ) : (
          <Badge label={t(lockKey)} tone="warning" />
        )}
      </View>
    </View>
  );
}

type ListedItem = CardItem & { sortOrder: number };
type PickState = { members: GroupMember[]; toggle: (member: GroupMember) => void };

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

function groupMarker(day: RoutineEditorDay, item: ListedItem): string | undefined {
  if (!item.groupId) return undefined;
  const index = day.groups.findIndex((group) => group.id === item.groupId);
  if (index < 0) return undefined;
  return `${day.groups[index]?.groupType === 'SUPERSET' ? 'S' : 'C'}${index + 1}`;
}

function tabChecked(item: ListedItem, copying: boolean, copy?: DayCopyControls, picking?: PickState | null): boolean | null {
  if (copying) return Boolean(copy?.picks.some((pick) => sameRef(pick, item)));
  if (picking) return picking.members.some((member) => sameRef(member, item));
  return null;
}

function ItemTabsPanel(props: {
  actions: RoutineDayActions;
  activeItemKey?: string;
  copy?: DayCopyControls;
  day: RoutineEditorDay;
  items: ListedItem[];
  onSelectItemKey?: (key: string) => void;
  onUngroup: (items: GroupMember[]) => void;
  picking: PickState | null;
  t: Translate;
}): React.JSX.Element | null {
  const { actions, copy, day, items, picking, t } = props;
  const [localActiveKey, setLocalActiveKey] = useState('');
  const resolvedActiveKey = props.activeItemKey ?? localActiveKey;
  const setActiveKey = (key: string) => {
    setLocalActiveKey(key);
    props.onSelectItemKey?.(key);
  };
  const keyOf = (item: ListedItem) => `${item.kind}:${item.id}`;
  const index = Math.max(
    0,
    items.findIndex((item) => keyOf(item) === resolvedActiveKey),
  );
  const active = items[index];
  if (!active) return null;
  const copying = Boolean(copy?.mode);
  const onSelect = (key: string) => {
    setActiveKey(key);
    const item = items.find((candidate) => keyOf(candidate) === key);
    if (!item) return;
    if (copying) copy?.onTogglePick({ id: item.id, kind: item.kind });
    else if (picking && !item.groupId) picking.toggle({ id: item.id, kind: item.kind });
  };
  const card = (
    <RoutineItemCard
      actions={bind(actions, active, index, () => setActiveKey(keyOf(active)))}
      drag={null}
      editable={day.editable && !copying && !picking}
      first={index === 0}
      item={active}
      key={keyOf(active)}
      last={index === items.length - 1}
      selection={null}
      t={t}
    />
  );
  const group = active.groupId ? day.groups.find((item) => item.id === active.groupId) : undefined;
  const members = active.groupId
    ? items.filter((item) => item.groupId === active.groupId).map((item) => ({ id: item.id, kind: item.kind }))
    : [];
  const handleReorder = (from: number, to: number) => {
    const moved = items[from];
    if (!moved) return;
    if (from === index) setActiveKey(keyOf(moved));
    void Promise.resolve(actions.onPlace({ id: moved.id, kind: moved.kind }, to)).catch(() => undefined);
  };
  return (
    <View style={styles.body}>
      <FolderTabs
        activeId={keyOf(active)}
        ariaLabel={t('coach.routine.blockTabs.aria')}
        compact
        onReorder={day.editable && !copying && !picking ? handleReorder : undefined}
        onSelect={onSelect}
        tabs={items.map((item, tabIndex) => ({
          checked: tabChecked(item, copying, copy, picking),
          id: keyOf(item),
          label: item.displayName,
          marker: groupMarker(day, item),
          number: String(tabIndex + 1),
        }))}
        testID="week-block-tabs"
      />
      {group ? (
        <GroupFrame
          count={members.length}
          editable={day.editable}
          label={t(`coach.clientRoutine.group.${group.groupType}`)}
          onUngroup={() => props.onUngroup(members)}
          t={t}
        >
          {card}
        </GroupFrame>
      ) : (
        card
      )}
    </View>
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
  activeItemKey?: string;
  cycleDays: number;
  day: RoutineEditorDay;
  onSelectItemKey?: (key: string) => void;
  readOnlyPreview?: boolean;
  t: Translate;
  copy?: DayCopyControls;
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
                  setMode(type);
                  setPicked([]);
                }}
                selectedCount={picked.length}
                t={t}
              />
            ) : null}
            {props.copy && day.editable ? <CopyBar copy={props.copy} t={t} /> : null}
            <ItemTabsPanel
              actions={actions}
              activeItemKey={props.activeItemKey}
              copy={props.copy}
              day={day}
              items={items}
              onSelectItemKey={props.onSelectItemKey}
              onUngroup={(items) => actions.onGroup(day.id, items, null)}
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
