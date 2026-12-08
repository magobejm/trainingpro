import React, { useEffect, useRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { clockDraftFrom, commitClockDraft, visibleClockUnits } from '@trainerpro/shared';
import { colors, fontSize, radius, space } from '@trainerpro/ui';

type Props = {
  onChange: (value: number | undefined) => void;
  placeholder: string;
  readOnly: boolean;
  value: number | undefined;
};

const KB_NUMERIC = 'numeric' as const;

export function SeriesTableClockCell(props: Props): React.JSX.Element {
  const visible = visibleClockUnits(props.value);
  const [draft, setDraft] = useState(() => clockDraftFrom(props.value));
  const focused = useRef(false);
  const latestDraftRef = useRef(draft);
  const lastEmittedRef = useRef<number | undefined>(props.value);
  const valueRef = useRef(props.value);
  const onChangeRef = useRef(props.onChange);
  valueRef.current = props.value;
  onChangeRef.current = props.onChange;

  useEffect(() => {
    lastEmittedRef.current = props.value;
    if (focused.current) return;
    const synced = clockDraftFrom(props.value);
    latestDraftRef.current = synced;
    setDraft(synced);
  }, [props.value]);

  const emitDraft = (nextDraft: typeof draft, revertInvalid: boolean) => {
    const result = commitClockDraft(lastEmittedRef.current, nextDraft);
    if (result.kind === 'empty') {
      if (lastEmittedRef.current !== undefined) {
        lastEmittedRef.current = undefined;
        onChangeRef.current(undefined);
      }
      return;
    }
    if (result.kind === 'invalid') {
      if (revertInvalid) {
        const reverted = clockDraftFrom(lastEmittedRef.current);
        latestDraftRef.current = reverted;
        setDraft(reverted);
      }
      return;
    }
    if (result.seconds !== lastEmittedRef.current) {
      lastEmittedRef.current = result.seconds;
      onChangeRef.current(result.seconds);
    }
  };

  useEffect(
    () => () => {
      if (!focused.current) return;
      focused.current = false;
      emitDraft(latestDraftRef.current, false);
    },
    [],
  );

  const commit = () => {
    focused.current = false;
    emitDraft(latestDraftRef.current, true);
    const synced = clockDraftFrom(lastEmittedRef.current);
    latestDraftRef.current = synced;
    setDraft(synced);
  };

  return (
    <View style={styles.row}>
      {visible.map((unit) => (
        <View key={unit} style={styles.part}>
          <TextInput
            editable={!props.readOnly}
            keyboardType={KB_NUMERIC}
            onBlur={commit}
            onChangeText={(text) => {
              if (!/^\d*$/.test(text)) return;
              const nextDraft = { ...latestDraftRef.current, [unit]: text };
              latestDraftRef.current = nextDraft;
              setDraft(nextDraft);
              emitDraft(nextDraft, false);
            }}
            onFocus={() => {
              focused.current = true;
            }}
            onSubmitEditing={commit}
            placeholder={props.placeholder}
            placeholderTextColor={colors.borderStrong}
            style={[styles.input, props.readOnly && styles.readOnly]}
            value={draft[unit] ?? ''}
          />
          <Text style={styles.unit}>{unit}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = {
  row: { flexDirection: 'row' as const, gap: space.xs },
  part: { alignItems: 'center' as const, flex: 1, gap: 2 },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.sm,
    borderWidth: 1,
    color: colors.text,
    fontSize: fontSize.xs,
    paddingHorizontal: space.xs,
    paddingVertical: space.sm,
    textAlign: 'center' as const,
    width: '100%' as const,
  },
  readOnly: { backgroundColor: colors.surfaceMuted, color: colors.textMuted },
  unit: { color: colors.textMuted, fontSize: fontSize.xs },
};
