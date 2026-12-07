import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { ClientRoutineNeat } from '../../data/hooks/useClientRoutineQuery';
import { useClientNeatLogs } from '../../data/hooks/useClientNeatLogs';
import { localDateKey } from '../../screens/client/daily-checkin.utils';
import { shouldShowClientNeatSection } from '../../screens/client/client-neat.utils';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { stepsTarget } from '../../health/health-metrics';
import { useStepGoals } from '../../health/use-step-goals';

export function HomeNeatCard(props: { neats: ClientRoutineNeat[] | undefined }): React.JSX.Element | null {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const logs = useClientNeatLogs(localDateKey());
  const steps = useStepGoals(props.neats, logs.logs, logs.toggle);
  if (!shouldShowClientNeatSection(props.neats)) return null;
  return (
    <View style={styles.wrap}>
      <Text style={styles.heading}>{t('mobile.client.neat.today')}</Text>
      {props.neats?.map((neat) => {
        const done = logs.logs.some((log) => log.neatId === neat.id && log.done);
        return (
          <Pressable
            accessibilityRole={'checkbox'}
            accessibilityState={{ checked: done }}
            key={neat.id}
            onPress={() => logs.toggle(neat.id, !done)}
            style={styles.row}
          >
            <Text style={styles.check}>{done ? '✓' : '○'}</Text>
            <Text style={styles.label}>
              {stepsTarget(neat.title) != null && steps != null
                ? t('mobile.client.neat.stepsCount', { count: steps, title: neat.title })
                : neat.title}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    check: { color: t.accentText, fontWeight: '800' },
    heading: { color: t.textStrong, fontWeight: '800' },
    label: { color: t.textStrong, flex: 1 },
    row: {
      alignItems: 'center',
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusMd,
      borderWidth: 1,
      flexDirection: 'row',
      gap: 8,
      minHeight: 44,
      padding: 12,
    },
    wrap: { gap: 8, paddingHorizontal: 16, paddingTop: 12 },
  });
}
