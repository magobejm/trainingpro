import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, fontSize, space } from '@trainerpro/ui';
import {
  setVariablesForType,
  type RoutineEditorItemKind,
  type RoutineEditorLogged,
  type SetVariableKey,
} from '@trainerpro/shared';
import { VariableHint } from '../components/VariableHint';
import { columnWidth, PerformedCell, ValueCell } from './ClientSeriesValue';

type Translate = (key: string) => string;

/** A prescribed set of any kind of item. Variables the kind lacks are simply absent. */
export type GridSet = {
  advancedTechnique: null | string;
  fcMaxPctMax?: null | number;
  fcReservePctMax?: null | number;
  heartRateMax?: null | number;
  id: string;
  logged?: RoutineEditorLogged | null;
  note: null | string;
  setIndex: number;
} & Partial<Record<SetVariableKey, null | number | string>>;

export type SetPatch = Record<string, null | number | string>;

const INDEX = 44;
const ACTIONS = 72;
const LOCK_ON = '🔒';
const LOCK_OFF = '🔓';
const NOTE_ICON = '📝';
const TRASH_ICON = '🗑';

export type ClientSeriesTableProps = {
  advancedOn: boolean;
  editable: boolean;
  kind: RoutineEditorItemKind;
  lockedFields: string[];
  onAdd: () => void;
  onOpenAdvanced: (set: GridSet) => void;
  onOpenNote: (set: GridSet) => void;
  onPatch: (setId: string, patch: SetPatch) => void;
  onRemove: (setId: string) => void;
  onToggleLock: (variable: SetVariableKey) => void;
  sets: GridSet[];
  t: Translate;
};

function RowActions(props: {
  editable: boolean;
  onNote: () => void;
  onRemove: () => void;
  set: GridSet;
  single: boolean;
  t: Translate;
}) {
  const hasNote = Boolean(props.set.note);
  return (
    <View style={styles.actions}>
      {props.editable || hasNote ? (
        <TouchableOpacity accessibilityLabel={NOTE_ICON} onPress={props.onNote}>
          <Text style={[styles.icon, hasNote ? styles.iconActive : styles.iconIdle]}>{NOTE_ICON}</Text>
        </TouchableOpacity>
      ) : null}
      {props.editable && !props.single ? (
        <TouchableOpacity accessibilityLabel={props.t('coach.clientRoutine.removeThisSet')} onPress={props.onRemove}>
          <Text style={styles.remove}>{TRASH_ICON}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

function IndexCell(props: { advancedOn: boolean; onPress: () => void; set: GridSet }): React.JSX.Element {
  const technique = Boolean(props.set.advancedTechnique);
  const body = <Text style={[styles.indexNumber, technique && styles.indexAdvanced]}>{props.set.setIndex + 1}</Text>;
  const pressable = props.advancedOn || technique;
  return (
    <View style={styles.indexCell}>
      {pressable ? <TouchableOpacity onPress={props.onPress}>{body}</TouchableOpacity> : body}
    </View>
  );
}

function tableWidth(keys: SetVariableKey[]): number {
  return INDEX + ACTIONS + keys.reduce((sum, key) => sum + columnWidth(key) * 2, 0) + (keys.length * 2 + 1) * space.sm;
}

/** Keeps the table inside the space it actually has, including after the window is resized. */
function useSeriesScroll() {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ limit: 0, overflow: false });
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const update = () => {
      const limit = node.parentElement?.clientWidth ?? 0;
      if (limit > 0) node.style.maxWidth = `${limit}px`;
      const overflow = node.scrollWidth > node.clientWidth + 1;
      setBox((current) => (current.limit === limit && current.overflow === overflow ? current : { limit, overflow }));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    if (node.parentElement) observer.observe(node.parentElement);
    const dialog = node.closest('[role="dialog"]');
    if (dialog) observer.observe(dialog);
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);
  return { ...box, ref };
}

export function ClientSeriesTable(props: ClientSeriesTableProps): React.JSX.Element {
  const variables = setVariablesForType(props.kind === 'exercise' ? 'strength' : props.kind);
  const label = (key: SetVariableKey) => props.t(`coach.clientRoutine.var.${key}`);
  const dash = props.t('coach.routine.seriesTable.placeholderDash');
  const scroll = useSeriesScroll();
  return (
    <View style={styles.frame}>
      <div
        data-hscroll={scroll.overflow ? 'on' : 'off'}
        ref={scroll.ref}
        style={{
          maxWidth: scroll.limit > 0 ? scroll.limit : '100%',
          minWidth: 0,
          overflowX: scroll.overflow ? 'scroll' : 'hidden',
          overflowY: 'hidden',
          width: '100%',
        }}
      >
        <View style={[styles.grid, { width: tableWidth(variables) }]}>
          <View style={styles.row}>
            <VariableHint id={'set'} style={styles.index}>
              <Text style={styles.index}>{props.t('coach.clientRoutine.set')}</Text>
            </VariableHint>
            {variables.map((key) => (
              <React.Fragment key={key}>
                <View style={[styles.headCell, { width: columnWidth(key) }]}>
                  <VariableHint id={key} style={styles.headHint}>
                    <Text style={styles.head}>{label(key)}</Text>
                  </VariableHint>
                  <Text style={styles.head}>{props.t('coach.clientRoutine.planned')}</Text>
                  {props.editable ? (
                    <TouchableOpacity
                      accessibilityLabel={props.t('coach.clientRoutine.lockColumn')}
                      onPress={() => props.onToggleLock(key)}
                    >
                      <Text style={styles.lock}>{props.lockedFields.includes(key) ? LOCK_ON : LOCK_OFF}</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
                <View style={[styles.headCell, { width: columnWidth(key) }]}>
                  <Text style={styles.head}>{label(key)}</Text>
                  <Text style={styles.head}>{props.t('coach.clientRoutine.performed')}</Text>
                </View>
              </React.Fragment>
            ))}
            <View style={styles.actions} />
          </View>
          {props.sets.map((set) => (
            <View key={set.id} style={styles.row}>
              <IndexCell advancedOn={props.advancedOn} onPress={() => props.onOpenAdvanced(set)} set={set} />
              {variables.map((key) => (
                <React.Fragment key={key}>
                  <ValueCell
                    editable={props.editable}
                    label={label(key)}
                    locked={props.lockedFields.includes(key)}
                    logged={set.logged}
                    onPatch={(patch) => props.onPatch(set.id, patch)}
                    placeholder={dash}
                    set={set}
                    setNumber={set.setIndex + 1}
                    t={props.t}
                    variable={key}
                  />
                  <PerformedCell
                    label={label(key)}
                    logged={set.logged}
                    setNumber={set.setIndex + 1}
                    t={props.t}
                    variable={key}
                  />
                </React.Fragment>
              ))}
              <RowActions
                editable={props.editable}
                onNote={() => props.onOpenNote(set)}
                onRemove={() => props.onRemove(set.id)}
                set={set}
                single={props.sets.length <= 1}
                t={props.t}
              />
            </View>
          ))}
        </View>
      </div>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: space.sm,
    justifyContent: 'flex-end',
    minHeight: 28,
    width: ACTIONS,
  },
  grid: { gap: space.xs },
  head: { color: colors.textMuted, fontSize: fontSize.xs, fontWeight: '600', textAlign: 'center' },
  headHint: { alignItems: 'center', maxWidth: '100%', width: '100%' },
  headCell: { alignItems: 'center', gap: 2 },
  icon: { fontSize: fontSize.sm },
  iconActive: { opacity: 1 },
  iconIdle: { opacity: 0.45 },
  index: { color: colors.textMuted, fontSize: fontSize.xs, paddingTop: space.xs, textAlign: 'center', width: 44 },
  indexCell: { alignItems: 'center', alignSelf: 'stretch', justifyContent: 'center', width: 44 },
  indexNumber: { color: colors.textMuted, fontSize: fontSize.xs, textAlign: 'center' },
  indexAdvanced: { color: colors.danger, fontWeight: '700' },
  lock: { fontSize: fontSize.xs },
  remove: { color: colors.danger, fontSize: fontSize.sm },
  row: { alignItems: 'flex-start', flexDirection: 'row', gap: space.sm },
  frame: { maxWidth: '100%', minWidth: 0, width: '100%' },
});
