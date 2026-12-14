import React from 'react';
import { Text } from 'react-native';
import { CoachPage, useCoachUi } from './CoachUi';
import { useCoachCopy } from '../../screens/coach/coach-copy';

const TOPICS = ['clients', 'planner', 'nutrition', 'chat', 'incidents'] as const;

export function CoachHelpScreen(): React.JSX.Element {
  const c = useCoachCopy();
  const ui = useCoachUi();
  return (
    <CoachPage title={c('help')}>
      <Text style={ui.muted}>{c('help')}</Text>
      {TOPICS.map((topic) => (
        <Text key={topic} style={ui.card}>
          {c(topic === 'planner' ? 'planner' : topic === 'clients' ? 'clients' : topic === 'chat' ? 'chat' : topic)}
        </Text>
      ))}
    </CoachPage>
  );
}
