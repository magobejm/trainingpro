import { ProgressionContext } from '../RoutineBlockCard/ProgressionContext';
import { RoutinePdfButton } from '../../../../features/pdf/PlanPdfButton';
import React, { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { s } from '../../RoutinePlanner.styles';
import { DayTabs } from './DayTabs';
import { RoutineDayCard } from '../RoutineDayCard';
import { pasteBlocks, type BlockPick } from '../../RoutinePlanner.helpers';
import { SaveRoutineModal } from './SaveRoutineModal';
import type { DraftDay, DraftState, BlockType, DraftBlock } from '../../RoutinePlanner.types';
import type { RoutineTemplateView } from '../../../../data/hooks/useRoutineTemplates';
import { ROUTINE_LABELS, type PlannerLabels } from './planner-labels';
import { useWarmupTemplatesQuery } from '../../../../data/hooks/useWarmupTemplates';
import { RoutinePlannerModals } from './RoutinePlannerModals';
import { createWarmupTemplateSelector, removeWarmupTemplateFromDay } from './RoutinePlannerLayout.helpers';
import { RoutinePlannerTopSection } from './RoutinePlannerTopSection';
import { NeatSection } from './NeatSection';
import { WarmupTemplateDetailModal } from './WarmupTemplateDetailModal';
import { Button, useToast } from '@trainerpro/ui';
import { useClientByIdQuery } from '../../../../data/hooks/useClientsQuery';
import { Breadcrumbs } from '../../../../layout/Breadcrumbs';
import { buildClientCrumbs, buildLibraryPlannerCrumbs } from '../../../../layout/crumbs';
import { styles as clientStyles } from '../../clients-screen.styles';
interface LayoutProps {
  clientContextId?: null | string;
  clientContextName?: null | string;
  objectiveOptions: Array<{ id: string; label: string }>;
  onAssignTemplate?: (templateId: string) => Promise<void>;
  onBack?: () => void;
  backLabelKey?: string;
  t: (k: string, options?: Record<string, unknown>) => string;
  viewOnlyMode?: boolean;
  uiState: {
    editingId: string | null;
    setEditingId: (id: string | null) => void;
    saveSuccess: boolean;
    setSaveSuccess: (v: boolean) => void;
    deletingId: string | null;
    setDeletingId: (id: string | null) => void;
    pickerType: BlockType | null;
    setPickerType: (t: BlockType | null) => void;
    showWarmupTemplatePicker: boolean;
    setShowWarmupTemplatePicker: (value: boolean) => void;
    showSaveModal: boolean;
    setShowSaveModal: (v: boolean) => void;
    copyMode: boolean;
    setCopyMode: (v: boolean) => void;
    copiedBlocks: BlockPick[];
    setCopiedBlocks: React.Dispatch<React.SetStateAction<BlockPick[]>>;
  };
  draftState: {
    draft: DraftState;
    setDraft: React.Dispatch<React.SetStateAction<DraftState>>;
    activeDayIdx: number;
    setActiveDayIdx: (i: number) => void;
    addDay: () => void;
    removeDay: (dayIdx: number) => void;
    renameDay: (dayIdx: number, title: string) => void;
    onAddBlock: (dayIdx: number, type: BlockType, libraryId: string, name: string) => void;
    onUpdateBlockField: (dayIdx: number, blockId: string, field: keyof DraftBlock, value: unknown) => void;
    onMoveBlock: (dayIdx: number, blockIdx: number, direction: -1 | 1) => void;
    onMoveBlockToDay: (fromIdx: number, bIdx: number, toIdx: number) => void;
    onRemoveBlock: (dayIdx: number, blockId: string) => void;
    moveDay: (fromIdx: number, dir: -1 | 1) => void;
    updateDay: (dayIdx: number, updated: DraftDay) => void;
    lastAddedBlockId: string | null;
    view?: import('./usePlannerViewState').PlannerViewState;
    onPasteBlocks: (picks: BlockPick[], targetDayId: string) => void;
  };
  onSave: (name: string) => Promise<void>;
  onPrepareAssignment?: (name: string) => Promise<string>;
  onSaveAndAssign: (
    name: string,
    clientId: string,
    options?: import('../../routine-handoff').RoutineAssignOptions,
  ) => Promise<void>;
  saveDisabled?: boolean;
  isDraft?: boolean;
  statusNode?: React.ReactNode;
  onAssignOnly?: (clientId: string, options?: import('../../routine-handoff').RoutineAssignOptions) => Promise<void>;
  templates: RoutineTemplateView[];
  deleteMutation: {
    isPending: boolean;
    mutate: (id: string, opts?: { onSettled?: () => void }) => void;
  };
  labels?: PlannerLabels;
}

type OpenPickerFn = (dayIdx: number, type: BlockType) => void;

function buildDraftHandlers(
  draftState: LayoutProps['draftState'],
  onOpenPicker: OpenPickerFn,
  onOpenWarmupTemplatePicker: (dayIdx: number) => void,
  onRemoveWarmupTemplate: (dayIdx: number, templateId: string) => void,
  onViewWarmupTemplate: (dayIdx: number, templateId: string) => void,
) {
  return {
    onOpenPicker,
    onOpenWarmupTemplatePicker,
    onRemoveWarmupTemplate,
    onViewWarmupTemplate,
    moveDay: draftState.moveDay,
    onMoveBlock: draftState.onMoveBlock,
    onMoveBlockToDay: draftState.onMoveBlockToDay,
    onRemoveBlock: draftState.onRemoveBlock,
    onUpdateBlockField: draftState.onUpdateBlockField,
    removeDay: draftState.removeDay,
    renameDay: draftState.renameDay,
    updateDay: draftState.updateDay,
  };
}

function RoutineMainSection(
  props: LayoutProps & {
    onOpenPicker: OpenPickerFn;
    onOpenWarmupTemplatePicker: (dayIdx: number) => void;
    onRemoveWarmupTemplate: (dayIdx: number, templateId: string) => void;
    onViewWarmupTemplate: (dayIdx: number, templateId: string) => void;
  },
) {
  const { t, draftState, labels = ROUTINE_LABELS, viewOnlyMode } = props;
  const isReadOnly = viewOnlyMode || draftState.draft.scope === 'GLOBAL';
  return (
    <>
      <RoutineDayList
        draftState={draftState}
        t={t}
        uiState={props.uiState}
        isReadOnly={isReadOnly}
        labels={labels}
        onOpenPicker={props.onOpenPicker}
        onOpenWarmupTemplatePicker={props.onOpenWarmupTemplatePicker}
        onRemoveWarmupTemplate={props.onRemoveWarmupTemplate}
        onViewWarmupTemplate={props.onViewWarmupTemplate}
      />
    </>
  );
}

function useCopyPaste(props: {
  draftState: LayoutProps['draftState'];
  uiState: LayoutProps['uiState'];
  t: LayoutProps['t'];
}) {
  const toast = useToast();
  const { draftState, uiState, t } = props;
  const day = draftState.draft.days[draftState.activeDayIdx];
  const togglePick = (dayId: string, blockId: string) =>
    uiState.setCopiedBlocks((current) =>
      current.some((pick) => pick.blockId === blockId)
        ? current.filter((pick) => pick.blockId !== blockId)
        : [...current, { blockId, dayId }],
    );
  const cancel = () => {
    uiState.setCopyMode(false);
    uiState.setCopiedBlocks([]);
  };
  const paste = () => {
    if (!day) return;
    const pasted = pasteBlocks(draftState.draft.days, uiState.copiedBlocks, day.id).find((item) => item.id === day.id)
      ?.blocks.length;
    draftState.onPasteBlocks(uiState.copiedBlocks, day.id);
    const count = (pasted ?? day.blocks.length) - day.blocks.length;
    toast.success(t('coach.routine.copy.pasted', { count, day: day.title }));
    cancel();
  };
  return {
    count: uiState.copiedBlocks.length,
    mode: uiState.copyMode,
    onCancel: cancel,
    onPaste: paste,
    onToggleMode: () => (uiState.copyMode ? cancel() : uiState.setCopyMode(true)),
    onTogglePick: togglePick,
    picks: uiState.copiedBlocks,
  };
}

function RoutineDayList(props: {
  draftState: LayoutProps['draftState'];
  uiState: LayoutProps['uiState'];
  t: LayoutProps['t'];
  isReadOnly: boolean;
  labels: PlannerLabels;
  onOpenPicker: OpenPickerFn;
  onOpenWarmupTemplatePicker: (dayIdx: number) => void;
  onRemoveWarmupTemplate: (dayIdx: number, templateId: string) => void;
  onViewWarmupTemplate: (dayIdx: number, templateId: string) => void;
}) {
  const { draftState, isReadOnly, t } = props;
  const copy = useCopyPaste(props);
  const handlers = buildDraftHandlers(
    draftState,
    props.onOpenPicker,
    props.onOpenWarmupTemplatePicker,
    props.onRemoveWarmupTemplate,
    props.onViewWarmupTemplate,
  );
  const days = draftState.draft.days;
  const idx = draftState.activeDayIdx;
  const day = days[idx];
  const dayLabels = days.map((item) => item.title);
  return (
    <>
      <DayTabs
        activeIdx={idx}
        addLabelKey={props.labels.addContainerKey}
        days={days.map((item) => ({ blockCount: item.blocks.length, id: item.id, title: item.title }))}
        onAdd={draftState.addDay}
        onMoveBlockToDay={draftState.onMoveBlockToDay}
        onSelect={draftState.setActiveDayIdx}
        readOnly={isReadOnly}
        t={t}
      />
      {day ? (
        <RoutineDayCard
          copy={isReadOnly ? undefined : copy}
          day={day}
          dayIdx={idx}
          dayLabels={dayLabels}
          daysCount={days.length}
          isFirst={idx === 0}
          isLast={idx === days.length - 1}
          key={day.id}
          labels={props.labels}
          lastAddedBlockId={draftState.lastAddedBlockId}
          view={draftState.view}
          onAddBlock={() => handlers.onOpenPicker(idx, 'strength')}
          onAddWarmupTemplate={() => handlers.onOpenWarmupTemplatePicker(idx)}
          onMoveBlock={(bIdx, dir) => handlers.onMoveBlock(idx, bIdx, dir)}
          onMoveBlockToDay={(bIdx, target) => handlers.onMoveBlockToDay(idx, bIdx, target)}
          onMoveDay={(dir) => handlers.moveDay(idx, dir)}
          onRemove={() => handlers.removeDay(idx)}
          onRemoveBlock={(blockId) => handlers.onRemoveBlock(idx, blockId)}
          onRemoveWarmupTemplate={(templateId) => handlers.onRemoveWarmupTemplate(idx, templateId)}
          onRename={(title) => handlers.renameDay(idx, title)}
          onUpdateBlockField={(bid, f, v) => handlers.onUpdateBlockField(idx, bid, f, v)}
          onUpdateDay={(updated) => handlers.updateDay(idx, updated)}
          onViewWarmupTemplate={(templateId) => handlers.onViewWarmupTemplate(idx, templateId)}
          readOnly={isReadOnly}
        />
      ) : null}
    </>
  );
}

function RoutineFooterSection(props: LayoutProps) {
  const { t, draftState, uiState, viewOnlyMode } = props;
  const isGlobal = draftState.draft.scope === 'GLOBAL';
  const showAssign = viewOnlyMode || isGlobal;
  return (
    <>
      <View style={[s.saveBar, { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }]}>
        <RoutinePdfButton
          draft={draftState.draft}
          isDraft={Boolean(props.isDraft)}
          clientName={props.clientContextName ?? undefined}
          disabled={props.saveDisabled}
        />
        <Button
          disabled={props.saveDisabled}
          label={showAssign ? t('coach.routine.assign') : t('coach.routine.save')}
          onPress={() => uiState.setShowSaveModal(true)}
        />
      </View>
      <SaveRoutineModal
        initialName={draftState.draft.name}
        isGlobal={showAssign}
        onAssignOnly={props.onAssignOnly}
        onClose={() => uiState.setShowSaveModal(false)}
        templateId={uiState.editingId}
        onSave={props.onSave}
        onSaveAndAssign={props.onSaveAndAssign}
        onPrepareAssignment={props.onPrepareAssignment}
        t={t}
        visible={uiState.showSaveModal}
      />
    </>
  );
}

function usePickerHandlers(uiState: LayoutProps['uiState'], draftState: LayoutProps['draftState']) {
  const pendingDayIdxRef = useRef<number>(0);
  const [viewingWarmup, setViewingWarmup] = useState<{ dayIdx: number; templateId: string } | null>(null);

  function onOpenPicker(dayIdx: number, type: BlockType) {
    pendingDayIdxRef.current = dayIdx;
    uiState.setPickerType(type);
  }

  function onPickerSelect(libraryId: string, displayName: string, type: BlockType) {
    draftState.onAddBlock(pendingDayIdxRef.current, type, libraryId, displayName);
  }

  const onOpenWarmupTemplatePicker = (dayIdx: number) => {
    pendingDayIdxRef.current = dayIdx;
    uiState.setShowWarmupTemplatePicker(true);
  };

  const onSelectWarmupTemplate = createWarmupTemplateSelector(
    draftState.setDraft,
    uiState.setShowWarmupTemplatePicker,
    pendingDayIdxRef,
  );

  const onRemoveWarmupTemplate = (dayIdx: number, templateId: string) => {
    removeWarmupTemplateFromDay(draftState.setDraft, dayIdx, templateId);
  };

  const onViewWarmupTemplate = (dayIdx: number, templateId: string) => {
    setViewingWarmup({ dayIdx, templateId });
  };

  return {
    onOpenPicker,
    onOpenWarmupTemplatePicker,
    onPickerSelect,
    onSelectWarmupTemplate,
    onRemoveWarmupTemplate,
    onViewWarmupTemplate,
    viewingWarmup,
    setViewingWarmup,
  };
}

export function RoutinePlannerLayout(props: LayoutProps) {
  const { uiState, draftState } = props;
  const { data: warmupTemplates = [] } = useWarmupTemplatesQuery();
  const {
    onOpenPicker,
    onOpenWarmupTemplatePicker,
    onPickerSelect,
    onSelectWarmupTemplate,
    onRemoveWarmupTemplate,
    onViewWarmupTemplate,
    viewingWarmup,
    setViewingWarmup,
  } = usePickerHandlers(uiState, draftState);

  const viewingTemplate = viewingWarmup ? (warmupTemplates.find((t) => t.id === viewingWarmup.templateId) ?? null) : null;

  return (
    <View style={s.plannerColumn}>
      <ScrollView contentContainerStyle={s.page} style={s.plannerScroll}>
        <RoutineLayoutSections
          onOpenPicker={onOpenPicker}
          onOpenWarmupTemplatePicker={onOpenWarmupTemplatePicker}
          onRemoveWarmupTemplate={onRemoveWarmupTemplate}
          onViewWarmupTemplate={onViewWarmupTemplate}
          props={props}
        />
        <RoutinePlannerModals
          onPickerSelect={onPickerSelect}
          onSelectWarmupTemplate={onSelectWarmupTemplate}
          t={props.t}
          uiState={uiState}
          warmupTemplates={warmupTemplates}
        />
        <WarmupTemplateDetailModal
          templateId={viewingWarmup?.templateId}
          template={viewingTemplate}
          onClose={() => setViewingWarmup(null)}
          t={props.t}
          visible={viewingWarmup !== null}
        />
      </ScrollView>
      <RoutineFooterSection {...props} />
    </View>
  );
}

function RoutinePlannerOrigin(props: LayoutProps): React.JSX.Element | null {
  if (props.clientContextId) {
    return <RoutinePlannerCrumbs clientId={props.clientContextId} clientName={props.clientContextName ?? ''} t={props.t} />;
  }
  if (!props.onBack) return null;
  const crumbs = buildLibraryPlannerCrumbs({ kind: 'routine', t: props.t });
  return (
    <View style={clientStyles.breadcrumbCard}>
      <Breadcrumbs accessibilityLabel={props.t('app.breadcrumb')} crumbs={crumbs} />
    </View>
  );
}

function RoutinePlannerCrumbs(props: { clientId: string; clientName: string; t: LayoutProps['t'] }): React.JSX.Element {
  const listed = useClientByIdQuery(props.clientName.trim() ? '' : props.clientId).data;
  const listedName = listed ? `${listed.firstName} ${listed.lastName}`.trim() : '';
  const crumbs = buildClientCrumbs({
    clientId: props.clientId,
    clientName: props.clientName.trim() || listedName,
    mode: 'routine',
    t: props.t,
  });
  return (
    <View style={clientStyles.breadcrumbCard}>
      <Breadcrumbs accessibilityLabel={props.t('app.breadcrumb')} crumbs={crumbs} />
    </View>
  );
}

function RoutineLayoutSections(props: {
  onOpenPicker: OpenPickerFn;
  onOpenWarmupTemplatePicker: (dayIdx: number) => void;
  onRemoveWarmupTemplate: (dayIdx: number, templateId: string) => void;
  onViewWarmupTemplate: (dayIdx: number, templateId: string) => void;
  props: LayoutProps;
}) {
  const { draftState, uiState, t, labels = ROUTINE_LABELS, viewOnlyMode } = props.props;
  const clientId = props.props.clientContextId;
  const listed = useClientByIdQuery(clientId && !props.props.clientContextName?.trim() ? clientId : '').data;
  const listedName = listed ? `${listed.firstName} ${listed.lastName}`.trim() : '';
  const resolvedClientName = props.props.clientContextName?.trim() || listedName || null;
  const isReadOnly = viewOnlyMode || draftState.draft.scope === 'GLOBAL';
  const showAssign = viewOnlyMode || draftState.draft.scope === 'GLOBAL';
  const progression = {
    mesocycleMicrocycles: draftState.draft.mesocycleMicrocycles ?? null,
    microcycleDays: draftState.draft.expectedCompletionDays ?? null,
  };
  return (
    <ProgressionContext.Provider value={progression}>
      <RoutinePlannerOrigin {...props.props} clientContextName={resolvedClientName} />
      {props.props.statusNode}
      <RoutinePlannerTopSection
        clientName={resolvedClientName}
        draft={draftState.draft}
        editingId={uiState.editingId}
        isClientPlan={Boolean(clientId)}
        isDraft={Boolean(props.props.isDraft)}
        isReadOnly={isReadOnly}
        labels={labels}
        objectiveOptions={props.props.objectiveOptions}
        saveDisabled={props.props.saveDisabled}
        saveSuccess={uiState.saveSuccess}
        setDraft={draftState.setDraft}
        showAssign={showAssign}
        t={t}
      />
      <RoutineMainSection
        {...props.props}
        onOpenPicker={props.onOpenPicker}
        onOpenWarmupTemplatePicker={props.onOpenWarmupTemplatePicker}
        onRemoveWarmupTemplate={props.onRemoveWarmupTemplate}
        onViewWarmupTemplate={props.onViewWarmupTemplate}
      />
      <NeatSection
        isReadOnly={isReadOnly}
        neats={draftState.draft.neats ?? []}
        onChange={(neats) => draftState.setDraft((prev) => ({ ...prev, neats }))}
        t={t}
      />
    </ProgressionContext.Provider>
  );
}
