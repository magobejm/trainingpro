import React, { useState } from 'react';
import { StyleSheet, Text, View, type ViewProps } from 'react-native';
import { useThemeColors } from '../theme/ThemeProvider';
import { fontSize, radius, shadow, space } from '../theme/tokens';

const POINTER_NONE = 'none' as const;
const bubbleWidth = { width: 'max-content' } as unknown as ViewProps['style'];

/** Texto que aparece al pasar el ratón o al enfocar, y que el lector de pantalla lee siempre. */
export function Tooltip(props: {
  align?: 'center' | 'left' | 'right';
  children: React.ReactNode;
  fill?: boolean;
  label: string;
}): React.JSX.Element {
  const palette = useThemeColors();
  const [open, setOpen] = useState(false);
  const hover = {
    onBlur: () => setOpen(false),
    onFocus: () => setOpen(true),
    onMouseEnter: () => setOpen(true),
    onMouseLeave: () => setOpen(false),
  } as ViewProps;
  return (
    <View accessibilityLabel={props.label} style={props.fill ? [styles.host, styles.fill] : styles.host} {...hover}>
      {props.children}
      {open ? (
        <View
          pointerEvents={POINTER_NONE}
          style={[
            styles.bubble,
            { backgroundColor: palette.surfaceInverse },
            props.align === 'center' ? styles.alignCenter : null,
            props.align === 'right' ? styles.alignRight : null,
            bubbleWidth,
          ]}
        >
          <Text style={[styles.text, { color: palette.textInverse }]}>{props.label}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    borderRadius: radius.md,
    bottom: '100%',
    left: 0,
    marginBottom: space.xs,
    maxWidth: 240,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
    position: 'absolute',
    zIndex: 20,
    ...shadow.md,
  },
  alignRight: { left: 'auto', right: 0 },
  alignCenter: { left: '50%', transform: [{ translateX: '-50%' }] },
  fill: { maxWidth: '100%', minWidth: 0, width: '100%' },
  host: {
    position: 'relative',
  },
  text: {
    fontSize: fontSize.xs,
  },
});
