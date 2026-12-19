import React, { useMemo } from 'react';
import { ClientRoutineDayContent } from '@trainerpro/ui';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { ClientRoutineDay, ClientRoutineExercise } from '../../data/hooks/useClientRoutineQuery';
import type { SessionItem, SessionView } from '../../data/hooks/useTodaySession';
import { OverlayBackHeader } from '../../shell/client/client-shell.primitives';
import { useClientShellStyles } from '../../shell/client/client-shell.styles';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { PrimaryButton } from '../../theme/primitives';
import { ExerciseCard } from './ExerciseCard';
import { ExerciseOrderBadge } from './ExerciseOrderBadge';
import { buildExerciseBlocks } from './exercise-group.utils';
import { buildRounds, canRunGroup, findOpenStep, hasStartedBlock, loggedResolver } from './circuit-rounds';
import { isListedExerciseDone } from './session-completion.utils';
import { MiniRestTimer } from './MiniRestTimer';
import { ClientRoutinePdfButton } from './ClientRoutinePdfButton';
import { sessionToRoutineDay } from './client-routine-pdf';
import { WorkoutWarmups, RoutineBlock, warmupExerciseCount } from './WorkoutWarmups';
import { useClientPreferencesStore } from '../../store/client-preferences.store';
import { RoutineDayPreviewCards } from './cards/RoutineDayPreviewCards';
import { ActiveDayCardDeck } from './cards/ActiveDayCardDeck';
import type { ClientRoutineWarmup } from '@trainerpro/shared';
import type { RestState } from './session-rest.types';

type PreviewProps = {
  day: ClientRoutineDay;
  loading?: boolean;
  mode: 'preview';
  notice?: string | null;
  onClose: () => void;
  onStart: () => void;
  onUndoSkip?: () => void;
  startDisabled?: boolean;
  startLabel?: string;
  startPending?: boolean;
  startError?: boolean;
  undoLabel?: string;
};

type ActiveProps = {
  warmups?: ClientRoutineWarmup[];
  dayTitle: string;
  exercises: SessionItem[];
  finishedExerciseIds?: ReadonlySet<string>;
  mode: 'active';
  onClose: () => void;
  onFinishDay: () => void;
  onRunBlock?: (group: SessionItem[]) => void;
  onSelectExercise: (item: SessionItem, group: SessionItem[]) => void;
  session: SessionView;
  workoutElapsed?: string;
  onOpenRest?: () => void;
  onRestFinish?: () => void;
  rest?: RestState | null;
};

export type RoutineDayScreenProps = ActiveProps | PreviewProps;

export function RoutineDayScreen(props: RoutineDayScreenProps): React.JSX.Element {
  if (props.mode === 'preview') {
    return <PreviewDay {...props} />;
  }
  return <ActiveDay {...props} />;
}

function PreviewDay(props: PreviewProps): React.JSX.Element {
  const { t } = useTranslation();
  const s = useClientShellStyles();
  const styles = useThemedStyles(createStyles);
  const cardView = useClientPreferencesStore((state) => state.cardView);

  return (
    <View style={[s.sidePanel, styles.activeDay]}>
      <OverlayBackHeader
        onClose={props.onClose}
        rightAction={<ClientRoutinePdfButton day={props.day} labelStyle={styles.pdfLabel} style={styles.pdfButton} />}
      />
      <ScrollView contentContainerStyle={[s.panelContent, styles.scrollBottom]} style={styles.previewScroll}>
        {warmupExerciseCount(props.day.warmups) ? (
          <View style={styles.activeHeader}>
            <Text style={styles.activeTitle}>{props.day.title}</Text>
            <Text style={s.dayExPillText}>
              {t('mobile.client.warmup.summary', {
                routine: props.day.exercises.length,
                warmup: warmupExerciseCount(props.day.warmups),
              })}
            </Text>
          </View>
        ) : null}
        {cardView ? (
          <RoutineDayPreviewCards day={props.day} loading={props.loading} />
        ) : (
          <>
            <WorkoutWarmups warmups={props.day.warmups} />
            <RoutineBlock warmups={props.day.warmups} count={props.day.exercises.length}>
              <ClientRoutineDayContent
                day={props.day}
                showHeader={!warmupExerciseCount(props.day.warmups)}
                t={t}
                renderExercise={(exercise, expanded, onToggle) => (
                  <ExerciseCard exercise={exercise} expanded={expanded} onToggle={onToggle} />
                )}
              />
            </RoutineBlock>
          </>
        )}
        {props.day.notes ? (
          <View style={s.dayNotesCard}>
            <Text style={s.sectionLabel}>{t('mobile.client.day.notes')}</Text>
            <Text style={s.notesText}>{props.day.notes}</Text>
          </View>
        ) : null}
      </ScrollView>
      <View style={styles.stickyFooter}>
        {props.notice ? <Text style={styles.notice}>{props.notice}</Text> : null}
        {props.onUndoSkip ? <PrimaryButton label={props.undoLabel ?? ''} onPress={props.onUndoSkip} /> : null}
        <PrimaryButton
          disabled={props.startDisabled || props.startPending}
          label={props.startPending ? t('mobile.shell.loading') : (props.startLabel ?? t('mobile.client.day.startTraining'))}
          onPress={props.onStart}
          variant={'success'}
        />
        {props.startError ? <Text style={s.startTrainingError}>{t('mobile.client.day.startError')}</Text> : null}
      </View>
    </View>
  );
}

function ActiveDay(props: ActiveProps): React.JSX.Element {
  const { t } = useTranslation();
  const s = useClientShellStyles();
  const styles = useThemedStyles(createStyles);
  const cardView = useClientPreferencesStore((state) => state.cardView);
  const blocks = useMemo(() => buildExerciseBlocks(props.exercises), [props.exercises]);
  const pdfDay = useMemo(
    () =>
      sessionToRoutineDay({
        dayTitle: props.dayTitle,
        exercises: props.exercises,
        id: props.session.id,
        warmups: props.warmups,
      }),
    [props.dayTitle, props.exercises, props.session.id, props.warmups],
  );
  const isFinished = props.session.status === 'COMPLETED';
  const resting = props.rest != null && props.onOpenRest != null && props.onRestFinish != null;

  return (
    <View style={[s.sidePanel, styles.activeDay]}>
      <OverlayBackHeader
        onClose={props.onClose}
        rightAction={<ClientRoutinePdfButton day={pdfDay} labelStyle={styles.pdfLabel} style={styles.pdfButton} />}
      />
      <ScrollView contentContainerStyle={[s.panelContent, resting ? styles.scrollBottomWithRest : styles.scrollBottom]}>
        <View style={styles.activeHeaderStacked}>
          <Text ellipsizeMode={'tail'} numberOfLines={1} style={styles.activeTitleFull}>
            {props.dayTitle}
          </Text>
          <View style={styles.headerMeta}>
            {props.workoutElapsed ? (
              <View style={styles.timerBadge}>
                <View style={styles.timerDot} />
                <Text style={styles.timerText}>{props.workoutElapsed}</Text>
              </View>
            ) : null}
            <View style={styles.summarySlot}>
              <View style={s.dayExPill}>
                <Text style={s.dayExPillText}>
                  {warmupExerciseCount(props.warmups)
                    ? t('mobile.client.warmup.summary', {
                        routine: props.exercises.length,
                        warmup: warmupExerciseCount(props.warmups),
                      })
                    : t('client.planning.exercisesCount', { count: props.exercises.length })}
                </Text>
              </View>
            </View>
          </View>
        </View>
        <WorkoutWarmups warmups={props.warmups} active />
        <RoutineBlock warmups={props.warmups} count={props.exercises.length} active>
          {cardView ? (
            <ActiveDayCardDeck
              exercises={props.exercises}
              finished={isFinished}
              finishedExerciseIds={props.finishedExerciseIds}
              onRunBlock={props.onRunBlock}
              onSelectExercise={props.onSelectExercise}
            />
          ) : (
            <ActiveDayExerciseBlocks
              blocks={blocks}
              finished={isFinished}
              finishedExerciseIds={props.finishedExerciseIds}
              onRunBlock={props.onRunBlock}
              onSelectExercise={props.onSelectExercise}
              totalExercises={props.exercises.length}
            />
          )}
        </RoutineBlock>
        {!isFinished ? (
          <PrimaryButton label={t('mobile.client.session.finishDay')} onPress={props.onFinishDay} variant={'danger'} />
        ) : (
          <PrimaryButton
            disabled
            label={t('mobile.client.session.workoutFinished')}
            onPress={() => {}}
            variant={'success'}
          />
        )}
      </ScrollView>
      {resting && props.rest && props.onOpenRest && props.onRestFinish ? (
        <View style={styles.miniRest}>
          <MiniRestTimer endAt={props.rest.endAt} onFinish={props.onRestFinish} onPress={props.onOpenRest} />
        </View>
      ) : null}
    </View>
  );
}

function ActiveDayExerciseBlocks(props: {
  blocks: ReturnType<typeof buildExerciseBlocks<SessionItem>>;
  finished: boolean;
  finishedExerciseIds?: ReadonlySet<string>;
  onRunBlock?: (group: SessionItem[]) => void;
  onSelectExercise: (item: SessionItem, group: SessionItem[]) => void;
  totalExercises: number;
}): React.JSX.Element {
  return (
    <>
      {props.blocks.map((block) => (
        <ExerciseBlockContainer
          block={block}
          footer={
            props.onRunBlock && !props.finished ? (
              <BlockRunButton group={block.exercises as SessionItem[]} onRun={props.onRunBlock} />
            ) : null
          }
          key={block.exercises.map((e) => e.id).join('-')}
        >
          {block.exercises.map((exercise) => (
            <ActiveExerciseRow
              complete={isListedExerciseDone(exercise, props.finishedExerciseIds)}
              exercise={exercise}
              finished={props.finished}
              key={exercise.id}
              onSelect={() => props.onSelectExercise(exercise, block.exercises)}
              total={props.totalExercises}
            />
          ))}
        </ExerciseBlockContainer>
      ))}
    </>
  );
}

function ActiveExerciseRow(props: {
  complete: boolean;
  exercise: SessionItem;
  finished: boolean;
  onSelect: () => void;
  total: number;
}): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const order = props.exercise.completionOrder;
  return (
    <View style={[styles.activeRow, props.complete && styles.activeRowDone]}>
      <Pressable onPress={props.onSelect} style={styles.activeRowLeft}>
        <Text style={styles.activeRowName}>{props.exercise.displayName}</Text>
        {props.complete ? (
          <View style={styles.donePill}>
            <Text style={styles.donePillText}>{t('mobile.client.session.done')}</Text>
          </View>
        ) : null}
      </Pressable>
      {props.complete && typeof order === 'number' ? <ExerciseOrderBadge order={order} total={props.total} /> : null}
      <Pressable onPress={props.onSelect}>
        {props.complete || props.finished ? (
          <View style={styles.editBtn}>
            <Text style={styles.editBtnText}>
              {t(props.finished ? 'mobile.client.exercise.view' : 'mobile.client.exercise.edit')}
            </Text>
          </View>
        ) : (
          <Text style={styles.chevron}>{'›'}</Text>
        )}
      </Pressable>
    </View>
  );
}

function ExerciseBlockContainer(props: {
  block: ReturnType<typeof buildExerciseBlocks<ClientRoutineExercise | SessionItem>>[number];
  children: React.ReactNode;
  footer?: React.ReactNode;
}): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  if (props.block.type === 'single') {
    return <View style={styles.singleBlock}>{props.children}</View>;
  }
  const label = props.block.type === 'superset' ? t('mobile.client.session.superset') : t('mobile.client.session.circuit');
  return (
    <View style={styles.groupBlock}>
      <View style={styles.groupBadge}>
        <Text style={styles.groupBadgeText}>{label}</Text>
      </View>
      {props.children}
      {props.footer}
    </View>
  );
}

function BlockRunButton(props: { group: SessionItem[]; onRun: (group: SessionItem[]) => void }): React.JSX.Element | null {
  const { t } = useTranslation();
  if (!canRunGroup(props.group)) return null;
  const rounds = buildRounds(props.group);
  const resolver = loggedResolver();
  const open = findOpenStep(rounds, resolver);
  const superset = props.group[0]?.groupType === 'SUPERSET';
  const kind = superset ? 'superset' : 'circuit';
  const label = !open
    ? t(`mobile.client.circuit.review.${kind}`)
    : t(`mobile.client.circuit.${hasStartedBlock(props.group) ? 'continue' : 'start'}.${kind}`);
  return (
    <View style={{ gap: 6 }}>
      {open ? (
        <Text style={{ textAlign: 'center' }}>
          {t('mobile.client.circuit.roundOf', { current: open.round, total: rounds.length })}
        </Text>
      ) : null}
      <PrimaryButton label={label} onPress={() => props.onRun(props.group)} />
    </View>
  );
}

function createHeaderStyles(t: MobileTheme) {
  return {
    activeDay: { flex: 1, position: 'relative' as const },
    previewScroll: { flex: 1 },
    scrollBottom: { paddingBottom: 80 },
    stickyFooter: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderTopWidth: 1,
      gap: 8,
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    scrollBottomWithRest: { paddingBottom: 160 },
    miniRest: { bottom: 12, left: 16, position: 'absolute' as const, right: 16, zIndex: 20 },
    notice: { color: t.textStrong, fontSize: 15, fontWeight: '700' as const },
    activeHeader: {
      alignItems: 'center' as const,
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      marginBottom: 16,
    },
    activeHeaderStacked: { gap: 8, marginBottom: 16 },
    activeTitle: { color: t.textStrong, flex: 1, fontSize: 28, fontWeight: '800' as const },
    activeTitleFull: { color: t.textStrong, fontSize: 28, fontWeight: '800' as const, width: '100%' as const },
    headerMeta: { alignItems: 'center' as const, flexDirection: 'row' as const, gap: 8 },
    summarySlot: { flexShrink: 1, marginLeft: 'auto' as const },
    timerBadge: {
      alignItems: 'center' as const,
      backgroundColor: t.emeraldSoft,
      borderRadius: t.radiusFull,
      flexDirection: 'row' as const,
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    timerDot: { backgroundColor: t.emerald, borderRadius: 4, height: 8, width: 8 },
    timerText: { color: t.success, fontSize: 13, fontWeight: '700' as const },
    singleBlock: { marginBottom: 12 },
    groupBlock: {
      backgroundColor: t.accentSoft,
      borderColor: t.borderStrong,
      borderRadius: t.radius2xl,
      borderWidth: 2,
      marginBottom: 16,
      padding: 12,
      paddingTop: 20,
      position: 'relative' as const,
    },
    groupBadge: {
      backgroundColor: t.bgNavy,
      borderRadius: t.radiusFull,
      left: 12,
      paddingHorizontal: 10,
      paddingVertical: 4,
      position: 'absolute' as const,
      top: -12,
    },
    groupBadgeText: { color: t.textOnNavy, fontSize: 11, fontWeight: '700' as const },
    pdfButton: {
      backgroundColor: t.accent,
      borderRadius: t.radiusFull,
      paddingHorizontal: 14,
      paddingVertical: 8,
    },
    pdfLabel: { color: t.textOnNavy, fontSize: 13, fontWeight: '800' as const },
  };
}

function createRowStyles(t: MobileTheme) {
  return {
    activeRow: {
      alignItems: 'center' as const,
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      marginBottom: 8,
      padding: 16,
    },
    activeRowDone: { borderColor: t.emerald },
    activeRowLeft: {
      alignItems: 'center' as const,
      flex: 1,
      flexDirection: 'row' as const,
      flexWrap: 'wrap' as const,
      gap: 8,
      paddingRight: 8,
    },
    activeRowName: { color: t.textStrong, fontSize: 16, fontWeight: '700' as const },
    donePill: { backgroundColor: t.emeraldSoft, borderRadius: t.radiusFull, paddingHorizontal: 10, paddingVertical: 4 },
    donePillText: { color: t.success, fontSize: 12, fontWeight: '700' as const },
    editBtn: { backgroundColor: t.accentSoft, borderRadius: t.radiusMd, paddingHorizontal: 14, paddingVertical: 6 },
    editBtnText: { color: t.accentText, fontSize: 13, fontWeight: '700' as const },
    chevron: { color: t.accentText, fontSize: 22, fontWeight: '700' as const },
  };
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    ...createHeaderStyles(t),
    ...createRowStyles(t),
  });
}
