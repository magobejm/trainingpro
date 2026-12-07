import { colors, type ColorPalette } from '../theme/tokens';

export type ButtonVariant = 'danger' | 'ghost' | 'primary' | 'secondary';

export type ButtonTone = { background: string; border: string; text: string };

export type InteractionState = { disabled?: boolean; hovered?: boolean; pressed?: boolean };

function tonesForPalette(palette: ColorPalette): Record<ButtonVariant, { base: ButtonTone; hover: ButtonTone }> {
  return {
    danger: {
      base: { background: palette.danger, border: palette.danger, text: palette.onPrimary },
      hover: { background: palette.dangerHover, border: palette.dangerHover, text: palette.onPrimary },
    },
    ghost: {
      base: { background: 'transparent', border: 'transparent', text: palette.primary },
      hover: { background: palette.primarySoft, border: palette.primarySoft, text: palette.primaryHover },
    },
    primary: {
      base: { background: palette.primary, border: palette.primary, text: palette.onPrimary },
      hover: { background: palette.primaryHover, border: palette.primaryHover, text: palette.onPrimary },
    },
    secondary: {
      base: { background: palette.surface, border: palette.borderStrong, text: palette.text },
      hover: { background: palette.surfaceMuted, border: palette.borderStrong, text: palette.text },
    },
  };
}

export function resolveButtonTone(
  variant: ButtonVariant,
  state: InteractionState = {},
  palette: ColorPalette = colors,
): ButtonTone {
  const tones = tonesForPalette(palette)[variant];
  if (state.disabled) return tones.base;
  return state.hovered || state.pressed ? tones.hover : tones.base;
}

/** Un botón cargando o deshabilitado no responde a pulsaciones (evita dobles envíos). */
export function isButtonInactive(props: { disabled?: boolean; loading?: boolean }): boolean {
  return Boolean(props.disabled || props.loading);
}

export type IconButtonTone = 'danger' | 'neutral';

export function resolveIconButtonColors(
  tone: IconButtonTone,
  state: InteractionState = {},
  palette: ColorPalette = colors,
): { background: string; icon: string } {
  const active = !state.disabled && (state.hovered || state.pressed);
  if (tone === 'danger') {
    return {
      background: active ? palette.danger : palette.dangerSoft,
      icon: active ? palette.onPrimary : palette.danger,
    };
  }
  return { background: active ? palette.border : palette.surfaceMuted, icon: palette.textMuted };
}
