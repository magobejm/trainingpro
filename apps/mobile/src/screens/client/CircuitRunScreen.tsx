import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import type { SessionItem } from '../../data/hooks/useTodaySession';
import { useRestCountdown } from '../../features/timers/useRestCountdown';
import { restItemId } from '../../features/timers/rest-shift';
import { PrimaryButton } from '../../theme/primitives';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import type { UnitPreferences } from '../../utils/units';
import { getSetColumns, readTargetValue } from './active-exercise.helpers';
import { CircuitRoundReview } from './CircuitRoundReview';
import { CircuitStepHelp } from './CircuitStepHelp';
import { useCircuitRun, type CircuitRunHandlers } from './circuit-run.hook';
import type { RunStep } from './circuit-rounds';
import type { RestState } from './session-rest.types';
import { formatRestLabel } from './session-completion.utils';

export type CircuitRunScreenProps = CircuitRunHandlers & {
  group: SessionItem[];
  sessionId: string;
  onAdjustRest: (endAt: number, lastSeenAt: number) => void;
  onClose: () => void;
  onComplete: () => void;
  onRestFinish: () => void;
  onShiftRest: (deltaSeconds: number) => void;
  restState: RestState | null;
  workoutElapsed?: string;
};

export function CircuitRunScreen(props: CircuitRunScreenProps): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const run = useCircuitRun(props.group, props, props.onComplete);
  const superset = props.group[0]?.groupType === 'SUPERSET';
  const reviewing = run.review;
  const current = reviewing?.kind === 'round' ? reviewing.round : (run.open?.round ?? run.rounds.length);
  const steps = run.rounds[current - 1]?.steps ?? [];
  const nextStep = run.open ? steps.find((step) => step.position > run.open!.position && !run.resolved(step)) : null;
  const reviewRounds =
    run.review?.kind === 'final'
      ? run.rounds
      : run.rounds.filter((round) => run.review?.kind === 'round' && round.round === run.review.round);
  return (
    <Modal animationType={'slide'} onRequestClose={props.onClose} visible>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable
            accessibilityLabel={t('mobile.client.back')}
            accessibilityRole={'button'}
            onPress={props.onClose}
            style={styles.back}
          >
            <Text style={styles.backText}>{'←'}</Text>
          </Pressable>
          <View style={styles.headerText}>
            <Text style={styles.kicker}>
              {superset ? t('mobile.client.session.superset') : t('mobile.client.session.circuit')}
            </Text>
            <Text style={styles.title}>{t('mobile.client.circuit.roundOf', { current, total: run.rounds.length })}</Text>
          </View>
          {props.workoutElapsed ? <Text style={styles.elapsed}>{props.workoutElapsed}</Text> : <View style={styles.back} />}
        </View>
        <ScrollView contentContainerStyle={styles.scroll}>
          {steps.map((step) => (
            <StepCard
              active={run.open?.key === step.key}
              busy={run.busy}
              key={step.key}
              letters={superset}
              onDone={() => void run.markDone(step)}
              onSkip={() => run.skip(step)}
              resolved={run.resolved(step)}
              showAll={superset}
              skipped={run.skipped.has(step.key)}
              sessionId={props.sessionId}
              step={step}
              t={t}
              units={run.units}
            />
          ))}
          {!superset && nextStep ? (
            <Text style={styles.next}>{t('mobile.client.circuit.next', { name: nextStep.item.displayName })}</Text>
          ) : null}
        </ScrollView>
        <CircuitRestBar {...props} t={t} />
        {run.review ? (
          <CircuitRoundReview
            busy={run.busy}
            final={run.review.kind === 'final'}
            letters={superset}
            onSave={async (drafts) => {
              const ok = await run.saveDrafts(drafts, reviewRounds);
              if (ok) run.closeReview();
              return ok;
            }}
            rounds={reviewRounds}
            units={run.units}
          />
        ) : null}
      </View>
    </Modal>
  );
}

function targetSummary(item: SessionItem, setIndex: number, units: UnitPreferences, t: TFunction): string {
  return getSetColumns(item, units)
    .map((column) => ({ label: t(column.labelKey), value: readTargetValue(item, setIndex, column.key, units) }))
    .filter((entry) => entry.value && entry.value !== '-')
    .map((entry) => `${entry.label} ${entry.value}`)
    .join(' · ');
}

function StepCard(props: {
  active: boolean;
  busy: boolean;
  letters: boolean;
  onDone: () => void;
  onSkip: () => void;
  resolved: boolean;
  showAll: boolean;
  sessionId: string;
  skipped: boolean;
  step: RunStep;
  t: TFunction;
  units: UnitPreferences;
}): React.JSX.Element | null {
  const styles = useThemedStyles(createStyles);
  const { item, setIndex } = props.step;
  if (!props.showAll && !props.active && !props.resolved) return null;
  if (!props.showAll && props.resolved) return null;
  const prefix = props.letters ? `A${props.step.position + 1} · ` : '';
  return (
    <View style={[styles.card, props.active && styles.cardActive, props.resolved && styles.cardDone]}>
      <Text style={styles.cardTitle}>{`${prefix}${item.displayName}`}</Text>
      <Text style={styles.cardSet}>{`${props.t('client.today.set')} ${setIndex}`}</Text>
      <Text style={styles.target}>{targetSummary(item, setIndex, props.units, props.t)}</Text>
      <CircuitStepHelp item={item} sessionId={props.sessionId} />
      {props.resolved ? (
        <Text style={styles.doneMark}>
          {props.skipped ? props.t('mobile.client.circuit.skipped') : `✓ ${props.t('mobile.client.session.done')}`}
        </Text>
      ) : null}
      {props.active ? (
        <View style={styles.actions}>
          <PrimaryButton
            disabled={props.busy}
            label={
              props.letters
                ? `${props.t('mobile.client.session.done')} A${props.step.position + 1}`
                : props.t('mobile.client.session.done')
            }
            onPress={props.onDone}
            variant={'success'}
          />
          <Pressable accessibilityRole={'button'} disabled={props.busy} onPress={props.onSkip} style={styles.skip}>
            <Text style={styles.skipText}>{props.t('mobile.client.circuit.skip')}</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

function CircuitRestBar(props: CircuitRunScreenProps & { t: TFunction }): React.JSX.Element | null {
  const rest = props.restState;
  if (!rest || !props.group.some((item) => item.id === restItemId(rest.setKey))) return null;
  return <RestBarBody {...props} rest={rest} />;
}

function RestBarBody(props: CircuitRunScreenProps & { rest: RestState; t: TFunction }): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  const remaining = useRestCountdown(props.rest, props.onAdjustRest, props.onRestFinish);
  return (
    <View style={styles.restBar}>
      <Text style={styles.restLabel}>{props.t('mobile.client.circuit.rest')}</Text>
      <Text style={styles.restTime}>{formatRestLabel(remaining ?? 0)}</Text>
      <Pressable accessibilityRole={'button'} onPress={() => props.onShiftRest(-10)} style={styles.restBtn}>
        <Text style={styles.restBtnText}>{'−10'}</Text>
      </Pressable>
      <Pressable accessibilityRole={'button'} onPress={() => props.onShiftRest(10)} style={styles.restBtn}>
        <Text style={styles.restBtnText}>{'+10'}</Text>
      </Pressable>
      <Pressable accessibilityRole={'button'} onPress={props.onRestFinish} style={styles.restBtn}>
        <Text style={styles.restBtnText}>{props.t('mobile.client.circuit.skipRest')}</Text>
      </Pressable>
    </View>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    container: { backgroundColor: t.bgSoft, flex: 1 },
    header: { alignItems: 'center', flexDirection: 'row', gap: 8, padding: 16 },
    back: {
      alignItems: 'center',
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusFull,
      borderWidth: 1,
      height: 48,
      justifyContent: 'center',
      width: 48,
    },
    backText: { color: t.textStrong, fontSize: 20 },
    headerText: { alignItems: 'center', flex: 1 },
    kicker: { color: t.accentText, fontSize: 12, fontWeight: '800', textTransform: 'uppercase' },
    title: { color: t.textStrong, fontSize: 20, fontWeight: '800' },
    elapsed: { color: t.success, fontSize: 13, fontWeight: '700' },
    scroll: { gap: 12, padding: 16 },
    card: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radius2xl,
      borderWidth: 1,
      gap: 8,
      padding: 20,
    },
    cardActive: { borderColor: t.accent, borderWidth: 2 },
    cardDone: { opacity: 0.6 },
    cardTitle: { color: t.textStrong, fontSize: 22, fontWeight: '800' },
    cardSet: { color: t.textMuted, fontSize: 15, fontWeight: '700' },
    target: { color: t.text, fontSize: 16 },
    doneMark: { color: t.success, fontSize: 14, fontWeight: '700' },
    actions: { gap: 8, marginTop: 8 },
    skip: { alignItems: 'center', minHeight: 44, justifyContent: 'center' },
    skipText: { color: t.textMuted, fontSize: 14, fontWeight: '700' },
    next: { color: t.textMuted, fontSize: 14, textAlign: 'center' },
    restBar: {
      alignItems: 'center',
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderTopWidth: 1,
      flexDirection: 'row',
      gap: 8,
      padding: 12,
    },
    restLabel: { color: t.textMuted, fontSize: 13, fontWeight: '700' },
    restTime: { color: t.textStrong, flex: 1, fontSize: 18, fontWeight: '800' },
    restBtn: { backgroundColor: t.accentSoft, borderRadius: t.radiusMd, paddingHorizontal: 12, paddingVertical: 8 },
    restBtnText: { color: t.accentText, fontSize: 13, fontWeight: '700' },
  });
}
