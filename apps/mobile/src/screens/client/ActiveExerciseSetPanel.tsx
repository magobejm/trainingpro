import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { clockDraftFrom, commitClockDraft, visibleClockUnits } from '@trainerpro/shared';
import Svg, { Path } from 'react-native-svg';
import type { TFunction } from 'i18next';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';
import { formatRestLabel } from './session-completion.utils';
import { isRomScaleValue } from './rom-scale.utils';
import { commitHeartRateBandInput, keyboardForField, sanitizeSessionNumber } from './session-number-input';
import type { SetColumn, SetFieldKey } from './active-exercise.helpers';
import { SetVariableHint } from './SetVariableHint';
import { saveButtonKey, saveButtonPhase } from './active-exercise.save';
import type { UnitPreferences } from '../../utils/units';

const HIT = 48;

export function CurrentSetFields(props: {
  columns: SetColumn[];
  draft: Partial<Record<SetFieldKey, string>>;
  onChange: (key: SetFieldKey, value: string) => void;
  onFocus: (node: number) => void;
  onOpenRom: () => void;
  readOnly?: boolean;
  t: TFunction;
  targets: Record<string, string>;
  units?: UnitPreferences;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.grid}>
      {props.columns.map((column) => (
        <SetColumnCell
          column={column}
          draft={props.draft[column.key] ?? ''}
          key={column.key}
          onChange={(value) => props.onChange(column.key, value)}
          onFocus={props.onFocus}
          onOpenRom={props.onOpenRom}
          readOnly={props.readOnly}
          t={props.t}
          target={props.targets[column.key] ?? '-'}
          units={props.units}
        />
      ))}
    </View>
  );
}

export function SetRestControl(props: {
  active: boolean;
  completed: boolean;
  disabled: boolean;
  remaining: number | null;
  restSeconds: number;
  onExpand: () => void;
  onStart: () => void;
  t: TFunction;
  countdown: React.ReactNode;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  if (props.completed) {
    return (
      <View style={[styles.restBtn, styles.restBtnDone]}>
        <Text style={[styles.restBtnText, styles.restBtnTextDone]}>{props.t('mobile.client.rest.completed')}</Text>
      </View>
    );
  }
  if (props.active && props.remaining != null) {
    return (
      <Pressable
        accessibilityLabel={`${props.t('client.today.restTimer')} ${formatRestLabel(props.remaining)}`}
        accessibilityRole={'button'}
        onPress={props.onExpand}
        style={styles.restBtn}
      >
        {props.countdown}
        <Text style={styles.restBtnText}>{formatRestLabel(props.remaining)}</Text>
      </Pressable>
    );
  }
  const label = `${props.t('client.today.restTimer')} ${formatRestLabel(props.restSeconds)}`;
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole={'button'}
      accessibilityState={{ disabled: props.disabled }}
      disabled={props.disabled}
      onPress={props.onStart}
      style={styles.restBtn}
    >
      <Text style={styles.restBtnText}>{label}</Text>
    </Pressable>
  );
}

export function ExerciseActionBar(props: {
  inset?: boolean;
  onOpenComment: () => void;
  onOpenNotes: () => void;
  onOpenVideo: () => void;
  t: TFunction;
}): React.JSX.Element {
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={[styles.actionBar, props.inset ? styles.actionBarInset : null]}>
      <ActionButton
        icon={<CommentGlyph color={theme.textOnNavy} />}
        iconBg={theme.accent}
        label={props.t('mobile.client.comment.title')}
        onPress={props.onOpenComment}
        surface={theme.accentSoft}
        tint={theme.accentText}
      />
      <ActionButton
        icon={<VideoGlyph color={theme.textOnNavy} />}
        iconBg={theme.redBg}
        label={props.t('mobile.client.exercise.video')}
        onPress={props.onOpenVideo}
        surface={theme.redSoft}
        tint={theme.error}
      />
      <ActionButton
        icon={<NotesGlyph color={theme.textOnNavy} />}
        iconBg={theme.emeraldBg}
        label={props.t('mobile.client.exercise.indications')}
        onPress={props.onOpenNotes}
        surface={theme.emeraldSoft}
        tint={theme.success}
      />
    </View>
  );
}

export function SetSaveButton(props: {
  busy: boolean;
  clean: boolean;
  failed?: boolean;
  onSave: () => void;
  saving?: boolean;
  setIndex: number;
  t: TFunction;
}): React.JSX.Element {
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const phase = saveButtonPhase({ busy: props.saving === true, clean: props.clean, failed: props.failed === true });
  const saved = phase === 'saved';
  const label = props.t(saveButtonKey(phase));
  return (
    <Pressable
      accessibilityLabel={`${label} ${props.setIndex}`}
      accessibilityRole={'button'}
      accessibilityState={{ busy: props.saving === true, disabled: props.busy || saved }}
      disabled={props.busy || saved}
      onPress={props.onSave}
      style={[styles.saveBtn, saved && styles.footerSaved]}
    >
      <View style={styles.saveContent}>
        {phase === 'saving' ? <ActivityIndicator color={theme.accentText} size={'small'} /> : null}
        <Text style={[styles.footerSecondaryText, saved && styles.footerSavedText]}>{label}</Text>
      </View>
    </Pressable>
  );
}

export function ExerciseSessionFooter(props: {
  busy: boolean;
  finishing: boolean;
  onFinish: () => void;
  onOpenHistory?: () => void;
  readOnly?: boolean;
  t: TFunction;
  workoutElapsed?: string;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.footer}>
      {props.onOpenHistory ? (
        <Pressable
          accessibilityLabel={props.t('mobile.client.session.previousDays')}
          accessibilityRole={'button'}
          onPress={props.onOpenHistory}
          style={styles.footerBtn}
        >
          <Text style={styles.footerSecondaryText}>{props.t('mobile.client.session.previousDays')}</Text>
        </Pressable>
      ) : null}
      {props.readOnly ? null : (
        <Pressable
          accessibilityLabel={props.t('mobile.client.session.finishExercise')}
          accessibilityRole={'button'}
          accessibilityState={{ busy: props.finishing || props.busy, disabled: props.finishing || props.busy }}
          disabled={props.finishing || props.busy}
          onPress={props.onFinish}
          style={[styles.footerBtn, styles.footerPrimary]}
        >
          <Text style={styles.footerPrimaryText}>{props.t('mobile.client.session.finishExercise')}</Text>
        </Pressable>
      )}
      {props.workoutElapsed ? <Text style={styles.timer}>{props.workoutElapsed}</Text> : null}
    </View>
  );
}

function SetColumnCell(props: {
  column: SetColumn;
  draft: string;
  onChange: (value: string) => void;
  onFocus: (node: number) => void;
  onOpenRom: () => void;
  readOnly?: boolean;
  t: TFunction;
  target: string;
  units?: UnitPreferences;
}): React.JSX.Element {
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const label = props.t(props.column.labelKey);
  const romLabel = isRomScaleValue(props.draft) ? props.t(`mobile.client.exercise.rom.${props.draft}`) : props.draft;
  const focusedValue = useRef(props.draft);
  const rejectInvalidBand = () => {
    const next = commitHeartRateBandInput(props.column.key, props.draft, focusedValue.current);
    if (next !== props.draft) props.onChange(next);
  };
  return (
    <View style={[styles.column, clockColumn(props.column.key) ? styles.clockColumn : null]}>
      <SetVariableHint field={props.column.key} label={label} />
      <Text numberOfLines={2} style={styles.targetValue}>
        {props.target}
      </Text>
      {props.column.scale === 'rom' ? (
        <Pressable
          accessibilityLabel={label}
          accessibilityRole={'button'}
          accessibilityState={{ disabled: props.readOnly }}
          disabled={props.readOnly}
          onPress={props.onOpenRom}
          style={styles.input}
        >
          <Text style={styles.inputText}>{romLabel || '-'}</Text>
        </Pressable>
      ) : props.column.key === 'duration' || props.column.key === 'rest' ? (
        <ClockDraftField draft={props.draft} label={label} onChange={props.onChange} readOnly={props.readOnly} />
      ) : (
        <TextInput
          accessibilityLabel={label}
          editable={!props.readOnly}
          keyboardType={keyboardForField(props.column.key, props.column.minutes)}
          onBlur={rejectInvalidBand}
          onChangeText={(value) =>
            props.onChange(sanitizeSessionNumber(props.column.key, value, props.column.minutes, props.units))
          }
          onFocus={(event) => {
            focusedValue.current = props.draft;
            props.onFocus(Number(event.nativeEvent.target));
          }}
          placeholderTextColor={theme.textMuted}
          style={styles.input}
          value={props.draft}
        />
      )}
    </View>
  );
}

function clockColumn(key: SetFieldKey): boolean {
  return key === 'duration' || key === 'rest';
}

const KEYBOARD_NUMBER = 'number-pad' as const;

function ClockDraftField(props: {
  draft: string;
  label: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
}): React.JSX.Element {
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const committed = props.draft.trim() === '' ? null : Number(props.draft);
  const total = committed != null && Number.isFinite(committed) ? committed : null;
  const [parts, setParts] = useState(() => clockDraftFrom(total));
  useEffect(() => setParts(clockDraftFrom(total)), [props.draft]);
  const visible = visibleClockUnits(total);
  const commit = () => {
    const result = commitClockDraft(total, parts);
    if (result.kind === 'empty') {
      props.onChange('');
      return;
    }
    if (result.kind === 'invalid') {
      setParts(clockDraftFrom(total));
      return;
    }
    props.onChange(String(result.seconds));
  };
  return (
    <View style={styles.clockRow}>
      {visible.map((unit) => (
        <View key={unit} style={styles.clockPart}>
          <TextInput
            accessibilityLabel={`${props.label} ${unit}`}
            editable={!props.readOnly}
            keyboardType={KEYBOARD_NUMBER}
            onBlur={commit}
            onChangeText={(text) => {
              if (/^\d*$/.test(text)) setParts((current) => ({ ...current, [unit]: text }));
            }}
            onSubmitEditing={commit}
            placeholderTextColor={theme.textMuted}
            style={styles.input}
            value={parts[unit] ?? ''}
          />
          <Text style={styles.clockUnit}>{unit}</Text>
        </View>
      ))}
    </View>
  );
}

function ActionButton(props: {
  icon: React.ReactNode;
  iconBg: string;
  label: string;
  onPress: () => void;
  surface: string;
  tint: string;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      accessibilityLabel={props.label}
      accessibilityRole={'button'}
      onPress={props.onPress}
      style={[styles.actionCard, { backgroundColor: props.surface }]}
    >
      <View style={[styles.actionIcon, { backgroundColor: props.iconBg }]}>{props.icon}</View>
      <Text
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        numberOfLines={1}
        style={[styles.actionLabel, { color: props.tint }]}
      >
        {props.label}
      </Text>
    </Pressable>
  );
}

function CommentGlyph(props: { color: string }): React.JSX.Element {
  return (
    <Svg fill={'none'} height={18} viewBox={'0 0 24 24'} width={18}>
      <Path d={'M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-4 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z'} fill={props.color} />
    </Svg>
  );
}

function VideoGlyph(props: { color: string }): React.JSX.Element {
  return (
    <Svg fill={'none'} height={18} viewBox={'0 0 24 24'} width={18}>
      <Path d={'M8 6.5v11l10-5.5L8 6.5z'} fill={props.color} />
    </Svg>
  );
}

function NotesGlyph(props: { color: string }): React.JSX.Element {
  return (
    <Svg fill={'none'} height={18} viewBox={'0 0 24 24'} width={18}>
      <Path d={'M7 3h8l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z'} fill={props.color} />
    </Svg>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    column: { flexBasis: 0, flexGrow: 1, minWidth: 56 },
    clockColumn: { minWidth: 168 },
    clockRow: { flexDirection: 'row', gap: 4 },
    clockPart: { flex: 1, gap: 2 },
    clockUnit: { color: t.textMuted, fontSize: 11, fontWeight: '700', textAlign: 'center' },
    targetValue: {
      color: t.textStrong,
      fontSize: 13,
      fontWeight: '700',
      lineHeight: 16,
      marginBottom: 6,
      minHeight: 32,
      textAlign: 'center',
    },
    input: {
      backgroundColor: t.bgSoft,
      borderColor: t.border,
      borderRadius: t.radiusSm,
      borderWidth: 1,
      color: t.textStrong,
      fontSize: 16,
      fontWeight: '700',
      justifyContent: 'center',
      minHeight: HIT,
      padding: 12,
      textAlign: 'center',
    },
    inputText: { color: t.textStrong, fontSize: 16, fontWeight: '700', textAlign: 'center' },
    restBtn: {
      alignItems: 'center',
      backgroundColor: t.emeraldSoft,
      borderRadius: t.radiusFull,
      flexDirection: 'row',
      gap: 8,
      justifyContent: 'center',
      minHeight: HIT,
      minWidth: 112,
      paddingHorizontal: 14,
    },
    restBtnDone: { backgroundColor: t.bgSoft },
    restBtnText: { color: t.success, fontSize: 14, fontWeight: '700' },
    restBtnTextDone: { color: t.textMuted },
    actionBar: { flexDirection: 'row', gap: 8, paddingBottom: 8, paddingHorizontal: 16 },
    actionBarInset: { paddingHorizontal: 0 },
    actionCard: {
      alignItems: 'center',
      borderRadius: t.radiusLg,
      flex: 1,
      gap: 4,
      justifyContent: 'center',
      minHeight: HIT,
      paddingHorizontal: 6,
      paddingVertical: 10,
    },
    actionIcon: { alignItems: 'center', borderRadius: 14, height: 36, justifyContent: 'center', width: 36 },
    actionLabel: { fontSize: 12, fontWeight: '800', textAlign: 'center', width: '100%' },
    footer: {
      alignItems: 'center',
      backgroundColor: t.bgCard,
      borderTopColor: t.border,
      borderTopWidth: 1,
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      padding: 12,
    },
    footerBtn: {
      alignItems: 'center',
      borderRadius: t.radiusMd,
      flex: 1,
      justifyContent: 'center',
      minHeight: HIT,
      paddingHorizontal: 6,
    },
    footerPrimary: { backgroundColor: t.accent },
    footerPrimaryText: { color: t.textOnNavy, fontSize: 13, fontWeight: '700', textAlign: 'center' },
    footerSaved: { backgroundColor: t.emeraldSoft },
    footerSavedText: { color: t.success },
    footerSecondaryText: { color: t.accentText, fontSize: 13, fontWeight: '700', textAlign: 'center' },
    timer: { color: t.textMuted, fontSize: 13, fontWeight: '700', textAlign: 'center', minWidth: 64 },
    saveBtn: {
      alignItems: 'center',
      backgroundColor: t.accentSoft,
      borderRadius: t.radiusMd,
      justifyContent: 'center',
      minHeight: HIT,
      paddingHorizontal: 12,
    },
    saveContent: { alignItems: 'center', columnGap: 8, flexDirection: 'row' },
  });
}
