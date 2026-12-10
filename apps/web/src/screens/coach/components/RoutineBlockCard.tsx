/* eslint-disable max-lines-per-function */
import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { s } from '../RoutinePlanner.styles';
import type { DraftBlock } from '../RoutinePlanner.types';
import { MoveMenu } from './RoutineBlockCard/MoveMenu';
import { BlockFields } from './RoutineBlockCard/BlockFields';
import { ProgressionPanel } from './RoutineBlockCard/ProgressionPanel';
import { BlockNotesModal } from './RoutineBlockCard/BlockNotesModal';
import { BlockHeader } from './RoutineBlockCard/BlockHeader';
import { BlockDetailModal } from './RoutineBlockCard/BlockDetailModal';
import { RoutineBlockImage } from './RoutineBlockCard/RoutineBlockImage';

interface RoutineBlockCardProps {
  block: DraftBlock;
  dayIdx: number;
  isFirst: boolean;
  isLast: boolean;
  isNew?: boolean;
  isGrouped?: boolean;
  hideAdvanced?: boolean;
  daysCount: number;
  dayLabels?: string[];
  readOnly?: boolean;
  /** Optional controlled edit mode (pencil) so it survives tab/day switches. */
  editing?: boolean;
  onEditingChange?: (value: boolean) => void;
  onUpdateField: (field: keyof DraftBlock, value: unknown) => void;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
  onMoveToDay: (targetDayIdx: number) => void;
}

function useBlockCardState(isNew?: boolean, editing?: boolean, onEditingChange?: (value: boolean) => void) {
  const [showMove, setShowMove] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showNotesModal, setShowNotesModal] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(!isNew);
  const [localEditing, setLocalEditing] = useState(false);
  const controlled = editing !== undefined && onEditingChange !== undefined;
  const isEditing = controlled ? editing : localEditing;
  const setIsEditing = (next: boolean | ((cur: boolean) => boolean)) => {
    const value = typeof next === 'function' ? next(isEditing) : next;
    if (controlled) onEditingChange(value);
    else setLocalEditing(value);
  };
  return {
    showMove,
    setShowMove,
    showDetailModal,
    setShowDetailModal,
    showNotesModal,
    setShowNotesModal,
    isCollapsed,
    setIsCollapsed,
    isEditing,
    setIsEditing,
  };
}

export function RoutineBlockCard(props: RoutineBlockCardProps) {
  const { t } = useTranslation();
  const state = useBlockCardState(props.isNew, props.editing, props.onEditingChange);
  const fieldsReadOnly = !!props.readOnly || !state.isEditing;

  const handleToggleEdit = () => {
    if (!state.isEditing) state.setIsCollapsed(false);
    state.setIsEditing(!state.isEditing);
  };

  return (
    <View style={s.blockCard}>
      <BlockHeader
        daysCount={props.daysCount}
        displayName={props.block.displayName}
        hasTrainerNote={Boolean(props.block.notes?.trim())}
        importedFromWarmup={props.block.fromWarmupTemplate}
        isCollapsed={state.isCollapsed}
        isEditing={state.isEditing}
        isFirst={props.isFirst}
        isGrouped={props.isGrouped}
        isLast={props.isLast}
        onMove={props.onMove}
        onOpenNotes={() => state.setShowNotesModal(true)}
        onRemove={props.onRemove}
        onShowMove={() => state.setShowMove(!state.showMove)}
        onShowDetail={() => state.setShowDetailModal(true)}
        onToggleCollapse={() => state.setIsCollapsed((v) => !v)}
        onToggleEdit={handleToggleEdit}
        onUpdateName={(v) => props.onUpdateField('displayName', v)}
        readOnly={!!props.readOnly}
        t={t}
        type={props.block.type}
      />
      {!state.isCollapsed && (
        <>
          {state.showMove && props.daysCount > 1 && (
            <MoveMenu
              dayIdx={props.dayIdx}
              daysCount={props.daysCount}
              dayLabels={props.dayLabels}
              onMoveToDay={props.onMoveToDay}
              t={t}
            />
          )}
          <View style={s.blockBodyRow}>
            <View style={s.blockImageCol}>
              <RoutineBlockImage block={props.block} />
            </View>
            <View style={s.blockBodyFieldsWrap}>
              <BlockFields
                block={props.block}
                hideAdvanced={props.hideAdvanced}
                onUpdateField={props.onUpdateField}
                readOnly={fieldsReadOnly}
                t={t}
              />
              <ProgressionPanel block={props.block} onUpdateField={props.onUpdateField} readOnly={fieldsReadOnly} t={t} />
            </View>
          </View>
        </>
      )}
      <BlockDetailModal
        block={props.block}
        onClose={() => state.setShowDetailModal(false)}
        visible={state.showDetailModal}
      />
      <BlockNotesModal
        block={props.block}
        isEditing={state.isEditing}
        onClose={() => state.setShowNotesModal(false)}
        onUpdate={(v) => props.onUpdateField('notes', v)}
        t={t}
        visible={state.showNotesModal}
      />
    </View>
  );
}
