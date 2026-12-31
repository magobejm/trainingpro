import React, { useRef, useState } from 'react';
import { colors, radius, space } from '../theme/tokens';
import { formatDateText, isCompleteDateText, parseDateText } from './dateText';
import { inputStyle } from './inputStyle';

export type DateInputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'style' | 'type'> & {
  label: string;
  onChange: (value: string) => void;
  /** Nombre accesible del botón que abre el calendario (traducido). */
  pickerLabel: string;
};

type Draft = { base: string; text: string };

/**
 * Fecha siempre en dd/mm/aaaa, sea cual sea el idioma del navegador. El valor y onChange siguen siendo
 * 'YYYY-MM-DD'; el calendario nativo se abre desde el botón.
 */
export function DateInput(props: DateInputProps): React.JSX.Element {
  const { label, onChange, pickerLabel, value, min, max, disabled, onBlur, ...rest } = props;
  const current = String(value ?? '');
  const [draft, setDraft] = useState<Draft | null>(null);
  const text = draft && draft.base === current ? draft.text : formatDateText(current);
  const bounds = [min === undefined ? undefined : String(min), max === undefined ? undefined : String(max)] as const;
  const invalid = isCompleteDateText(text) && parseDateText(text, ...bounds) === null;

  const handleText = (next: string) => {
    const parsed = next.trim() ? parseDateText(next, ...bounds) : '';
    setDraft({ base: parsed ?? current, text: next });
    if (parsed !== null && parsed !== current) onChange(parsed);
  };

  return (
    <div style={rowStyle}>
      <input
        {...rest}
        aria-invalid={invalid || undefined}
        aria-label={label}
        disabled={disabled}
        inputMode="numeric"
        maxLength={10}
        onBlur={(event) => {
          setDraft(null);
          onBlur?.(event);
        }}
        onChange={(event) => handleText(event.target.value)}
        size={10}
        style={invalid ? invalidStyle : textStyle}
        type="text"
        value={text}
      />
      <CalendarPicker
        disabled={disabled}
        label={`${pickerLabel}: ${label}`}
        max={bounds[1]}
        min={bounds[0]}
        onPick={(next) => {
          setDraft(null);
          onChange(next);
        }}
        value={current}
      />
    </div>
  );
}

function CalendarPicker(props: {
  disabled?: boolean;
  label: string;
  max?: string;
  min?: string;
  onPick: (value: string) => void;
  value: string;
}): React.JSX.Element {
  const ref = useRef<HTMLInputElement>(null);
  const open = () => {
    const node = ref.current;
    if (!node) return;
    if (typeof node.showPicker === 'function') node.showPicker();
    else node.click();
  };
  return (
    <span style={pickerStyle}>
      <button aria-label={props.label} disabled={props.disabled} onClick={open} style={buttonStyle} type="button">
        <CalendarGlyph />
      </button>
      <input
        aria-hidden
        disabled={props.disabled}
        max={props.max}
        min={props.min}
        onChange={(event) => props.onPick(event.target.value)}
        ref={ref}
        style={nativeStyle}
        tabIndex={-1}
        type="date"
        value={props.value}
      />
    </span>
  );
}

function CalendarGlyph(): React.JSX.Element {
  return (
    <svg aria-hidden="true" fill="none" height="18" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" width="18">
      <rect height="18" rx="2" width="18" x="3" y="4" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}

const rowStyle: React.CSSProperties = { display: 'flex', alignItems: 'stretch', gap: space.xs, minWidth: 0 };
const textStyle: React.CSSProperties = { ...inputStyle, flex: 1, minWidth: 0 };
const invalidStyle: React.CSSProperties = { ...textStyle, border: '1px solid ' + colors.danger };
const pickerStyle: React.CSSProperties = { position: 'relative', display: 'flex', flexShrink: 0 };
const buttonStyle: React.CSSProperties = {
  width: 40,
  minHeight: 40,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 0,
  cursor: 'pointer',
  border: '1px solid ' + colors.borderStrong,
  borderRadius: radius.md,
  color: colors.textMuted,
  backgroundColor: colors.surface,
};
/** Invisible pero presente: showPicker() ancla el calendario a este campo. */
const nativeStyle: React.CSSProperties = {
  position: 'absolute',
  left: 0,
  bottom: 0,
  width: 1,
  height: 1,
  padding: 0,
  border: 0,
  opacity: 0,
  pointerEvents: 'none',
};
