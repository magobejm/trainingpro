import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Modal, TextField, colors, fontSize, radius, space } from '@trainerpro/ui';
import { useUnassignRoutineMutation } from '../../../../data/hooks/useClientMutations';
import { useClientsQuery, useClientObjectivesQuery, type ClientObjectiveView } from '../../../../data/hooks/useClientsQuery';
import { PlanningHelp } from '../../../../features/help/PlanningHelp';
import { useRoutineHandoffPrompt } from '../../RoutineHandoffDialog';
import { type RoutineAssignOptions } from '../../routine-handoff';
import { SaveRoutineClientRow } from './SaveRoutineClientRow';
import {
  assignButtonState,
  filterAssignClients,
  resolveClientAssignmentStatus,
  type ClientAssignmentStatus,
} from './save-routine-modal.logic';

const SCROLL_KEYBOARD_TAPS = 'handled' as const;

type Translate = (k: string, opts?: Record<string, unknown>) => string;

function isVersionConflict(error: unknown): boolean {
  return typeof error === 'object' && error != null && 'status' in error && error.status === 409;
}

interface SaveRoutineModalProps {
  visible: boolean;
  initialName: string;
  isGlobal?: boolean;
  onClose: () => void;
  onSave: (name: string) => Promise<void>;
  onPrepareAssignment?: (name: string) => Promise<string>;
  onSaveAndAssign: (name: string, clientId: string, options?: RoutineAssignOptions) => Promise<void>;
  onAssignOnly?: (clientId: string, options?: RoutineAssignOptions) => Promise<void>;
  templateId?: string | null;
  t: Translate;
}

function ObjectiveFilterRow(props: {
  objectives: ClientObjectiveView[];
  selectedObjectiveId: string | null;
  onSelect: (id: string | null) => void;
}) {
  if (props.objectives.length === 0) return null;
  return (
    <View style={styles.objectiveFilterRow}>
      {props.objectives.map((obj) => {
        const active = props.selectedObjectiveId === obj.id;
        return (
          <Pressable
            key={obj.id}
            onPress={() => props.onSelect(active ? null : obj.id)}
            style={[styles.objectiveChip, active && styles.objectiveChipActive]}
          >
            <Text style={[styles.objectiveChipText, active && styles.objectiveChipTextActive]}>{obj.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function AssignmentStatusBanner(props: {
  selectedClientName: string;
  selectedStatus: ClientAssignmentStatus | null;
  isAlreadyAssigned: boolean;
  t: Translate;
}) {
  const { selectedClientName, selectedStatus, isAlreadyAssigned, t } = props;
  if (isAlreadyAssigned) {
    return (
      <View style={styles.infoBanner}>
        <Text style={styles.bannerText}>{t('coach.routine.saveModal.alreadyAssigned')}</Text>
      </View>
    );
  }
  if (selectedStatus?.relation === 'other') {
    const message = selectedStatus.currentRoutineName
      ? t('coach.routine.saveModal.replaceWarning', {
          client: selectedClientName,
          routine: selectedStatus.currentRoutineName,
        })
      : t('coach.routine.saveModal.replaceWarningUnknown', { client: selectedClientName });
    return (
      <View style={styles.warningBanner}>
        <Text style={styles.bannerText}>{message}</Text>
      </View>
    );
  }
  return null;
}

function ModalFooterActions(props: {
  isGlobal?: boolean;
  isBusy: boolean;
  isSaving: boolean;
  assignDisabled: boolean;
  isReplacement: boolean;
  onSaveOnly: () => void;
  onSaveAndAssign: () => void;
  onAssignOnly: () => void;
  t: Translate;
}) {
  const { isGlobal, isBusy, isSaving, assignDisabled, isReplacement, t } = props;
  if (isGlobal) {
    const label = isReplacement ? t('coach.routine.saveModal.replaceAndAssign') : t('coach.routine.saveModal.assignOnly');
    return <Button disabled={assignDisabled} label={label} loading={isSaving} onPress={props.onAssignOnly} />;
  }
  const assignLabel = isSaving
    ? t('coach.routine.saveModal.saving')
    : isReplacement
      ? t('coach.routine.saveModal.saveAndReplace')
      : t('coach.routine.saveModal.saveAndAssign');
  return (
    <>
      <Button
        disabled={isBusy}
        label={isSaving ? t('coach.routine.saveModal.saving') : t('coach.routine.saveModal.saveOnly')}
        onPress={props.onSaveOnly}
        variant="secondary"
      />
      <Button disabled={assignDisabled} label={assignLabel} loading={isSaving} onPress={props.onSaveAndAssign} />
    </>
  );
}

function ClientSelectionList(props: {
  clients: ReturnType<typeof filterAssignClients>;
  objectives: ClientObjectiveView[];
  search: string;
  selectedObjectiveId: string | null;
  selectedClientId: string | null;
  pendingUnassignClientId: string | null;
  isBusy: boolean;
  isUnassigning: boolean;
  templateId?: string | null;
  onSearchChange: (value: string) => void;
  onSelectObjective: (id: string | null) => void;
  onSelectClient: (clientId: string) => void;
  onRequestUnassign: (clientId: string) => void;
  onCancelUnassign: () => void;
  onConfirmUnassign: (clientId: string) => void;
  t: Translate;
}) {
  const { t } = props;
  return (
    <View style={styles.field}>
      <TextField
        label={t('coach.routine.saveModal.assignClient')}
        onChangeText={props.onSearchChange}
        placeholder={t('coach.routine.saveModal.searchClient')}
        value={props.search}
      />
      <ObjectiveFilterRow
        objectives={props.objectives}
        onSelect={props.onSelectObjective}
        selectedObjectiveId={props.selectedObjectiveId}
      />
      <Text style={styles.sectionLabel}>{t('coach.routine.saveModal.quickAssign')}</Text>
      {props.clients.map((client) => (
        <SaveRoutineClientRow
          client={client}
          isBusy={props.isBusy}
          isConfirmingUnassign={props.pendingUnassignClientId === client.id}
          isSelected={client.id === props.selectedClientId}
          isUnassigning={props.isUnassigning && props.pendingUnassignClientId === client.id}
          key={client.id}
          onCancelUnassign={props.onCancelUnassign}
          onConfirmUnassign={() => props.onConfirmUnassign(client.id)}
          onRequestUnassign={() => props.onRequestUnassign(client.id)}
          onSelect={() => props.onSelectClient(client.id)}
          status={resolveClientAssignmentStatus(client, props.templateId)}
          t={t}
        />
      ))}
    </View>
  );
}

function useSaveRoutineModalState(props: SaveRoutineModalProps) {
  const { visible, initialName, isGlobal, onClose, onSave, onSaveAndAssign, onAssignOnly, templateId, t } = props;
  const { data: clients = [] } = useClientsQuery();
  const { data: objectives = [] } = useClientObjectivesQuery();
  const unassignRoutine = useUnassignRoutineMutation();
  const [name, setName] = useState(initialName);
  const [search, setSearch] = useState('');
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [selectedObjectiveId, setSelectedObjectiveId] = useState<string | null>(null);
  const [pendingUnassignClientId, setPendingUnassignClientId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [nameTouched, setNameTouched] = useState(false);
  const handoff = useRoutineHandoffPrompt(t);

  useEffect(() => {
    setPendingUnassignClientId(null);
    if (!visible) return;
    setName(initialName);
    setSearch('');
    setSelectedClientId(null);
    setSelectedObjectiveId(null);
    setSaveError(null);
    setIsSaving(false);
    setNameTouched(false);
  }, [visible, initialName]);

  const isUnassigning = unassignRoutine.isPending;
  const isBusy = isSaving || isUnassigning;
  const nameError = !isGlobal && nameTouched && !name.trim() ? t('coach.clientProfile.validation.required') : null;
  const filtered = filterAssignClients(clients, search, selectedObjectiveId);
  const selectedClient = clients.find((client) => client.id === selectedClientId) ?? null;
  const selectedClientName = selectedClient ? `${selectedClient.firstName} ${selectedClient.lastName}`.trim() : '';
  const selectedStatus = selectedClient ? resolveClientAssignmentStatus(selectedClient, templateId) : null;
  const buttonState = assignButtonState(selectedStatus, Boolean(isGlobal));

  const actions = useSaveRoutineModalActions({
    handoff,
    isBusy,
    name,
    onAssignOnly,
    onClose,
    onPrepareAssignment: props.onPrepareAssignment,
    onSave,
    onSaveAndAssign,
    selectedClientId,
    selectedClientName,
    setIsSaving,
    setNameTouched,
    setPendingUnassignClientId,
    setSaveError,
    t,
    templateId,
    unassignRoutine,
  });

  return {
    assignDisabled: buttonState.disabled || isBusy,
    buttonState,
    filtered,
    handleConfirmUnassign: actions.handleConfirmUnassign,
    handleSaveOnly: actions.handleSaveOnly,
    handoff,
    isBusy,
    isSaving,
    isUnassigning,
    name,
    nameError,
    objectives,
    pendingUnassignClientId,
    reviewAndAssign: actions.reviewAndAssign,
    saveError,
    search,
    selectedClientId,
    selectedClientName,
    selectedObjectiveId,
    selectedStatus,
    setName,
    setNameTouched,
    setPendingUnassignClientId,
    setSaveError,
    setSearch,
    setSelectedClientId,
    setSelectedObjectiveId,
  };
}

function useSaveRoutineModalActions(params: {
  handoff: ReturnType<typeof useRoutineHandoffPrompt>;
  isBusy: boolean;
  name: string;
  onAssignOnly?: SaveRoutineModalProps['onAssignOnly'];
  onClose: SaveRoutineModalProps['onClose'];
  onPrepareAssignment?: SaveRoutineModalProps['onPrepareAssignment'];
  onSave: SaveRoutineModalProps['onSave'];
  onSaveAndAssign: SaveRoutineModalProps['onSaveAndAssign'];
  selectedClientId: string | null;
  selectedClientName: string;
  setIsSaving: (v: boolean) => void;
  setNameTouched: (v: boolean) => void;
  setPendingUnassignClientId: (v: string | null) => void;
  setSaveError: (v: string | null) => void;
  t: SaveRoutineModalProps['t'];
  templateId?: string | null;
  unassignRoutine: ReturnType<typeof useUnassignRoutineMutation>;
}) {
  const { handoff, isBusy, name, selectedClientId, setIsSaving, setNameTouched, setSaveError, t, templateId } = params;
  const readError = (err: unknown) =>
    ((err as { message?: string })?.message ?? '') || t('coach.routine.saveModal.saveErrorFallback');

  async function handleSaveOnly() {
    setNameTouched(true);
    setSaveError(null);
    setIsSaving(true);
    try {
      await params.onSave(name);
      params.onClose();
    } catch (err) {
      if (!isVersionConflict(err)) setSaveError(readError(err));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirmUnassign(clientId: string) {
    setSaveError(null);
    try {
      await params.unassignRoutine.mutateAsync(clientId);
    } catch (err) {
      setSaveError(readError(err));
    } finally {
      params.setPendingUnassignClientId(null);
    }
  }

  async function reviewAndAssign(save: boolean) {
    if (!selectedClientId || isBusy) return;
    setNameTouched(true);
    setSaveError(null);
    setIsSaving(true);
    try {
      const confirmed = await handoff.ask({
        clientId: selectedClientId,
        clientName: params.selectedClientName,
        routineName: name,
        candidateTemplateId: templateId ?? undefined,
        prepare: save && params.onPrepareAssignment ? () => params.onPrepareAssignment!(name) : undefined,
        submit: async (options) => {
          if (save) await params.onSaveAndAssign(name, selectedClientId, options);
          else await params.onAssignOnly?.(selectedClientId, options);
        },
      });
      if (confirmed) params.onClose();
    } finally {
      setIsSaving(false);
    }
  }

  return { handleConfirmUnassign, handleSaveOnly, reviewAndAssign };
}

export function SaveRoutineModal(props: SaveRoutineModalProps) {
  const { visible, isGlobal, onClose, templateId, t } = props;
  const state = useSaveRoutineModalState(props);
  if (!visible) return null;

  return (
    <>
      <Modal
        closeLabel={t('common.close')}
        dismissOnOverlay
        footer={
          <ModalFooterActions
            assignDisabled={state.assignDisabled}
            isBusy={state.isBusy}
            isGlobal={isGlobal}
            isReplacement={state.buttonState.isReplacement}
            isSaving={state.isSaving}
            onAssignOnly={() => void state.reviewAndAssign(false)}
            onSaveAndAssign={() => void state.reviewAndAssign(true)}
            onSaveOnly={() => void state.handleSaveOnly()}
            t={t}
          />
        }
        onClose={onClose}
        scroll={false}
        title={isGlobal ? t('coach.routine.saveModal.assignOnlyTitle') : t('coach.routine.saveModal.title')}
        visible={visible && !state.handoff.isOpen}
      >
        <PlanningHelp kind={isGlobal ? 'assign' : 'save'} />
        <ScrollView
          contentContainerStyle={styles.bodyContent}
          keyboardShouldPersistTaps={SCROLL_KEYBOARD_TAPS}
          showsVerticalScrollIndicator={false}
          style={styles.body}
        >
          {state.saveError ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{state.saveError}</Text>
            </View>
          ) : null}
          {!isGlobal && (
            <TextField
              error={state.nameError}
              label={t('coach.routine.saveModal.name')}
              onBlur={() => state.setNameTouched(true)}
              onChangeText={state.setName}
              placeholder={t('coach.routine.saveModal.namePlaceholder')}
              required
              value={state.name}
            />
          )}
          <ClientSelectionList
            clients={state.filtered}
            isBusy={state.isBusy}
            isUnassigning={state.isUnassigning}
            objectives={state.objectives}
            onCancelUnassign={() => state.setPendingUnassignClientId(null)}
            onConfirmUnassign={(clientId) => void state.handleConfirmUnassign(clientId)}
            onRequestUnassign={(clientId) => {
              state.setSaveError(null);
              state.setPendingUnassignClientId(clientId);
            }}
            onSearchChange={state.setSearch}
            onSelectClient={(clientId) => {
              state.setPendingUnassignClientId(null);
              state.setSelectedClientId((prev) => (prev === clientId ? null : clientId));
            }}
            onSelectObjective={state.setSelectedObjectiveId}
            pendingUnassignClientId={state.pendingUnassignClientId}
            search={state.search}
            selectedClientId={state.selectedClientId}
            selectedObjectiveId={state.selectedObjectiveId}
            templateId={templateId}
            t={t}
          />
        </ScrollView>
        <AssignmentStatusBanner
          isAlreadyAssigned={state.buttonState.isAlreadyAssigned}
          selectedClientName={state.selectedClientName}
          selectedStatus={state.selectedStatus}
          t={t}
        />
      </Modal>
      {state.handoff.dialog}
    </>
  );
}

const styles = StyleSheet.create({
  body: { maxHeight: '60vh' as unknown as number },
  bodyContent: { gap: space.lg },
  field: { gap: space.sm },
  objectiveFilterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm },
  objectiveChip: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
  },
  objectiveChipActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  objectiveChipText: { color: colors.textMuted, fontSize: fontSize.xs, fontWeight: '500' },
  objectiveChipTextActive: { color: colors.primary },
  sectionLabel: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginTop: space.sm,
  },
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  errorBannerText: { color: colors.danger, fontSize: fontSize.sm, lineHeight: 18 },
  warningBanner: {
    backgroundColor: colors.warningSoft,
    borderColor: colors.warning,
    borderRadius: radius.md,
    borderWidth: 1,
    marginTop: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  infoBanner: {
    backgroundColor: colors.infoSoft,
    borderColor: colors.info,
    borderRadius: radius.md,
    borderWidth: 1,
    marginTop: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  bannerText: { color: colors.text, fontSize: fontSize.sm, lineHeight: 18 },
});
