import React from 'react';
import { Text, View } from 'react-native';
import { ClientPreviewButton } from '../../../../features/client-preview/ClientPreview';
import { RoutineDraftPreview } from '../../../../features/client-preview/RoutineDraftPreview';
import { PlanningHelp } from '../../../../features/help/PlanningHelp';
import { s } from '../../RoutinePlanner.styles';
import type { DraftState } from '../../RoutinePlanner.types';
import { resolvePlannerContextBanner, type PlannerContextBanner } from './planner-context';
import { RoutinePlannerMetaFields } from './RoutinePlannerMetaFields';
import { topSectionStyles } from './RoutinePlannerTopSection.layout-styles';
import { SuccessBanner } from './SuccessBanner';
import type { PlannerLabels } from './planner-labels';

type Props = {
  clientName?: null | string;
  draft: DraftState;
  editingId?: string | null;
  isClientPlan?: boolean;
  isDraft?: boolean;
  isReadOnly: boolean;
  labels: PlannerLabels;
  objectiveOptions: Array<{
    id: string;
    label: string;
  }>;
  saveDisabled?: boolean;
  saveSuccess: boolean;
  setDraft: React.Dispatch<React.SetStateAction<DraftState>>;
  showAssign?: boolean;
  t: (key: string, options?: Record<string, unknown>) => string;
};

export function RoutinePlannerTopSection(props: Props): React.JSX.Element {
  const banner = resolvePlannerContextBanner(
    {
      clientName: props.clientName,
      editingId: props.editingId,
      isClientPlan: Boolean(props.isClientPlan),
      isGlobal: props.draft.scope === 'GLOBAL',
      isReadOnly: props.isReadOnly,
      routineName: props.draft.name,
    },
    props.t,
  );
  return (
    <>
      <Text style={s.title}>{props.t(props.labels.titleKey)}</Text>
      {props.saveSuccess && <SuccessBanner t={props.t} />}
      <PlannerContextCard banner={banner} />
      <PlannerGuidanceCard
        draft={props.draft}
        isDraft={Boolean(props.isDraft)}
        saveDisabled={props.saveDisabled}
        showAssign={Boolean(props.showAssign)}
        t={props.t}
      />
      <RoutinePlannerMetaFields
        draft={props.draft}
        isReadOnly={props.isReadOnly}
        objectiveOptions={props.objectiveOptions}
        setDraft={props.setDraft}
        t={props.t}
      />
    </>
  );
}

function PlannerContextCard({ banner }: { banner: PlannerContextBanner }): React.JSX.Element {
  const isClient = banner.kind === 'client';
  return (
    <View style={isClient ? topSectionStyles.clientBanner : topSectionStyles.templateBanner} testID="planner-context-banner">
      <View style={isClient ? topSectionStyles.clientBadge : topSectionStyles.templateBadge}>
        <Text style={isClient ? topSectionStyles.clientBadgeText : topSectionStyles.templateBadgeText}>{banner.badge}</Text>
      </View>
      <Text style={topSectionStyles.contextTitle}>{banner.title}</Text>
      <Text style={topSectionStyles.contextSubtitle}>{banner.subtitle}</Text>
    </View>
  );
}

function PlannerGuidanceCard(props: {
  draft: DraftState;
  isDraft: boolean;
  saveDisabled?: boolean;
  showAssign: boolean;
  t: Props['t'];
}): React.JSX.Element {
  return (
    <View style={topSectionStyles.guidanceCard} testID="planner-guidance-card">
      <PlanningHelp inline kind={props.showAssign ? 'assign' : 'save'} />
      <View style={topSectionStyles.previewBox}>
        <Text style={topSectionStyles.previewTitle}>{props.t('coach.routine.previewCard.title')}</Text>
        <Text style={topSectionStyles.previewBody}>{props.t('coach.routine.previewCard.hint')}</Text>
        <View style={topSectionStyles.previewAction}>
          <ClientPreviewButton disabled={props.saveDisabled} isDraft={props.isDraft}>
            <RoutineDraftPreview draft={props.draft} />
          </ClientPreviewButton>
        </View>
      </View>
    </View>
  );
}
