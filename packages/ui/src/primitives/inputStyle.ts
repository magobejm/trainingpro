import type React from 'react';
import { colors, fontFamily, fontSize, radius, space } from '../theme/tokens';

/** Estilo común de los campos nativos web (fecha y hora). */
export const inputStyle: React.CSSProperties = {
  width: '100%',
  minHeight: 40,
  border: '1px solid ' + colors.borderStrong,
  borderRadius: radius.md,
  padding: space.sm + 'px ' + space.md + 'px',
  fontSize: fontSize.sm,
  fontFamily: fontFamily.sans,
  boxSizing: 'border-box',
  color: colors.text,
  backgroundColor: colors.surface,
};
