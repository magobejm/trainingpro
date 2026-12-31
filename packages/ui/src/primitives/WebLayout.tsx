import React from 'react';
import { colors, fontFamily, fontSize } from '../theme/tokens';
import { DateInput, type DateInputProps } from './DateField';
import { Field } from './Field';
import { inputStyle } from './inputStyle';

type BoxProps = React.HTMLAttributes<HTMLDivElement>;
/** Superficie web para grids y arrastre HTML; conserva los eventos nativos. */
export function WebBox({ onClick, onKeyDown, role, tabIndex, ...props }: BoxProps): React.JSX.Element {
  return (
    <div
      {...props}
      role={role ?? (onClick ? 'button' : undefined)}
      tabIndex={tabIndex ?? (onClick ? 0 : undefined)}
      onClick={onClick}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (
          !event.defaultPrevented &&
          event.target === event.currentTarget &&
          onClick &&
          (event.key === 'Enter' || event.key === ' ')
        ) {
          event.preventDefault();
          event.currentTarget.click();
        }
      }}
    />
  );
}
export function WebText(props: React.HTMLAttributes<HTMLSpanElement>): React.JSX.Element {
  return <span {...props} style={[textStyle, props.style].reduce((result, value) => ({ ...result, ...value }), {})} />;
}
type TimeFieldProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'style' | 'type'> & {
  type: 'time';
  label: string;
  onChange: (value: string) => void;
};
type DateTimeFieldProps = (TimeFieldProps | (DateInputProps & { type: 'date' })) & {
  error?: string | null;
  help?: string;
};
export function DateTimeField({ help, error, ...control }: DateTimeFieldProps): React.JSX.Element {
  return (
    <Field label={control.label} help={help} error={error} required={control.required}>
      {control.type === 'date' ? <DateInput {...control} /> : <TimeInput {...control} />}
    </Field>
  );
}
function TimeInput({ label, onChange, ...input }: TimeFieldProps): React.JSX.Element {
  return <input {...input} aria-label={label} style={inputStyle} onChange={(event) => onChange(event.target.value)} />;
}
const textStyle: React.CSSProperties = { fontFamily: fontFamily.sans, color: colors.text, fontSize: fontSize.sm, margin: 0 };
