import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useThemeColors } from '../theme/ThemeProvider';
import { fontSize, radius, space, type ColorPalette } from '../theme/tokens';

export type BadgeTone = 'danger' | 'info' | 'neutral' | 'primary' | 'success' | 'warning';

function resolveBadgeTone(tone: BadgeTone, palette: ColorPalette): { background: string; text: string } {
  const tones: Record<BadgeTone, { background: string; text: string }> = {
    danger: { background: palette.dangerSoft, text: palette.danger },
    info: { background: palette.infoSoft, text: palette.info },
    neutral: { background: palette.background, text: palette.textMuted },
    primary: { background: palette.primarySoft, text: palette.primaryHover },
    success: { background: palette.successSoft, text: palette.success },
    warning: { background: palette.warningSoft, text: palette.warning },
  };
  return tones[tone];
}

export function Badge(props: { label: string; tone?: BadgeTone }): React.JSX.Element {
  const palette = useThemeColors();
  const tone = resolveBadgeTone(props.tone ?? 'neutral', palette);
  return (
    <View style={[styles.base, { backgroundColor: tone.background }]}>
      <Text style={[styles.label, { color: tone.text }]}>{props.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    maxWidth: '100%',
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
  },
  label: {
    fontSize: fontSize.xs,
    fontWeight: '700',
  },
});
