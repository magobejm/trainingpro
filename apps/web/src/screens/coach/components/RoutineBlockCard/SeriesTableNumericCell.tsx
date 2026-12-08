import React, { useEffect, useRef, useState } from 'react';
import { TextInput } from 'react-native';
import { colors, sanitizeRirInput, sanitizeRpeInput } from '@trainerpro/ui';
import { st } from './SeriesTable.styles';
import {
  formatStoredNumber,
  isAllowedNumericInput,
  numericModeForField,
  parseAndValidateNumericInput,
  type SeriesNumericMode,
} from './seriesTableNumeric.utils';
import type { DraftSet } from '../../RoutinePlanner.types';

const PLACEHOLDER_MUTED = colors.borderStrong;
const KB_NUMERIC = 'numeric' as const;

interface SeriesTableNumericCellProps {
  fieldKey: keyof DraftSet;
  numericMode?: SeriesNumericMode;
  value: number | undefined;
  readOnly: boolean;
  placeholder: string;
  onChange: (value: number | undefined) => void;
}

export function SeriesTableNumericCell({
  fieldKey,
  value,
  readOnly,
  placeholder,
  onChange,
  numericMode,
}: SeriesTableNumericCellProps) {
  const mode = numericMode ?? numericModeForField(fieldKey);
  const [rawText, setRawText] = useState(() => formatDisplayValue(value, mode));
  const focused = useRef(false);
  const latestRef = useRef(rawText);
  const lastEmittedRef = useRef<number | undefined>(value);
  const modeRef = useRef(mode);
  const onChangeRef = useRef(onChange);
  modeRef.current = mode;
  onChangeRef.current = onChange;

  useEffect(() => {
    lastEmittedRef.current = value;
    if (focused.current) return;
    const formatted = formatDisplayValue(value, mode);
    latestRef.current = formatted;
    setRawText(formatted);
  }, [value, mode]);

  const emitIfValid = (text: string, activeMode: SeriesNumericMode) => {
    const parsed = parseAndValidateNumericInput(text, activeMode);
    if ((parsed !== undefined || text.trim() === '') && parsed !== lastEmittedRef.current) {
      lastEmittedRef.current = parsed;
      onChangeRef.current(parsed);
    }
    return parsed;
  };

  useEffect(
    () => () => {
      if (!focused.current) return;
      focused.current = false;
      emitIfValid(latestRef.current, modeRef.current);
    },
    [],
  );

  const commit = () => {
    focused.current = false;
    const parsed = parseAndValidateNumericInput(latestRef.current, mode);
    if (parsed === undefined && latestRef.current.trim() !== '') {
      const reverted = formatDisplayValue(lastEmittedRef.current, mode);
      latestRef.current = reverted;
      setRawText(reverted);
      return;
    }
    if (parsed !== lastEmittedRef.current) {
      lastEmittedRef.current = parsed;
      onChangeRef.current(parsed);
    }
    const formatted = formatDisplayValue(parsed, mode);
    latestRef.current = formatted;
    setRawText(formatted);
  };

  const handleText = (text: string) => {
    const next =
      mode === 'rpeHalf'
        ? sanitizeRpeInput(text)
        : mode === 'rir'
          ? sanitizeRirInput(text)
          : isAllowedNumericInput(text, mode)
            ? text
            : null;
    if (next === null) return;
    latestRef.current = next;
    setRawText(next);
    emitIfValid(next, mode);
  };

  return (
    <TextInput
      editable={!readOnly}
      keyboardType={KB_NUMERIC}
      onBlur={commit}
      onChangeText={handleText}
      onFocus={() => {
        focused.current = true;
      }}
      onSubmitEditing={commit}
      placeholder={placeholder}
      placeholderTextColor={PLACEHOLDER_MUTED}
      style={[st.cellInput, readOnly && st.cellInputReadOnly]}
      value={rawText}
    />
  );
}

function formatDisplayValue(value: number | undefined, mode: SeriesNumericMode): string {
  if (value === undefined || value === null) return '';
  return formatStoredNumber(value, mode);
}
