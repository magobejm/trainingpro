import { nextWeekStart } from '@trainerpro/shared';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import {
  useClientManagementSectionsQuery,
  useUpdateClientManagementSectionsMutation,
  type ClientManagementSectionView,
} from '../../../data/hooks/useClientManagementSections';
import {
  archiveSection,
  buildSectionLists,
  groupSectionsByAction,
  restoreSection,
  type SectionActionSignals,
  type SectionGroup,
} from './ClientProfileSectionsBoard.model';
import { formatIsoDateInLocale, formatNutritionPlanSummary } from '../client-profile-format';
import { styles } from './ClientProfileSectionsBoard.styles';
import type { SectionId, SectionItem } from './ClientProfileSectionsBoard.types';
import { ClientProfileArchivedDrawer } from './ClientProfileSectionsBoard.ArchivedDrawer';
import { ClientProfileSectionsBoardHeader } from './ClientProfileSectionsBoard.Header';
import { ClientProfileSectionRow } from './ClientProfileSectionsBoard.Row';
import { ClientProfilePlanRows } from './ClientProfilePlanRows';
import { ClientTimelineDrawer } from './ClientTimelineDrawer';
import { ClientExternalDrawer } from '../ClientExternalDrawer';
import { useClientWellnessQuery, type ClientWellnessResponse } from '../../../data/hooks/useClientWellness';
import { useClientNutritionPlansQuery, useUnassignNutritionPlansMutation } from '../../../data/hooks/useNutrition';
import { readSetupData } from '../nutrition/nutrition-tdee.utils';
import type { NutritionPlan } from '../nutrition/nutrition.types';
import { useClientPhysicalTestsQuery, type ClientPhysicalTestAssignmentView } from '../../../data/hooks/usePhysicalTests';
import { useCoachTriage } from '../../../data/hooks/useCoachTriage';
import { useIncidentsQuery, type IncidentView } from '../../../data/hooks/useIncidents';
import { useMutationFeedback } from '../../../data/hooks/useFeedbackMutation';
import { buildDefaultWellnessRange } from '../client-mood.helpers';

type Props = {
  clientId: string;
  hasTrainingPlan: boolean;
  onOpenChat?: () => void;
  onOpenIncidents?: () => void;
  onOpenMood?: () => void;
  onOpenNutrition?: () => void;
  onOpenProgress?: () => void;
  onOpenTests?: () => void;
  onOpenCompare?: () => void;
  onOpenMeasures?: () => void;
  onOpenPlanning?: () => void;
  onOpenVolume?: () => void;
  onOpenTrainingPlanner: () => void;
  clientName: string;
  onUnassignTrainingPlan: () => void;
  t: (key: string, params?: Record<string, number | string>) => string;
  trainingPlanName?: string;
};

type BoardUiState = {
  openMenuId: null | SectionId;
  setOpenMenuId: (value: null | SectionId) => void;
  setShowArchivedDrawer: React.Dispatch<React.SetStateAction<boolean>>;
  setShowTimeline: React.Dispatch<React.SetStateAction<boolean>>;
  setShowExternal: React.Dispatch<React.SetStateAction<boolean>>;
  showArchivedDrawer: boolean;
  showExternal: boolean;
  showTimeline: boolean;
};

type BoardViewModel = {
  items: ClientManagementSectionView[];
  assignments: ClientPhysicalTestAssignmentView[];
  wellness: ClientWellnessResponse | undefined;
  onArchive: (id: SectionId) => Promise<void>;
  onCloseArchived: () => void;
  onCloseTimeline: () => void;
  onCloseExternal: () => void;
  onDropArchive: (sourceId: null | SectionId) => void;
  onRestore: (id: SectionId) => Promise<void>;
  onOpenTimeline: () => void;
  onOpenExternal: () => void;
  onToggleArchived: () => void;
  onToggleMenu: (id: SectionId) => void;
  openMenuId: null | SectionId;
  showArchivedDrawer: boolean;
  showExternal: boolean;
  showTimeline: boolean;
};

export function ClientProfileSectionsBoard(props: Props): React.JSX.Element {
  const vm = useBoardViewModel(props.clientId);
  const { i18n } = useTranslation();
  const lists = useMemo(() => buildSectionLists(vm.items), [vm.items]);
  const language = i18n.language || 'es';
  const moodSubtitle = resolveMoodSubtitle(vm.wellness, props.t);
  const testsSubtitle = resolveNextTestSubtitle(vm.assignments, language, props.t);
  const nutritionPlans = useClientNutritionPlansQuery(props.clientId).data;
  const nutritionSubtitle = resolveNutritionSubtitle(nutritionPlans, props.t);
  const unassignNutrition = useUnassignNutritionPlansMutation(props.clientId);
  useMutationFeedback(unassignNutrition);
  const unreadChat = useCoachTriage().query.data?.chat.find((row) => row.clientId === props.clientId);
  const chatSubtitle = unreadChatSince(unreadChat?.since, language, props.t);
  const incidents = useIncidentsQuery({ clientId: props.clientId }).data ?? [];
  const openIncidents = incidents.filter((row) => row.status === 'OPEN');
  const incidentSubtitle = latestIncidentSubtitle(incidents, language, props.t);
  const hasNutritionPlan = Boolean(nutritionPlans?.length);
  const groups = useMemo(() => {
    const signals = buildSignals(
      vm.wellness,
      vm.assignments,
      openIncidents.length,
      Boolean(unreadChat),
      props.hasTrainingPlan,
      hasNutritionPlan,
    );
    return groupSectionsByAction(lists.activeSections, signals);
  }, [
    lists.activeSections,
    vm.wellness,
    vm.assignments,
    openIncidents.length,
    unreadChat,
    props.hasTrainingPlan,
    hasNutritionPlan,
  ]);
  const onUnassignNutrition = () => {
    vm.onToggleMenu('nutrition');
    unassignNutrition.mutate();
  };
  return (
    <View style={styles.board}>
      <ClientProfileSectionsBoardHeader
        archivedCount={lists.archivedSections.length}
        onDropArchive={vm.onDropArchive}
        onToggleArchived={vm.onToggleArchived}
        t={props.t}
      />
      {groups.map((group, groupIndex) => (
        <SectionGroupBlock
          key={group.id}
          chatSubtitle={chatSubtitle}
          chatUnread={Boolean(unreadChat)}
          group={group}
          hasNutritionPlan={hasNutritionPlan}
          incidentCount={openIncidents.length}
          incidentSubtitle={incidentSubtitle}
          isLastGroup={groupIndex === groups.length - 1}
          moodSubtitle={moodSubtitle}
          nutritionSubtitle={nutritionSubtitle}
          onUnassignNutrition={onUnassignNutrition}
          props={props}
          testsSubtitle={testsSubtitle}
          vm={vm}
        />
      ))}
      <ClientProfileArchivedDrawer
        archived={lists.archivedSections}
        onClose={vm.onCloseArchived}
        onRestore={vm.onRestore}
        t={props.t}
        visible={vm.showArchivedDrawer}
      />
      <ClientTimelineDrawer
        clientId={props.clientId}
        clientName={props.clientName}
        onClose={vm.onCloseTimeline}
        t={props.t}
        visible={vm.showTimeline}
      />
      <ClientExternalDrawer clientId={props.clientId} onClose={vm.onCloseExternal} t={props.t} visible={vm.showExternal} />
    </View>
  );
}

function useBoardViewModel(clientId: string): BoardViewModel {
  const ui = useBoardUiState();
  const items = useClientManagementSectionsQuery(clientId).data ?? [];
  const mutation = useUpdateClientManagementSectionsMutation(clientId);
  const range = useMemo(() => buildDefaultWellnessRange(), []);
  const wellness = useClientWellnessQuery(clientId, range.dateFrom, range.dateTo).data;
  const assignments = useClientPhysicalTestsQuery(clientId).data ?? [];
  return {
    assignments,
    items,
    wellness,
    onArchive: (id) => saveItems(mutation, archiveSection(items, id), ui.setOpenMenuId),
    onCloseArchived: () => ui.setShowArchivedDrawer(false),
    onCloseTimeline: () => ui.setShowTimeline(false),
    onCloseExternal: () => ui.setShowExternal(false),
    onDropArchive: (sourceId) => onDropArchive(items, sourceId, mutation, ui.setOpenMenuId),
    onOpenExternal: () => openExternal(ui),
    onOpenTimeline: () => openTimeline(ui),
    onRestore: (id) => saveItems(mutation, restoreSection(items, id), ui.setOpenMenuId),
    onToggleArchived: () => toggleArchived(ui),
    onToggleMenu: (id) => ui.setOpenMenuId(ui.openMenuId === id ? null : id),
    openMenuId: ui.openMenuId,
    showArchivedDrawer: ui.showArchivedDrawer,
    showExternal: ui.showExternal,
    showTimeline: ui.showTimeline,
  };
}

function useBoardUiState(): BoardUiState {
  const [openMenuId, setOpenMenuId] = useState<null | SectionId>(null);
  const [showArchivedDrawer, setShowArchivedDrawer] = useState(false);
  const [showTimeline, setShowTimeline] = useState(false);
  const [showExternal, setShowExternal] = useState(false);
  return {
    openMenuId,
    setOpenMenuId,
    setShowArchivedDrawer,
    setShowExternal,
    setShowTimeline,
    showArchivedDrawer,
    showExternal,
    showTimeline,
  };
}

function openExternal(ui: BoardUiState): void {
  ui.setOpenMenuId(null);
  ui.setShowArchivedDrawer(false);
  ui.setShowTimeline(false);
  ui.setShowExternal(true);
}

function openTimeline(ui: BoardUiState): void {
  ui.setOpenMenuId(null);
  ui.setShowArchivedDrawer(false);
  ui.setShowTimeline(true);
}

function toggleArchived(ui: BoardUiState): void {
  ui.setShowTimeline(false);
  ui.setShowArchivedDrawer((value) => !value);
}

function SectionGroupBlock(input: {
  chatSubtitle?: string;
  chatUnread: boolean;
  group: SectionGroup;
  hasNutritionPlan: boolean;
  incidentCount: number;
  incidentSubtitle?: string;
  isLastGroup: boolean;
  moodSubtitle?: string;
  nutritionSubtitle?: string;
  onUnassignNutrition: () => void;
  props: Props;
  testsSubtitle?: string;
  vm: BoardViewModel;
}): React.JSX.Element {
  const { group, props, vm } = input;
  const attention = group.id === 'attention';
  return (
    <View style={styles.groupSection}>
      <Text style={attention ? styles.groupTitleAttention : styles.groupTitle}>{props.t(group.titleKey)}</Text>
      <View style={attention ? styles.attentionList : styles.mainList}>
        {group.items.map((item, index) =>
          renderRow(
            item,
            input.isLastGroup && index >= group.items.length - 2,
            props,
            vm,
            input.chatUnread,
            input.incidentCount,
            input.chatSubtitle,
            input.incidentSubtitle,
            input.moodSubtitle,
            input.testsSubtitle,
            input.nutritionSubtitle,
            input.hasNutritionPlan,
            input.onUnassignNutrition,
          ),
        )}
        {group.id === 'plans' ? (
          <ClientProfilePlanRows
            clientId={props.clientId}
            hasTrainingPlan={props.hasTrainingPlan}
            trainingPlanName={props.trainingPlanName}
          />
        ) : null}
      </View>
    </View>
  );
}

function renderRow(
  item: SectionItem,
  placeMenuUp: boolean,
  props: Props,
  vm: BoardViewModel,
  chatUnread: boolean,
  incidentCount: number,
  chatSubtitle?: string,
  incidentSubtitle?: string,
  moodSubtitle?: string,
  testsSubtitle?: string,
  nutritionSubtitle?: string,
  hasNutritionPlan = false,
  onUnassignNutrition: () => void = () => undefined,
): React.JSX.Element {
  return (
    <ClientProfileSectionRow
      key={item.id}
      chatSubtitle={chatSubtitle}
      chatUnread={chatUnread}
      incidentCount={incidentCount}
      incidentSubtitle={incidentSubtitle}
      hasNutritionPlan={hasNutritionPlan}
      hasTrainingPlan={props.hasTrainingPlan}
      item={item}
      moodSubtitle={moodSubtitle}
      nutritionSubtitle={nutritionSubtitle}
      testsSubtitle={testsSubtitle}
      onArchive={() => void vm.onArchive(item.id)}
      onOpenChat={props.onOpenChat}
      onOpenCompare={props.onOpenCompare}
      onOpenExternal={vm.onOpenExternal}
      onOpenIncidents={props.onOpenIncidents}
      onOpenMood={props.onOpenMood}
      onOpenNutrition={props.onOpenNutrition}
      onOpenProgress={props.onOpenProgress}
      onOpenTests={props.onOpenTests}
      onOpenMeasures={props.onOpenMeasures}
      onOpenPlanning={props.onOpenPlanning}
      onOpenVolume={props.onOpenVolume}
      onOpenTimeline={vm.onOpenTimeline}
      onOpenTrainingPlanner={props.onOpenTrainingPlanner}
      onToggleMenu={() => vm.onToggleMenu(item.id)}
      onUnassignNutritionPlan={onUnassignNutrition}
      onUnassignTrainingPlan={props.onUnassignTrainingPlan}
      placeMenuUp={placeMenuUp}
      showMenu={vm.openMenuId === item.id}
      t={props.t}
      trainingPlanName={props.trainingPlanName}
      clientId={props.clientId}
    />
  );
}

function latestIncidentSubtitle(incidents: IncidentView[], language: string, t: Props['t']): string | undefined {
  const latest = [...incidents].sort((left, right) => right.createdAt.localeCompare(left.createdAt))[0];
  if (!latest) return undefined;
  const reviewed = Boolean(latest.reviewedAt);
  return t(reviewed ? 'coach.clientProfile.details.incidents.reviewed' : 'coach.clientProfile.details.incidents.latest', {
    date: formatOpenedAt(latest.reviewedAt ?? latest.createdAt, language),
    text: excerpt(latest.description),
  });
}

function excerpt(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= 90) return clean;
  return `${clean.slice(0, 87).trimEnd()}…`;
}

function formatOpenedAt(value: string, language: string): string {
  return new Date(value).toLocaleString(language, { day: 'numeric', hour: '2-digit', minute: '2-digit', month: 'short' });
}

function unreadChatSince(since: string | undefined, language: string, t: Props['t']): string | undefined {
  if (!since) return undefined;
  const date = new Date(since).toLocaleString(language, {
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    month: 'short',
  });
  return t('coach.clientProfile.details.chat.unreadSince', { date });
}

function resolveNutritionSubtitle(plans: NutritionPlan[] | undefined, t: Props['t']): string | undefined {
  const plan = plans?.find((item) => item.type === 'ESTRUCTURADO') ?? plans?.[0];
  if (!plan) return undefined;
  const calories = readSetupData(plan.setupData)?.targetCalories;
  return formatNutritionPlanSummary(plan.name, calories, t);
}

function resolveNextTestSubtitle(
  assignments: ClientPhysicalTestAssignmentView[],
  language: string,
  t: Props['t'],
): string | undefined {
  const next = findNextScheduledTest(assignments);
  if (!next) return undefined;
  return t('coach.clientProfile.details.tests.next', {
    date: formatIsoDateInLocale(next.date, language),
    name: next.name,
  });
}

function findNextScheduledTest(assignments: ClientPhysicalTestAssignmentView[]): { date: string; name: string } | undefined {
  const today = localDateKey(new Date());
  const upcoming = assignments.flatMap((assignment) =>
    assignment.schedules
      .filter((schedule) => !schedule.done && schedule.scheduledDate >= today)
      .map((schedule) => ({ date: schedule.scheduledDate, name: assignment.physicalTest.name })),
  );
  upcoming.sort((left, right) => left.date.localeCompare(right.date));
  return upcoming[0];
}

function buildSignals(
  wellness: ClientWellnessResponse | undefined,
  assignments: ClientPhysicalTestAssignmentView[],
  openIncidentsCount: number,
  unreadChat: boolean,
  hasTrainingPlan: boolean,
  hasNutritionPlan: boolean,
): SectionActionSignals {
  const upcoming = nextWeekStart(localDateKey(new Date()));
  const hasNextWeekLoad = Boolean((wellness?.weeklyLoads ?? []).some((load) => load.weekStartDate >= upcoming));
  const nextTest = findNextScheduledTest(assignments);
  const limitDate = shiftDateKey(localDateKey(new Date()), 7);
  const upcomingTestSoon = Boolean(nextTest && nextTest.date <= limitDate);
  return { hasNextWeekLoad, hasNutritionPlan, hasTrainingPlan, openIncidentsCount, unreadChat, upcomingTestSoon };
}

function shiftDateKey(dayKey: string, deltaDays: number): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  const date = new Date(y ?? 1970, (m ?? 1) - 1, (d ?? 1) + deltaDays);
  return localDateKey(date);
}

function localDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function resolveMoodSubtitle(wellness: ClientWellnessResponse | undefined, t: Props['t']): string | undefined {
  if (!wellness) return undefined;
  const upcoming = nextWeekStart(localDateKey(new Date()));
  if ((wellness.weeklyLoads ?? []).some((load) => load.weekStartDate >= upcoming)) {
    return t('coach.clientProfile.details.mood.nextWeekLoad');
  }
  if (wellness.summary.reportsCount > 0) {
    return t('coach.clientProfile.details.mood.reportsCount', { count: wellness.summary.reportsCount });
  }
  if (wellness.summary.sessionsWithWellness > 0) {
    return t('coach.clientProfile.details.mood.sessionsCount', { count: wellness.summary.sessionsWithWellness });
  }
  return undefined;
}

function onDropArchive(
  items: ClientManagementSectionView[],
  sourceId: null | SectionId,
  mutation: ReturnType<typeof useUpdateClientManagementSectionsMutation>,
  setOpenMenuId: (value: null | SectionId) => void,
): void {
  if (!sourceId) return;
  setOpenMenuId(null);
  void mutation.mutateAsync(archiveSection(items, sourceId));
}

async function saveItems(
  mutation: ReturnType<typeof useUpdateClientManagementSectionsMutation>,
  items: ClientManagementSectionView[],
  setOpenMenuId: (value: null | SectionId) => void,
): Promise<void> {
  setOpenMenuId(null);
  await mutation.mutateAsync(items);
}
