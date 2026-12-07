import React from 'react';
import { Text, View } from 'react-native';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';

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
  const styles = useThemedStyles(createStyles);
  const items = props.items ?? [];
  if (items.length === 0) {
    return null;
  }
  return (
    <View style={styles.wrap}>
      {items.map((item) => (
        <View key={`${item.code}-${item.variant}`} style={[styles.badge, styles[item.tone]]}>
          <Text style={styles.text}>
            {props.t(`client.nutrition.considerations.${item.code}.${item.variant}`, item.values ?? {})}
          </Text>
        </View>
      ))}
    </View>
  );
}

const createStyles = (t: MobileTheme) => ({
  bad: {
    backgroundColor: t.redSoft,
    borderColor: t.error,
  },
  badge: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  good: {
    backgroundColor: t.emeraldSoft,
    borderColor: t.emerald,
  },
  neutral: {
    backgroundColor: t.bgSoft,
    borderColor: t.border,
  },
  text: {
    color: t.textStrong,
    fontSize: 12,
    lineHeight: 16,
  },
  wrap: {
    gap: 6,
    marginTop: 8,
    width: '100%' as const,
  },
});
