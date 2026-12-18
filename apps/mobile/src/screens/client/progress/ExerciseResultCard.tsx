import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { formatMetric, type ProgressExerciseType } from '@trainerpro/shared';
import { useUnitPreferences } from '../../../store/client-preferences.store';
import { useThemedStyles, type MobileTheme } from '../../../theme/theme';
import { getFullMediaUrl } from '../../../utils/library-media.helpers';
import { formatExerciseLoad } from './progress-units';
import type { ProgressExerciseCard } from './use-progress-dashboard';

const WEIGHTED: ProgressExerciseType[] = ['strength', 'plio', 'isometric', 'sport'];

export function ExerciseResultCard(props: { exercise: ProgressExerciseCard; onPress: () => void }): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const { weightUnit } = useUnitPreferences();
  const notApplicable = t('progressDashboard.notApplicable');
  const weighted = WEIGHTED.includes(props.exercise.exerciseType);
  const boxes = [
    {
      id: 'weight',
      label: t('mobile.client.progress.maxWeight'),
      value: formatExerciseLoad(weighted, props.exercise.maxWeightKg, notApplicable, weightUnit),
      box: styles.weightBox,
      labelStyle: styles.weightLabel,
      valueStyle: styles.weightValue,
    },
    {
      id: 'pr',
      label: t('mobile.client.progress.estimatedPr'),
      value: formatExerciseLoad(
        props.exercise.exerciseType === 'strength' || props.exercise.recordE1rm !== null,
        props.exercise.recordE1rm,
        notApplicable,
        weightUnit,
      ),
      box: styles.prBox,
      labelStyle: styles.prLabel,
      valueStyle: styles.prValue,
    },
    {
      id: 'times',
      label: t('mobile.client.progress.times'),
      value: formatMetric(props.exercise.sessionCount),
      box: styles.timesBox,
      labelStyle: styles.timesLabel,
      valueStyle: styles.timesValue,
    },
  ];
  return (
    <Pressable
      accessibilityLabel={props.exercise.name}
      accessibilityRole="button"
      onPress={props.onPress}
      style={styles.card}
    >
      <View style={styles.boxes}>
        {boxes.map((box) => (
          <View key={box.id} style={box.box}>
            <Text style={box.labelStyle}>{box.label}</Text>
            <Text style={box.valueStyle}>{box.value}</Text>
          </View>
        ))}
      </View>
      <View style={styles.identity}>
        <Image
          accessibilityLabel={props.exercise.name}
          source={{ uri: getFullMediaUrl(props.exercise.exerciseType, props.exercise.mediaUrl) }}
          style={styles.photo}
        />
        <View style={styles.copy}>
          <View style={styles.badges}>
            {props.exercise.muscleGroup ? (
              <Text style={styles.muscle}>{props.exercise.muscleGroup.toUpperCase()}</Text>
            ) : null}
            <Text style={styles.type}>{t(`mobile.client.progress.group.${props.exercise.exerciseType}`).toUpperCase()}</Text>
          </View>
          <Text style={styles.name}>{props.exercise.name}</Text>
          <Text style={styles.link}>{t('mobile.client.progress.openTrend')}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const label = { fontSize: 9, fontWeight: '800' as const, textAlign: 'center' as const, textTransform: 'uppercase' as const };
const value = { fontSize: 16, fontWeight: '800' as const, textAlign: 'center' as const };

const createStyles = (t: MobileTheme) => {
  const box = {
    borderRadius: t.radiusMd,
    flex: 1,
    gap: 4,
    minWidth: 0,
    paddingHorizontal: 8,
    paddingVertical: 10,
  };
  return {
    badges: { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 6 },
    card: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      gap: 12,
      padding: 12,
      width: '100%' as const,
    },
    boxes: { flexDirection: 'row' as const, gap: 8 },
    copy: { flex: 1, gap: 4, minWidth: 0 },
    identity: { alignItems: 'center' as const, flexDirection: 'row' as const, gap: 12 },
    link: { color: t.accentText, fontSize: 12, fontWeight: '700' as const },
    muscle: {
      ...label,
      backgroundColor: t.accentSoft,
      borderRadius: 6,
      color: t.accentText,
      overflow: 'hidden' as const,
      paddingHorizontal: 6,
      paddingVertical: 2,
    },
    name: { color: t.textStrong, fontSize: 15, fontWeight: '800' as const },
    photo: { backgroundColor: t.bgNavy, borderRadius: t.radiusLg, height: 56, width: 56 },
    prBox: { ...box, backgroundColor: t.accentSoft },
    prLabel: { ...label, color: t.accentText },
    prValue: { ...value, color: t.accentDark },
    timesBox: { ...box, backgroundColor: t.emeraldSoft },
    timesLabel: { ...label, color: t.success },
    timesValue: { ...value, color: t.success },
    type: {
      ...label,
      backgroundColor: t.bgSoft,
      borderRadius: 6,
      color: t.textMuted,
      overflow: 'hidden' as const,
      paddingHorizontal: 6,
      paddingVertical: 2,
    },
    weightBox: { ...box, backgroundColor: t.bgSoft },
    weightLabel: { ...label, color: t.textMuted },
    weightValue: { ...value, color: t.textStrong },
  };
};
