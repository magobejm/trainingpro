import React from 'react';
import { Text, View } from 'react-native';
import { ClientPreviewButton } from '../../../../features/client-preview/ClientPreview';
import { RoutineDraftPreview } from '../../../../features/client-preview/RoutineDraftPreview';
import { HelpTopicLink } from '../../../../features/help/HelpLinks';
import { s } from '../../RoutinePlanner.styles';
import type { DraftState } from '../../RoutinePlanner.types';
import { RoutinePlannerMetaFields } from './RoutinePlannerMetaFields';
import { topSectionStyles } from './RoutinePlannerTopSection.layout-styles';
import { SuccessBanner } from './SuccessBanner';
import type { PlannerLabels } from './planner-labels';

type Props = {
  draft: DraftState;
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
  return (
    <>
      <Text style={s.title}>{props.t(props.labels.titleKey)}</Text>
      {props.saveSuccess && <SuccessBanner t={props.t} />}
      <RoutinePlannerMetaFields
        draft={props.draft}
        isReadOnly={props.isReadOnly}
        objectiveOptions={props.objectiveOptions}
        setDraft={props.setDraft}
        t={props.t}
      />
      <PlannerHelpActions
        draft={props.draft}
        isDraft={Boolean(props.isDraft)}
        saveDisabled={props.saveDisabled}
        showAssign={Boolean(props.showAssign)}
      />
    </>
  );
}

function PlannerHelpActions(props: {
  draft: DraftState;
  isDraft: boolean;
  saveDisabled?: boolean;
  showAssign: boolean;
}): React.JSX.Element {
  const topicId = props.showAssign ? 'assignment' : 'routines';
  return (
    <View style={topSectionStyles.helpActions} testID="planner-help-actions">
      <HelpTopicLink topicId={topicId} />
      <ClientPreviewButton disabled={props.saveDisabled} isDraft={props.isDraft}>
        <RoutineDraftPreview draft={props.draft} />
      </ClientPreviewButton>
    </View>
  );
}
