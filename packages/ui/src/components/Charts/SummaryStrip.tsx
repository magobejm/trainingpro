import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CountUpText } from '../../primitives/CountUpText';
import { useThemeColors } from '../../theme/ThemeProvider';

export type SummaryStripItem = {
  id: string;
  label: string;
  value: string;
};

type Props = {
  items: SummaryStripItem[];
};

export function SummaryStrip(props: Props): React.JSX.Element {
  const palette = useThemeColors();
  return (
    <View style={styles.row}>
      {props.items.map((item) => (
        <View key={item.id} style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.label, { color: palette.textMuted }]}>{item.label}</Text>
          <CountUpText style={[styles.value, { color: palette.text }]} value={item.value} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    minHeight: 72,
    padding: 10,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  value: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 6,
  },
});
