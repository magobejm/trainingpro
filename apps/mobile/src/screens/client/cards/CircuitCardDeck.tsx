import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { TFunction } from 'i18next';
import { PrimaryButton } from '../../../theme/primitives';
import { useThemedStyles, type MobileTheme } from '../../../theme/theme';
import type { UnitPreferences } from '../../../utils/units';
import { readSessionYoutubeUrl } from '../active-exercise.helpers';
import type { RunRound, RunStep } from '../circuit-rounds';
import { CircuitStepHelp } from '../CircuitStepHelp';
import { CardDeck } from './CardDeck';
import { ExerciseCardMedia } from './ExerciseCardMedia';

const CARD_MEDIA_HEIGHT = 175;
const CHAIN_CONNECTOR = '─';
const DONE_MARK = '✓';
const SKIP_MARK = '–';

export type CircuitChainNodeStatus = 'active' | 'done' | 'pending' | 'skipped';

export function resolveChainNodeState(input: {
  isActive: boolean;
  isResolved: boolean;
  isSkipped: boolean;
  position: number;
  superset: boolean;
}): { baseLabel: string; displayLabel: string; status: CircuitChainNodeStatus } {
  const baseLabel = input.superset ? `A${input.position + 1}` : `${input.position + 1}`;
  if (input.isSkipped) {
    return { baseLabel, displayLabel: `${SKIP_MARK} ${baseLabel}`, status: 'skipped' };
  }
  if (input.isResolved) {
    return { baseLabel, displayLabel: `${DONE_MARK} ${baseLabel}`, status: 'done' };
  }
  if (input.isActive) {
    return { baseLabel, displayLabel: baseLabel, status: 'active' };
  }
  return { baseLabel, displayLabel: baseLabel, status: 'pending' };
}

export function stepsForCircuitRound(rounds: readonly RunRound[], roundNumber: number): RunStep[] {
  return rounds[roundNumber - 1]?.steps ?? [];
}

export function activeCircuitStepIndex(steps: readonly RunStep[], open: RunStep | null): number {
  if (steps.length === 0) return 0;
  if (!open) return steps.length - 1;
  const idx = steps.findIndex((step) => step.key === open.key);
  if (idx >= 0) return idx;
  return open.round > steps[0]!.round ? steps.length - 1 : 0;
}

export type CircuitCardDeckProps = {
  busy: boolean;
  currentRound: number;
  formatTargetSummary: (item: RunStep['item'], setIndex: number, units: UnitPreferences, t: TFunction) => string;
  onDone: (step: RunStep) => void;
  onSkip: (step: RunStep) => void;
  open: RunStep | null;
  resolved: (step: RunStep) => boolean;
  rounds: RunRound[];
  sessionId: string;
  skipped: ReadonlySet<string>;
  superset: boolean;
  t: TFunction;
  units: UnitPreferences;
};

export function CircuitCardDeck(props: CircuitCardDeckProps): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  const roundSteps = useMemo(
    () => stepsForCircuitRound(props.rounds, props.currentRound),
    [props.currentRound, props.rounds],
  );
  const activeIndex = activeCircuitStepIndex(roundSteps, props.open);

  return (
    <View style={styles.root}>
      <ChainProgressDots
        openKey={props.open?.key ?? null}
        resolved={props.resolved}
        skipped={props.skipped}
        steps={roundSteps}
        superset={props.superset}
        t={props.t}
      />
      <CardDeck
        currentIndex={activeIndex}
        data={roundSteps}
        key={`round-${props.currentRound}`}
        keyExtractor={(step) => step.key}
        renderItem={(step) => (
          <CircuitStepDeckCard
            active={props.open?.key === step.key}
            busy={props.busy}
            formatTargetSummary={props.formatTargetSummary}
            onDone={() => props.onDone(step)}
            onSkip={() => props.onSkip(step)}
            resolved={props.resolved(step)}
            sessionId={props.sessionId}
            skipped={props.skipped.has(step.key)}
            step={step}
            superset={props.superset}
            t={props.t}
            totalRounds={props.rounds.length}
            units={props.units}
          />
        )}
        testID="circuit-card-deck"
      />
    </View>
  );
}

const CHAIN_STATUS_KEY: Record<CircuitChainNodeStatus, string> = {
  active: 'mobile.client.cardView.stepCurrent',
  done: 'mobile.client.session.done',
  pending: 'mobile.client.cardView.stepPending',
  skipped: 'mobile.client.circuit.skipped',
};

function ChainProgressDots(props: {
  openKey: null | string;
  resolved: (step: RunStep) => boolean;
  skipped: ReadonlySet<string>;
  steps: RunStep[];
  superset: boolean;
  t: TFunction;
}): React.JSX.Element | null {
  const styles = useThemedStyles(createStyles);
  if (props.steps.length === 0) return null;
  return (
    <View style={styles.chainRow} testID="circuit-chain-dots">
      {props.steps.map((step, index) => {
        const node = resolveChainNodeState({
          isActive: step.key === props.openKey,
          isResolved: props.resolved(step),
          isSkipped: props.skipped.has(step.key),
          position: step.position,
          superset: props.superset,
        });
        const onAccent = node.status === 'active' || node.status === 'done';
        return (
          <React.Fragment key={step.key}>
            {index > 0 ? <Text style={styles.chainConnector}>{CHAIN_CONNECTOR}</Text> : null}
            <View
              accessibilityLabel={`${node.baseLabel} · ${props.t(CHAIN_STATUS_KEY[node.status])}`}
              accessibilityState={{ selected: node.status === 'active' }}
              style={[
                styles.chainNode,
                node.status === 'active' && styles.chainNodeActive,
                node.status === 'done' && styles.chainNodeDone,
                node.status === 'skipped' && styles.chainNodeSkipped,
              ]}
              testID={`circuit-chain-node-${step.position}`}
            >
              <Text
                style={[
                  styles.chainNodeText,
                  onAccent && styles.chainNodeTextOnAccent,
                  node.status === 'skipped' && styles.chainNodeTextSkipped,
                ]}
              >
                {node.displayLabel}
              </Text>
            </View>
          </React.Fragment>
        );
      })}
    </View>
  );
}

function CircuitStepDeckCard(props: {
  active: boolean;
  busy: boolean;
  formatTargetSummary: (item: RunStep['item'], setIndex: number, units: UnitPreferences, t: TFunction) => string;
  onDone: () => void;
  onSkip: () => void;
  resolved: boolean;
  sessionId: string;
  skipped: boolean;
  step: RunStep;
  superset: boolean;
  t: TFunction;
  totalRounds: number;
  units: UnitPreferences;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  const { step, superset, t } = props;
  const { item, setIndex } = step;
  const prefix = superset ? `A${step.position + 1} · ` : '';
  const summary = props.formatTargetSummary(item, setIndex, props.units, t);
  const doneLabel = superset ? `${t('mobile.client.session.done')} A${step.position + 1}` : t('mobile.client.session.done');

  return (
    <View style={[styles.card, props.active && styles.cardActive, props.resolved && styles.cardDone]}>
      <View style={styles.metaRow}>
        <Text style={styles.roundBadge}>
          {t('mobile.client.circuit.roundOf', { current: step.round, total: props.totalRounds })}
        </Text>
        <Text style={styles.setBadge}>{`${t('client.today.set')} ${setIndex}`}</Text>
      </View>
      <ExerciseCardMedia
        category={item.type}
        height={CARD_MEDIA_HEIGHT}
        mediaUrl={item.mediaUrl}
        title={item.displayName}
        youtubeUrl={readSessionYoutubeUrl(item)}
      />
      <Text style={styles.cardTitle}>{`${prefix}${item.displayName}`}</Text>
      {summary ? <Text style={styles.target}>{summary}</Text> : null}
      <CircuitStepHelp item={item} sessionId={props.sessionId} />
      {props.resolved ? (
        <Text style={styles.doneMark}>
          {props.skipped ? t('mobile.client.circuit.skipped') : `${DONE_MARK} ${t('mobile.client.session.done')}`}
        </Text>
      ) : null}
      {props.active ? (
        <View style={styles.actions}>
          <PrimaryButton disabled={props.busy} label={doneLabel} onPress={props.onDone} variant={'success'} />
          <Pressable accessibilityRole={'button'} disabled={props.busy} onPress={props.onSkip} style={styles.skip}>
            <Text style={styles.skipText}>{t('mobile.client.circuit.skip')}</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    actions: { gap: 8, marginTop: 4 },
    card: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radius2xl,
      borderWidth: 1,
      gap: 10,
      padding: 16,
    },
    cardActive: { borderColor: t.accent, borderWidth: 2 },
    cardDone: { borderColor: t.emerald, opacity: 0.78 },
    cardTitle: { color: t.textStrong, fontSize: 20, fontWeight: '800' },
    chainConnector: { color: t.borderStrong, fontSize: 14, fontWeight: '700' },
    chainNode: {
      alignItems: 'center',
      backgroundColor: t.bgCard,
      borderColor: t.borderStrong,
      borderRadius: t.radiusFull,
      borderWidth: 1,
      justifyContent: 'center',
      minWidth: 34,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    chainNodeActive: { backgroundColor: t.accent, borderColor: t.accent },
    chainNodeDone: { backgroundColor: t.emeraldBg, borderColor: t.emeraldBg },
    chainNodeSkipped: { backgroundColor: t.bgSoft, borderColor: t.borderStrong, borderStyle: 'dashed', opacity: 0.75 },
    chainNodeText: { color: t.textStrong, fontSize: 12, fontWeight: '800' },
    chainNodeTextOnAccent: { color: t.textOnNavy },
    chainNodeTextSkipped: { color: t.textMuted, textDecorationLine: 'line-through' },
    chainRow: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
    doneMark: { color: t.success, fontSize: 14, fontWeight: '700' },
    metaRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
    root: { gap: 12 },
    roundBadge: { color: t.accentText, fontSize: 12, fontWeight: '800', textTransform: 'uppercase' },
    setBadge: { color: t.textMuted, fontSize: 13, fontWeight: '700' },
    skip: { alignItems: 'center', justifyContent: 'center', minHeight: 40 },
    skipText: { color: t.textMuted, fontSize: 14, fontWeight: '700' },
    target: { color: t.text, fontSize: 15, fontWeight: '600' },
  });
}
