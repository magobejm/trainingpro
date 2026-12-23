import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { colors } from '@trainerpro/ui';
import { Dumbbell, History } from 'lucide-react';
import { useClientRoutineQuery } from '../../../data/hooks/useClientRoutine';
import { useRoutineAssignmentsQuery } from '../../../data/hooks/useRoutineAssignments';
import { useFormatDate } from '../../../i18n/useFormatDate';
import { clientPath } from '../../../layout/shell-routes';
import { humanizePlanName } from '../client-profile-format';
import { RoutineAssignmentHistory } from '../RoutineAssignmentHistory';
import { rowStyle, styles } from './ClientProfileSectionsBoard.styles';

export function ClientProfilePlanRows(props: {
  clientId: string;
  hasTrainingPlan: boolean;
  trainingPlanName?: string;
}): React.JSX.Element {
  const { t } = useTranslation();
  const format = useFormatDate();
  const navigate = useNavigate();
  const [historyOpen, setHistoryOpen] = useState(false);
  const history = useRoutineAssignmentsQuery(props.clientId, true).data?.pages[0]?.items ?? [];
  const assignment = history.find((item) => item.active) ?? history[0];
  const routine = useClientRoutineQuery(props.clientId).data?.routine;
  const routineName = humanizePlanName(routine?.name ?? props.trainingPlanName ?? '');
  const routineSubtitle =
    routine?.cycleDays && routineName
      ? t('coach.clientProfile.plan.routineMeta', { days: routine.cycleDays, name: routineName })
      : t('coach.clientProfile.details.trainingPlan.empty');
  const historySubtitle = assignment
    ? t('coach.clientProfile.plan.historyMeta', { date: format(assignment.appliedAt), version: assignment.version })
    : t('coach.clientProfile.plan.historyEmpty');
  return (
    <>
      {props.hasTrainingPlan ? (
        <FixedPlanRow
          icon={<Dumbbell color={colors.primary} size={18} />}
          onPress={() => navigate(clientPath(props.clientId, 'training'))}
          subtitle={routineSubtitle}
          title={t('coach.clientRoutine.title')}
        />
      ) : null}
      <FixedPlanRow
        icon={<History color={colors.primary} size={18} />}
        onPress={() => setHistoryOpen(true)}
        subtitle={historySubtitle}
        title={t('routineVersions.history')}
      />
      {historyOpen ? (
        <RoutineAssignmentHistory clientId={props.clientId} open onClose={() => setHistoryOpen(false)} />
      ) : null}
    </>
  );
}

function FixedPlanRow(props: {
  icon: React.ReactNode;
  onPress: () => void;
  subtitle: string;
  title: string;
}): React.JSX.Element {
  return (
    <div style={rowStyle}>
      <View style={[styles.iconShell, { backgroundColor: 'var(--tp-primarySoft)' }]}>{props.icon}</View>
      <Pressable onPress={props.onPress} style={styles.rowText}>
        <Text style={styles.rowTitle}>{props.title}</Text>
        <Text style={styles.rowSubtitle}>{props.subtitle}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={props.onPress}>
        <Text style={styles.chevron}>{'›'}</Text>
      </Pressable>
    </div>
  );
}
