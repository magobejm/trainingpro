import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import type { ClientRoutine } from '../../data/hooks/useClientRoutineQuery';
import { formatClientProgressTitle } from './client-display-format';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';

type Props = {
  routine: ClientRoutine;
};

export function PlanHero({ routine }: Props): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const trainingDays = routine.planDays.length;
  return (
    <View style={styles.hero}>
      <Text style={styles.label}>{t('client.planning.mesocycle')}</Text>
      <Text style={styles.name}>{formatClientProgressTitle(routine.name)}</Text>
      <View style={styles.chipRow}>
        <Chip text={t('client.planning.trainingDays', { count: trainingDays })} />
        {routine.expectedCompletionDays ? (
          <Chip text={t('client.planning.cycleLength', { count: routine.expectedCompletionDays })} />
        ) : null}
        {routine.objectives.map((obj) => (
          <Chip key={obj} text={obj} accent />
        ))}
      </View>
    </View>
  );
}

function Chip({ text, accent }: { text: string; accent?: boolean }): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={[styles.chip, accent ? styles.chipAccent : null]}>
      <Text style={[styles.chipText, accent ? styles.chipTextAccent : null]}>{text}</Text>
    </View>
  );
}

const createStyles = (t: MobileTheme) => ({
  chip: {
    backgroundColor: t.bgSoft,
    borderColor: t.border,
    borderRadius: t.radiusSm,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  chipAccent: { backgroundColor: t.accentSoft, borderColor: t.accentText },
  chipRow: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 6, marginTop: 8 },
  chipText: {
    color: t.textStrong,
    fontSize: 10,
    fontWeight: '700' as const,
    letterSpacing: 0.5,
    textTransform: 'uppercase' as const,
  },
  chipTextAccent: { color: t.accentText },
  hero: {
    backgroundColor: t.bgCard,
    borderColor: t.border,
    borderRadius: t.radius2xl,
    borderWidth: 1,
    marginHorizontal: 12,
    marginTop: 12,
    padding: 16,
  },
  label: {
    color: t.textMuted,
    fontSize: 11,
    fontWeight: '700' as const,
    letterSpacing: 1,
    textTransform: 'uppercase' as const,
  },
  name: { color: t.textStrong, fontSize: 22, fontWeight: '800' as const, marginTop: 4 },
});
