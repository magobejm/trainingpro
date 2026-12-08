import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, fontSize, radius, space } from '@trainerpro/ui';
import type { RoutineEditorItemKind, RoutineEditorItemMeta } from '@trainerpro/shared';

type Translate = (key: string) => string;
const RANGE = /^\d+(\s*-\s*\d+)?$/;
const RANGE_DRAFT = /^\d+(\s*-\s*\d*)?$/;

/** Exercise-level values. Same row, type and alignment as the series counter. */
export function ItemPrescription(props: {
  editable: boolean;
  item: { kind: RoutineEditorItemKind; repsRange: string | null };
  onChange: (meta: RoutineEditorItemMeta) => void;
  t: Translate;
}): React.JSX.Element | null {
  if (fieldFor(props.item.kind) !== 'repsRange') return null;
  return (
    <View style={styles.row}>
      <RangeField
        editable={props.editable}
        label={props.t('coach.routine.block.repsRange')}
        onCommit={(repsRange) => props.onChange({ repsRange })}
        value={props.item.repsRange}
      />
    </View>
  );
}

function fieldFor(kind: RoutineEditorItemKind): 'repsRange' | null {
  if (kind === 'exercise' || kind === 'plio' || kind === 'mobility') return 'repsRange';
  return null;
}

function RangeField(props: {
  editable: boolean;
  label: string;
  onCommit: (value: string | null) => void;
  value: string | null;
}) {
  const [draft, setDraft] = useState(props.value ?? '');
  const focused = useRef(false);
  const latestRef = useRef(draft);
  const lastEmittedRef = useRef<string | null>(props.value ?? null);
  const onCommitRef = useRef(props.onCommit);
  onCommitRef.current = props.onCommit;

  useEffect(() => {
    lastEmittedRef.current = props.value ?? null;
    if (focused.current) return;
    const synced = props.value ?? '';
    latestRef.current = synced;
    setDraft(synced);
  }, [props.value]);

  const emitValid = (raw: string) => {
    const next = raw.trim();
    const resolved = next === '' ? null : RANGE.test(next) ? next : undefined;
    if (resolved !== undefined && resolved !== lastEmittedRef.current) {
      lastEmittedRef.current = resolved;
      onCommitRef.current(resolved);
    }
  };

  useEffect(
    () => () => {
      if (!focused.current) return;
      focused.current = false;
      emitValid(latestRef.current);
    },
    [],
  );

  const commit = () => {
    focused.current = false;
    const next = latestRef.current.trim();
    if (next && !RANGE.test(next)) {
      const reverted = lastEmittedRef.current ?? '';
      latestRef.current = reverted;
      setDraft(reverted);
      return;
    }
    const resolved = next || null;
    if (resolved !== lastEmittedRef.current) {
      lastEmittedRef.current = resolved;
      onCommitRef.current(resolved);
    }
    latestRef.current = next;
    setDraft(next);
  };

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{props.label}</Text>
      <TextInput
        accessibilityLabel={props.label}
        editable={props.editable}
        onBlur={commit}
        onChangeText={(value) => {
          if (!RANGE_DRAFT.test(value.trim()) && value.trim() !== '') return;
          latestRef.current = value;
          setDraft(value);
          emitValid(value);
        }}
        onFocus={() => {
          focused.current = true;
        }}
        onSubmitEditing={commit}
        style={styles.value}
        value={draft}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { alignItems: 'center', flexDirection: 'row', gap: space.xs },
  label: { color: colors.textMuted, fontSize: fontSize.xs },
  row: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  value: {
    borderColor: colors.border,
    borderRadius: radius.sm,
    borderWidth: 1,
    color: colors.text,
    fontSize: fontSize.sm,
    fontWeight: '700',
    height: 28,
    paddingHorizontal: space.sm,
    width: 72,
    paddingVertical: 0,
    textAlign: 'center',
  },
});
