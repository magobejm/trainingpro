import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import type { SessionItem } from '../../data/hooks/useTodaySession';
import { useRestCountdown } from '../../features/timers/useRestCountdown';
import { restItemId } from '../../features/timers/rest-shift';
import { PrimaryButton } from '../../theme/primitives';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { useClientPreferencesStore } from '../../store/client-preferences.store';
import type { UnitPreferences } from '../../utils/units';
import { getSetColumns, readTargetValue } from './active-exercise.helpers';
import { CircuitCardDeck } from './cards/CircuitCardDeck';
import { CircuitRoundReview } from './CircuitRoundReview';
import { CircuitStepHelp } from './CircuitStepHelp';
import { useCircuitRun, type CircuitRunHandlers } from './circuit-run.hook';
import type { RunStep } from './circuit-rounds';
import { MiniRestTimer } from './MiniRestTimer';
import { RestTimerOverlay } from './RestTimerOverlay';
import type { RestState } from './session-rest.types';

export type CircuitRunScreenProps = CircuitRunHandlers & {
  group: SessionItem[];
  sessionId: string;
  onAdjustRest: (endAt: number, lastSeenAt: number) => void;
  onClose: () => void;
  onCollapseRest?: () => void;
  onComplete: () => void;
  onExpandRest?: () => void;
  onRestFinish: () => void;
  onShiftRest: (deltaSeconds: number) => void;
  restState: RestState | null;
  workoutElapsed?: string;
};

export function CircuitRunScreen(props: CircuitRunScreenProps): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const cardView = useClientPreferencesStore((state) => state.cardView);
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
        <CircuitHeader
          current={current}
          onClose={props.onClose}
          roundsTotal={run.rounds.length}
          superset={superset}
          t={t}
          workoutElapsed={props.workoutElapsed}
        />
        <ScrollView contentContainerStyle={styles.scroll}>
          {cardView ? (
            <CircuitCardDeck
              busy={run.busy}
              currentRound={current}
              formatTargetSummary={formatCircuitTargetSummary}
              onDone={(step) => void run.markDone(step)}
              onSkip={run.skip}
              open={run.open}
              resolved={run.resolved}
              rounds={run.rounds}
              sessionId={props.sessionId}
              skipped={run.skipped}
              superset={superset}
              t={t}
              units={run.units}
            />
          ) : (
            <CircuitClassicList
              busy={run.busy}
              nextStep={nextStep ?? null}
              onDone={(step) => void run.markDone(step)}
              onSkip={run.skip}
              openKey={run.open?.key ?? null}
              resolved={run.resolved}
              sessionId={props.sessionId}
              skipped={run.skipped}
              steps={steps}
              superset={superset}
              t={t}
              units={run.units}
            />
          )}
        </ScrollView>
        <CircuitRestTimer {...props} />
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

function CircuitHeader(props: {
  current: number;
  onClose: () => void;
  roundsTotal: number;
  superset: boolean;
  t: TFunction;
  workoutElapsed?: string;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.header}>
      <Pressable
        accessibilityLabel={props.t('mobile.client.back')}
        accessibilityRole={'button'}
        onPress={props.onClose}
        style={styles.back}
      >
        <Text style={styles.backText}>{'←'}</Text>
      </Pressable>
      <View style={styles.headerText}>
        <Text style={styles.kicker}>
          {props.superset ? props.t('mobile.client.session.superset') : props.t('mobile.client.session.circuit')}
        </Text>
        <Text style={styles.title}>
          {props.t('mobile.client.circuit.roundOf', { current: props.current, total: props.roundsTotal })}
        </Text>
      </View>
      {props.workoutElapsed ? <Text style={styles.elapsed}>{props.workoutElapsed}</Text> : <View style={styles.back} />}
    </View>
  );
}

function CircuitClassicList(props: {
  busy: boolean;
  nextStep: RunStep | null;
  onDone: (step: RunStep) => void;
  onSkip: (step: RunStep) => void;
  openKey: null | string;
  resolved: (step: RunStep) => boolean;
  sessionId: string;
  skipped: ReadonlySet<string>;
  steps: RunStep[];
  superset: boolean;
  t: TFunction;
  units: UnitPreferences;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <>
      {props.steps.map((step) => (
        <StepCard
          active={props.openKey === step.key}
          busy={props.busy}
          key={step.key}
          letters={props.superset}
          onDone={() => props.onDone(step)}
          onSkip={() => props.onSkip(step)}
          resolved={props.resolved(step)}
          sessionId={props.sessionId}
          showAll={props.superset}
          skipped={props.skipped.has(step.key)}
          step={step}
          t={props.t}
          units={props.units}
        />
      ))}
      {!props.superset && props.nextStep ? (
        <Text style={styles.next}>{props.t('mobile.client.circuit.next', { name: props.nextStep.item.displayName })}</Text>
      ) : null}
    </>
  );
}

export function formatCircuitTargetSummary(
  item: SessionItem,
  setIndex: number,
  units: UnitPreferences,
  t: TFunction,
): string {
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
      <Text style={styles.target}>{formatCircuitTargetSummary(item, setIndex, props.units, props.t)}</Text>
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

function CircuitRestTimer(props: CircuitRunScreenProps): React.JSX.Element | null {
  const styles = useThemedStyles(createStyles);
  const rest = props.restState;
  if (!rest || !props.group.some((item) => item.id === restItemId(rest.setKey))) return null;
  if (rest.expanded) {
    return (
      <CircuitExpandedRest
        onAdjustRest={props.onAdjustRest}
        onHide={props.onCollapseRest ?? props.onRestFinish}
        onRestFinish={props.onRestFinish}
        onShiftRest={props.onShiftRest}
        rest={rest}
      />
    );
  }
  return (
    <View style={styles.miniRestWrap}>
      <MiniRestTimer endAt={rest.endAt} onFinish={props.onRestFinish} onPress={props.onExpandRest ?? (() => {})} />
    </View>
  );
}

function CircuitExpandedRest(props: {
  onAdjustRest: (endAt: number, lastSeenAt: number) => void;
  onHide: () => void;
  onRestFinish: () => void;
  onShiftRest: (deltaSeconds: number) => void;
  rest: RestState;
}): React.JSX.Element {
  const remaining = useRestCountdown(props.rest, props.onAdjustRest, props.onRestFinish);
  return (
    <RestTimerOverlay
      onFinish={props.onRestFinish}
      onHide={props.onHide}
      onShift={props.onShiftRest}
      remaining={remaining ?? 0}
      totalSeconds={props.rest.seconds}
      visible
    />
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
    scroll: { gap: 12, padding: 16, paddingBottom: 88 },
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
    miniRestWrap: { padding: 12 },
  });
}
