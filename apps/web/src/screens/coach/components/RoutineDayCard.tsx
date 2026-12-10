import { EmptyIllustration } from '../../../components/EmptyIllustrations';
import React, { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { s } from '../RoutinePlanner.styles';
import type { DraftBlock, DraftDay } from '../RoutinePlanner.types';
import { DayHeader } from './RoutineDayCard/DayHeader';
import { BlockTabs, CopyBar, type CopyControls } from './RoutinePlanner/BlockTabs';
import { RoutineBlockCard } from './RoutineBlockCard';
import type { PlannerLabels } from './RoutinePlanner/planner-labels';
import type { PlannerViewState } from './RoutinePlanner/usePlannerViewState';
import { useGroupManagement } from '../hooks/useGroupManagement';
import { Button, EmptyState, colors, fontSize, space } from '@trainerpro/ui';

interface RoutineDayCardProps {
  day: DraftDay;
  dayIdx: number;
  daysCount: number;
  dayLabels?: string[];
  isFirst: boolean;
  isLast: boolean;
  readOnly?: boolean;
  onRename: (title: string) => void;
  onRemove: () => void;
  onAddBlock: () => void;
  onAddWarmupTemplate?: () => void;
  onRemoveWarmupTemplate?: (templateId: string) => void;
  onViewWarmupTemplate?: (templateId: string) => void;
  onUpdateBlockField: (blockId: string, field: keyof DraftBlock, value: unknown) => void;
  onMoveBlock: (blockIdx: number, direction: -1 | 1) => void;
  onRemoveBlock: (blockId: string) => void;
  onMoveBlockToDay: (blockIdx: number, targetDayIdx: number) => void;
  onMoveDay: (direction: -1 | 1) => void;
  onUpdateDay: (updated: DraftDay) => void;
  labels?: PlannerLabels;
  lastAddedBlockId?: string | null;
  view?: PlannerViewState;
  copy?: CopyControls;
}

export function RoutineDayCard(props: RoutineDayCardProps) {
  const vm = useRoutineDayCardModel(props);
  const { day, readOnly } = props;
  const { dayIdx, daysCount, isCollapsed, t } = vm;

  return (
    <View style={s.dayCardOuter}>
      <DayHeader
        blockCount={day.blocks.length}
        dayNumber={dayIdx + 1}
        daysCount={daysCount}
        isCollapsed={isCollapsed}
        isFirst={props.isFirst}
        isLast={props.isLast}
        onAddBlock={vm.onAddBlockClick}
        onMoveDay={props.onMoveDay}
        onPickWarmup={props.onAddWarmupTemplate}
        onRemove={props.onRemove}
        onRemoveWarmup={props.onRemoveWarmupTemplate}
        onRename={props.onRename}
        onToggleCollapse={vm.toggleCollapsed}
        onViewWarmup={props.onViewWarmupTemplate}
        readOnly={!!readOnly}
        t={t}
        title={day.title}
        warmupTemplates={day.warmupTemplates}
      />
      {/* Group mode bar */}
      {!readOnly && !isCollapsed && (
        <GroupModeBar
          groupMode={vm.groupMode}
          selectedCount={vm.selectedBlockIds.length}
          t={t}
          onStartCircuit={() => vm.startGroupMode('CIRCUIT')}
          onStartSuperset={() => vm.startGroupMode('SUPERSET')}
          onCancel={vm.cancelGroupMode}
          onConfirm={vm.handleConfirmGroup}
        />
      )}
      {!readOnly && !isCollapsed && props.copy && <CopyBar copy={props.copy} />}
      {!isCollapsed && (
        <View style={s.dayCardBody}>
          <DayBlocksContent
            copy={props.copy}
            day={day}
            dayIdx={dayIdx}
            daysCount={daysCount}
            dayLabels={props.dayLabels}
            lastAddedBlockId={props.lastAddedBlockId}
            view={props.view}
            readOnly={!!readOnly}
            groupMode={vm.groupMode}
            selectedBlockIds={vm.selectedBlockIds}
            t={t}
            onMoveBlock={props.onMoveBlock}
            onMoveBlockToDay={props.onMoveBlockToDay}
            onRemoveBlock={props.onRemoveBlock}
            onUpdateBlockField={props.onUpdateBlockField}
            onToggleBlockSelection={vm.toggleBlockSelection}
            onUpdateGroupNote={vm.handleUpdateGroupNote}
            onRemoveGroup={vm.handleRemoveGroup}
          />
        </View>
      )}
    </View>
  );
}

function useRoutineDayCardModel(props: RoutineDayCardProps) {
  const { t } = useTranslation();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { day, readOnly, dayIdx, daysCount } = props;
  const groups = useGroupManagement();

  const onAddBlockClick = () => {
    setIsCollapsed(false);
    props.onAddBlock();
  };
  const handleConfirmGroup = () => props.onUpdateDay(groups.confirmGroup(day));
  const handleRemoveGroup = (groupId: string) => props.onUpdateDay(groups.removeGroup(day, groupId));
  const handleUpdateGroupNote = (groupId: string, note: string) =>
    props.onUpdateDay(groups.updateGroupNote(day, groupId, note));

  return {
    ...groups,
    dayIdx,
    daysCount,
    handleConfirmGroup,
    handleRemoveGroup,
    handleUpdateGroupNote,
    isCollapsed,
    onAddBlockClick,
    readOnly,
    t,
    toggleCollapsed: () => setIsCollapsed((value) => !value),
  };
}

interface GroupModeBarProps {
  groupMode: 'CIRCUIT' | 'SUPERSET' | null;
  selectedCount: number;
  t: TFunction;
  onStartCircuit: () => void;
  onStartSuperset: () => void;
  onCancel: () => void;
  onConfirm: () => void;
}

function GroupModeBar({
  groupMode,
  selectedCount,
  t,
  onStartCircuit,
  onStartSuperset,
  onCancel,
  onConfirm,
}: GroupModeBarProps) {
  if (!groupMode) {
    return (
      <View style={gbs.bar}>
        <Button label={t('coach.routine.group.addCircuit')} onPress={onStartCircuit} size="sm" variant="secondary" />
        <Button label={t('coach.routine.group.addSuperset')} onPress={onStartSuperset} size="sm" variant="secondary" />
      </View>
    );
  }
  const labelKey = groupMode === 'CIRCUIT' ? 'coach.routine.group.circuit' : 'coach.routine.group.superset';
  const label = t(labelKey);
  return (
    <View style={[gbs.bar, gbs.activeBar]}>
      <Text style={gbs.hint}>{t('coach.routine.group.selectHint', { label, count: selectedCount })}</Text>
      <View style={gbs.spacer} />
      <Button label={t('coach.routine.delete.cancel')} onPress={onCancel} size="sm" variant="secondary" />
      {selectedCount >= 2 && <Button label={t('coach.routine.group.create', { label })} onPress={onConfirm} size="sm" />}
    </View>
  );
}

const gbs = {
  bar: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: space.sm,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    backgroundColor: colors.surfaceMuted,
    borderTopWidth: 1,
    borderTopColor: colors.background,
  },
  activeBar: { backgroundColor: colors.primarySoft },
  hint: { fontSize: fontSize.xs, color: colors.textMuted },
  spacer: { flex: 1 },
};

interface DayBlocksContentProps {
  copy?: CopyControls;
  day: DraftDay;
  dayIdx: number;
  daysCount: number;
  dayLabels?: string[];
  lastAddedBlockId?: string | null;
  view?: PlannerViewState;
  readOnly: boolean;
  groupMode: 'CIRCUIT' | 'SUPERSET' | null;
  selectedBlockIds: string[];
  t: TFunction;
  onMoveBlock: (idx: number, dir: -1 | 1) => void;
  onMoveBlockToDay: (idx: number, target: number) => void;
  onRemoveBlock: (id: string) => void;
  onUpdateBlockField: (id: string, f: keyof DraftBlock, v: unknown) => void;
  onToggleBlockSelection: (blockId: string) => void;
  onUpdateGroupNote: (groupId: string, note: string) => void;
  onRemoveGroup: (groupId: string) => void;
}

export function useActiveBlockId(day: DraftDay, lastAddedBlockId?: string | null, view?: PlannerViewState) {
  const [localId, setLocalId] = useState<string>(day.blocks[0]?.id ?? '');
  const activeId = view ? (view.activeBlockByDay[day.id] ?? day.blocks[0]?.id ?? '') : localId;
  const setActiveId = (id: string) => (view ? view.setActiveBlock(day.id, id) : setLocalId(id));
  const setActiveRef = useRef(setActiveId);
  setActiveRef.current = setActiveId;
  // Focus a newly added block exactly once; later edits (sets, fields) must never move the tab.
  const handledRef = useRef<string | null>(lastAddedBlockId ?? null);
  useEffect(() => {
    if (!lastAddedBlockId || handledRef.current === lastAddedBlockId) return;
    if (!day.blocks.some((block) => block.id === lastAddedBlockId)) return;
    handledRef.current = lastAddedBlockId;
    setActiveRef.current(lastAddedBlockId);
  }, [lastAddedBlockId, day.blocks]);
  const resolved = day.blocks.some((block) => block.id === activeId) ? activeId : (day.blocks[0]?.id ?? '');
  return [resolved, setActiveId] as const;
}

function DayBlocksContent(props: DayBlocksContentProps) {
  const { day, readOnly, t } = props;
  const [activeId, setActiveId] = useActiveBlockId(day, props.lastAddedBlockId, props.view);
  if (day.blocks.length === 0) {
    return <EmptyState icon={<EmptyIllustration kind={'library'} />} title={t('coach.routine.day.noExercises')} />;
  }
  const idx = Math.max(
    0,
    day.blocks.findIndex((block) => block.id === activeId),
  );
  const block = day.blocks[idx]!;
  const copyMode = Boolean(props.copy?.mode);
  const inGroupMode = !!props.groupMode;
  const checkedIds = copyMode
    ? (props.copy?.picks.map((pick) => pick.blockId) ?? [])
    : inGroupMode
      ? props.selectedBlockIds
      : null;
  const onSelect = (blockId: string) => {
    setActiveId(blockId);
    if (copyMode) props.copy?.onTogglePick(day.id, blockId);
    else if (inGroupMode && !day.blocks.find((item) => item.id === blockId)?.groupId) props.onToggleBlockSelection(blockId);
  };
  const group = block.groupId ? (day.groups ?? []).find((item) => item.id === block.groupId) : undefined;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
      <BlockTabs
        activeId={block.id}
        checkedIds={checkedIds}
        day={day}
        dayIdx={props.dayIdx}
        onReorder={readOnly || copyMode || inGroupMode ? undefined : (from, to) => moveWithinDay(props, from, to)}
        onSelect={onSelect}
      />
      {group ? <GroupBar group={group} onRemove={() => props.onRemoveGroup(group.id)} readOnly={readOnly} t={t} /> : null}
      <RoutineBlockCard
        block={block}
        dayIdx={props.dayIdx}
        daysCount={props.daysCount}
        dayLabels={props.dayLabels}
        isFirst={idx === 0}
        isGrouped={Boolean(group)}
        isLast={idx === day.blocks.length - 1}
        isNew
        key={block.id}
        editing={props.view?.editMode}
        onEditingChange={props.view?.setEditMode}
        onMove={(dir) => props.onMoveBlock(idx, dir)}
        onMoveToDay={(target) => props.onMoveBlockToDay(idx, target)}
        onRemove={() => props.onRemoveBlock(block.id)}
        onUpdateField={(f, v) => props.onUpdateBlockField(block.id, f, v)}
        readOnly={readOnly || inGroupMode || copyMode}
      />
    </div>
  );
}

function GroupBar(props: {
  group: NonNullable<DraftDay['groups']>[number];
  onRemove: () => void;
  readOnly: boolean;
  t: TFunction;
}) {
  const { group, t } = props;
  const label = t(group.groupType === 'SUPERSET' ? 'coach.routine.group.superset' : 'coach.routine.group.circuit');
  return (
    <View style={[gbs.bar, gbs.activeBar]}>
      <Text style={gbs.hint}>{group.note ? `${label} · ${group.note}` : label}</Text>
      <View style={gbs.spacer} />
      {props.readOnly ? null : (
        <Button label={t('coach.routine.group.a11y.remove')} onPress={props.onRemove} size="sm" variant="secondary" />
      )}
    </View>
  );
}

function moveWithinDay(props: DayBlocksContentProps, from: number, to: number) {
  if (from < to) {
    for (let idx = from; idx < to; idx += 1) {
      props.onMoveBlock(idx, 1);
    }
    return;
  }
  for (let idx = from; idx > to; idx -= 1) {
    props.onMoveBlock(idx, -1);
  }
}
