import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useThemeColors } from '../../theme/ThemeProvider';

type Props = {
  subtitle?: string;
  title: string;
};

export function Banner(props: Props): React.JSX.Element {
  const palette = useThemeColors();
  return (
    <View style={[styles.root, { backgroundColor: palette.primarySoft, borderColor: palette.primaryBorder }]}>
      <Text style={[styles.title, { color: palette.text }]}>{props.title}</Text>
      {props.subtitle ? <Text style={[styles.subtitle, { color: palette.textMuted }]}>{props.subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
  },
  title: {
    fontSize: 13,
    fontWeight: '800',
  },
});
