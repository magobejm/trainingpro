import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { defaultRange, type ProgressExerciseRef } from '@trainerpro/shared';
import '../../../i18n';
import { OverlayBackHeader } from '../../../shell/client/client-shell.primitives';
import { useScreenStyles } from '../../../theme/sessionStyles';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../../theme/theme';
import { formatClientProgressTitle } from '../client-display-format';
import { ExerciseProgress } from './ExerciseProgress';
import { ExerciseSearch } from './ExerciseSearch';
import { pickCurrentRoutine } from './exercise-filter';
import { RoutineProgress } from './RoutineProgress';
import { useProgressRoutines } from './use-progress-dashboard';

type Step = 'exercise' | 'home' | 'routine';

export function ClientProgressScreen(props: { onClose: () => void }): React.JSX.Element {
  const { t } = useTranslation();
  const { theme } = useMobileTheme();
  const screen = useScreenStyles();
  const styles = useThemedStyles(createStyles);
  const [view, setView] = useState<Step>('home');
  const [exercise, setExercise] = useState<ProgressExerciseRef | null>(null);
  const [range, setRange] = useState(() => defaultRange());
  const catalog = useProgressRoutines();
  const current = pickCurrentRoutine(catalog.data?.routines ?? []);
  const back = () => {
    if (view === 'home') props.onClose();
    else {
      setView('home');
      setExercise(null);
    }
  };
  return (
    <View style={screen.root}>
      <OverlayBackHeader onClose={back} title={t('client.progress.title')} />
      <ScrollView contentContainerStyle={styles.page}>
        {view === 'home' ? (
          <>
            {catalog.isLoading ? <ActivityIndicator color={theme.accentText} /> : null}
            <Pressable
              accessibilityRole="button"
              disabled={!current}
              onPress={() => setView('routine')}
              style={styles.routineCard}
            >
              <View style={styles.between}>
                <Text style={styles.kicker}>{t('mobile.client.progress.currentRoutine')}</Text>
                {current ? <Text style={styles.link}>{`${t('mobile.client.progress.viewAnalytics')} →`}</Text> : null}
              </View>
              <Text style={styles.routineName}>
                {current ? formatClientProgressTitle(current.name) : t('mobile.client.progress.noRoutine')}
              </Text>
            </Pressable>
            <ExerciseSearch
              historyFrom={catalog.data?.historyFrom}
              onRange={setRange}
              onSelect={(item) => {
                setExercise(item);
                setView('exercise');
              }}
              range={range}
            />
          </>
        ) : null}
        {view === 'routine' && current ? <RoutineProgress assignmentId={current.assignmentId} /> : null}
        {view === 'exercise' && exercise ? (
          <ExerciseProgress exercise={exercise} historyFrom={catalog.data?.historyFrom} onRange={setRange} range={range} />
        ) : null}
      </ScrollView>
    </View>
  );
}

const createStyles = (t: MobileTheme) => ({
  between: { alignItems: 'center' as const, flexDirection: 'row' as const, justifyContent: 'space-between' as const },
  kicker: { color: t.accentText, fontSize: 11, fontWeight: '800' as const, textTransform: 'uppercase' as const },
  link: { color: t.accentText, fontSize: 11, fontWeight: '800' as const },
  page: { alignItems: 'center' as const, gap: 12, padding: 16, paddingBottom: 48 },
  routineCard: {
    backgroundColor: t.bgCard,
    borderColor: t.border,
    borderRadius: t.radiusXl,
    borderWidth: 1,
    gap: 6,
    padding: 16,
    width: '100%' as const,
  },
  routineName: { color: t.textStrong, fontSize: 22, fontWeight: '800' as const },
});
