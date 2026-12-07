import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useClientPlanStyles, type ClientPlanTheme } from './light';

export type NutritionConsideration = {
  code: string;
  priority: 'P1' | 'P2' | 'P3' | 'P4';
  tone: 'bad' | 'good' | 'neutral';
  values?: { x?: number };
  variant: number;
};

type Props = {
  items?: NutritionConsideration[];
  t: (key: string, options?: Record<string, unknown>) => string;
};

export function ConsiderationBadges(props: Props): React.JSX.Element | null {
  const styles = useClientPlanStyles(createStyles);
  const items = props.items ?? [];
  if (items.length === 0) {
    return null;
  }
  return (
    <View style={styles.wrap}>
      {items.map((item) => (
        <View key={`${item.code}-${item.variant}`} style={[styles.badge, toneStyle(item.tone, styles)]}>
          <Text style={styles.text}>
            {props.t(`client.nutrition.considerations.${item.code}.${item.variant}`, item.values ?? {})}
          </Text>
        </View>
      ))}
    </View>
  );
}

function toneStyle(tone: NutritionConsideration['tone'], styles: ReturnType<typeof createStyles>) {
  if (tone === 'bad') {
    return styles.bad;
  }
  if (tone === 'good') {
    return styles.good;
  }
  return styles.neutral;
}

function createStyles(planTheme: ClientPlanTheme) {
  const { colors: c } = planTheme;
  return StyleSheet.create({
    bad: {
      backgroundColor: c.redSoft,
      borderColor: c.error,
    },
    badge: {
      borderRadius: 10,
      borderWidth: 1,
      paddingHorizontal: 10,
      paddingVertical: 8,
    },
    good: {
      backgroundColor: c.emeraldSoft,
      borderColor: c.emerald,
    },
    neutral: {
      backgroundColor: c.bgSoft,
      borderColor: c.border,
    },
    text: {
      color: c.textStrong,
      fontSize: 12,
      lineHeight: 16,
    },
    wrap: {
      gap: 6,
      marginTop: 8,
      width: '100%',
    },
  });
}
