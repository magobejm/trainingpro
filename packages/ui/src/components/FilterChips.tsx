import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useThemeColors } from '../theme/ThemeProvider';

export type FilterChipItem = {
  id: string;
  label: string;
};

type Props = {
  activeId: string;
  items: FilterChipItem[];
  onSelect: (id: string) => void;
};

export function FilterChips(props: Props): React.JSX.Element {
  const palette = useThemeColors();
  return (
    <View style={styles.row}>
      {props.items.map((item) => {
        const active = props.activeId === item.id;
        return (
          <Pressable
            key={item.id}
            onPress={() => props.onSelect(item.id)}
            style={[
              styles.chip,
              {
                backgroundColor: active ? palette.primary : palette.surface,
                borderColor: active ? palette.primary : palette.border,
              },
            ]}
          >
            <Text style={[styles.label, { color: active ? palette.onPrimary : palette.text }]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
