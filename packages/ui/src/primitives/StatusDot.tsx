import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useThemeColors } from '../theme/ThemeProvider';
import { type ColorPalette } from '../theme/tokens';
import { type BadgeTone } from './Badge';
import { Tooltip } from './Tooltip';

function resolveDotColor(tone: BadgeTone, palette: ColorPalette): string {
  const dotColors: Record<BadgeTone, string> = {
    danger: palette.danger,
    info: palette.info,
    neutral: palette.textMuted,
    primary: palette.primary,
    success: palette.success,
    warning: palette.warning,
  };
  return dotColors[tone];
}

/** Punto de color con el motivo en un aviso al pasar el ratón. */
export function StatusDot(props: {
  align?: 'center' | 'left' | 'right';
  reason: string;
  tone: BadgeTone;
}): React.JSX.Element {
  const palette = useThemeColors();
  return (
    <Tooltip align={props.align ?? 'center'} label={props.reason}>
      <View style={[styles.dot, { backgroundColor: resolveDotColor(props.tone, palette) }]} />
    </Tooltip>
  );
}

const styles = StyleSheet.create({
  dot: {
    borderRadius: 5,
    height: 10,
    width: 10,
  },
});
