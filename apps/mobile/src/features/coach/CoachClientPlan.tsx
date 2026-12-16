import React, { useState } from 'react';
import { Text } from 'react-native';
import type { ClientView } from '@trainerpro/shared';
import { useCoachQuery } from '../../data/hooks/useCoachData';
import { useCoachCopy } from '../../screens/coach/coach-copy';
import { CoachButton, CoachPage, CoachStatus, useCoachUi } from './CoachUi';
import { CoachPlannerScreen } from './CoachPlannerScreen';

export function CoachClientPlan({ clientId }: { clientId: string }): React.JSX.Element {
  const c = useCoachCopy();
  const ui = useCoachUi();
  const [picking, setPicking] = useState(false);
  const client = useCoachQuery<ClientView>('/clients/' + clientId);
  if (!client.data) {
    return (
      <CoachPage title={c('routines')}>
        <CoachStatus query={client} />
      </CoachPage>
    );
  }
  if (client.data.trainingPlanId) {
    return <CoachPlannerScreen clientId={clientId} initialPlanId={client.data.trainingPlanId} />;
  }
  if (picking) return <CoachPlannerScreen clientId={clientId} />;
  return (
    <CoachPage title={c('routines')}>
      <Text style={ui.text}>{c('noRoutine')}</Text>
      <CoachButton label={c('assignRoutine')} onPress={() => setPicking(true)} />
    </CoachPage>
  );
}
