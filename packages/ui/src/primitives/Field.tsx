import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useThemeColors } from '../theme/ThemeProvider';
import { fontSize, space } from '../theme/tokens';

export type FieldProps = {
  children: React.ReactNode;
  /** Mensaje de error: se muestra en rojo junto al campo. */
  error?: null | string;
  /** Texto de ayuda: solo se ve si no hay error. */
  help?: string;
  label?: string;
  required?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Field(props: FieldProps): React.JSX.Element {
  const palette = useThemeColors();
  return (
    <View style={[styles.root, props.style]}>
      {props.label ? (
        <Text style={[styles.label, { color: palette.text }]}>
          {props.label}
          {props.required ? <Text style={{ color: palette.danger }}>{' *'}</Text> : null}
        </Text>
      ) : null}
      {props.children}
      {props.error ? (
        <Text accessibilityRole="alert" style={[styles.error, { color: palette.danger }]}>
          {props.error}
        </Text>
      ) : props.help ? (
        <Text style={[styles.help, { color: palette.textMuted }]}>{props.help}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  error: {
    fontSize: fontSize.xs,
    fontWeight: '500',
  },
  help: {
    fontSize: fontSize.xs,
  },
  label: {
    fontSize: fontSize.sm,
    fontWeight: '600',
  },
  root: {
    gap: space.xs,
  },
});
