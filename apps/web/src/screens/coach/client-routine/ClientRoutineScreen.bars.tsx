import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { Badge, Banner, Button, FilterChips, Modal, colors, fontSize, space } from '@trainerpro/ui';
import type { RoutineEditorResponse, RoutineEditorWeek } from '@trainerpro/shared';
import { FolderTabs } from '../../../components/FolderTabs';
import { useFormatDate } from '../../../i18n/useFormatDate';
import { ProgressionCommandModal } from './command/ProgressionCommandModal';
import { ClientFeedbackModal } from './feedback/ClientFeedbackModal';
import { isWeekPeriod } from './routine-period';
import type { useClientRoutineDrafts } from './useClientRoutineDrafts';
import { hasWeekDraftChanges } from './week-draft.reducer';
import { buildWeekDraftSummary } from './week-draft.summary';
import type { WeekDraft } from './week-draft.types';
import { WeekConfirmModal } from './WeekConfirmModal';

type Translate = ReturnType<typeof useTranslation>['t'];
type DraftsController = ReturnType<typeof useClientRoutineDrafts>;

export function PhaseBanner(props: { cycleDays: number; t: Translate; week: RoutineEditorWeek }): React.JSX.Element {
  const phase = props.week.phase;
  const weekPeriod = isWeekPeriod(props.cycleDays);
  const hint =
    weekPeriod || phase !== 'future'
      ? `coach.clientRoutine.phase.${phase}.hint`
      : 'coach.clientRoutine.phase.future.cycleHint';
  return (
    <Banner
      subtitle={props.t(hint)}
      title={props.t(`coach.clientRoutine.phase.${phase}.${weekPeriod ? 'title' : 'cycleTitle'}`)}
    />
  );
}

export function WeekDayTabs(props: {
  activeId: string;
  onAdd?: () => void;
  onSelect: (id: string) => void;
  t: Translate;
  week: RoutineEditorWeek;
}): React.JSX.Element {
  const { t } = props;
  const withOptions = t as unknown as (key: string, options: object) => string;
  return (
    <FolderTabs
      activeId={props.activeId}
      addLabel={t('coach.clientRoutine.day.add.open')}
      ariaLabel={t('coach.routine.dayTabs.aria')}
      onAdd={props.onAdd}
      onSelect={(id) => props.onSelect(id)}
      tabs={props.week.days.map((day, index) => ({
        id: day.id,
        label: day.title,
        number: String(index + 1).padStart(2, '0'),
        sub: withOptions('coach.routine.dayTabs.count', { count: day.exercises.length + day.blocks.length }),
      }))}
      testID="day-tabs"
    />
  );
}

function OlderWeeksDrawer(props: {
  cycleDays: number;
  onClose: () => void;
  onPick: (weekId: string) => void;
  response: RoutineEditorResponse;
  t: Translate;
}): React.JSX.Element {
  const format = useFormatDate();
  const weekPeriod = isWeekPeriod(props.cycleDays);
  const name = weekPeriod ? 'coach.clientRoutine.week' : 'coach.clientRoutine.cycle';
  return (
    <Modal
      closeLabel={props.t('common.close')}
      onClose={props.onClose}
      title={props.t(weekPeriod ? 'coach.clientRoutine.older.title' : 'coach.clientRoutine.older.cycleTitle')}
      visible
    >
      <View style={styles.drawer}>
        {weekPeriod ? null : (
          <Text style={styles.size}>{props.t('coach.clientRoutine.cycleSize', { count: props.cycleDays })}</Text>
        )}
        {props.response.olderWeeks.map((week) => (
          <Button
            key={week.id}
            label={`${props.t(name, { n: week.weekIndex })} · ${format(week.startsOn)}`}
            onPress={() => props.onPick(week.id)}
            variant="secondary"
          />
        ))}
      </View>
    </Modal>
  );
}

export function WeekBar(props: {
  canEdit: boolean;
  cycleDays: number;
  draft?: WeekDraft;
  drafts: Record<string, WeekDraft>;
  isEditing: boolean;
  onDiscardEdit: () => void;
  onOpenCommand: () => void;
  onOpenFeedback: () => void;
  onOpenOlder: () => void;
  onRequestSave: () => void;
  onSelect: (id: string) => void;
  onStartEdit: () => void;
  response: RoutineEditorResponse;
  selected: string;
  t: Translate;
}): React.JSX.Element {
  const { t } = props;
  const items = useMemo(
    () =>
      props.response.weeks.map((week) => {
        const base = t(isWeekPeriod(props.cycleDays) ? 'coach.clientRoutine.week' : 'coach.clientRoutine.cycle', {
          n: week.weekIndex,
        });
        return { id: week.id, label: hasWeekDraftChanges(props.drafts[week.id]) ? `${base} •` : base };
      }),
    [props.cycleDays, props.drafts, props.response.weeks, t],
  );
  const pendingCount = useMemo(
    () => (props.draft ? buildWeekDraftSummary(props.draft, t as never).length : 0),
    [props.draft, t],
  );
  const withCount = t as unknown as (key: string, opts: object) => string;
  return (
    <View style={styles.bar}>
      <View style={styles.chips}>
        <FilterChips activeId={props.selected} items={items} onSelect={props.onSelect} />
        {isWeekPeriod(props.cycleDays) ? null : (
          <Text style={styles.size}>{t('coach.clientRoutine.cycleSize', { count: props.cycleDays })}</Text>
        )}
      </View>
      <View style={styles.actions}>
        {props.isEditing ? (
          <>
            <Badge
              label={
                pendingCount > 0
                  ? withCount('coach.clientRoutine.edit.pending', { count: pendingCount })
                  : t('coach.clientRoutine.edit.editing')
              }
              tone="info"
            />
            <Button
              label={t('coach.clientRoutine.edit.discard')}
              onPress={props.onDiscardEdit}
              size="sm"
              variant="secondary"
            />
            <Button
              disabled={pendingCount === 0}
              label={t('coach.clientRoutine.edit.save')}
              onPress={props.onRequestSave}
              size="sm"
            />
          </>
        ) : (
          <>
            {props.canEdit ? (
              <Button label={t('coach.clientRoutine.edit.start')} onPress={props.onStartEdit} size="sm" />
            ) : null}
            <Button
              label={t('coach.clientRoutine.command.open')}
              onPress={props.onOpenCommand}
              size="sm"
              variant="secondary"
            />
          </>
        )}
        <Button label={t('coach.clientFeedback.open')} onPress={props.onOpenFeedback} size="sm" variant="secondary" />
        {props.response.olderWeeks.length > 0 ? (
          <Button
            label={withCount(
              isWeekPeriod(props.cycleDays) ? 'coach.clientRoutine.older.open' : 'coach.clientRoutine.older.cycleOpen',
              { count: props.response.olderWeeks.length },
            )}
            onPress={props.onOpenOlder}
            size="sm"
            variant="secondary"
          />
        ) : null}
      </View>
    </View>
  );
}

export function ScreenModals(props: {
  clientId: string;
  command: boolean;
  cycleDays: number;
  drafts: DraftsController;
  drawer: boolean;
  feedback: boolean;
  onCloseCommand: () => void;
  onCloseDrawer: () => void;
  onCloseFeedback: () => void;
  onPickOlder: (id: string) => void;
  onSaved: () => void;
  response: RoutineEditorResponse;
  t: Translate;
}): React.JSX.Element {
  const { drafts, t } = props;
  return (
    <>
      {props.feedback ? (
        <ClientFeedbackModal
          clientId={props.clientId}
          cycleDays={props.cycleDays}
          onClose={props.onCloseFeedback}
          weeks={props.response.weeks}
        />
      ) : null}
      {props.command ? (
        <ProgressionCommandModal clientId={props.clientId} onClose={props.onCloseCommand} response={props.response} />
      ) : null}
      {props.drawer ? (
        <OlderWeeksDrawer
          cycleDays={props.cycleDays}
          onClose={props.onCloseDrawer}
          onPick={props.onPickOlder}
          response={props.response}
          t={t}
        />
      ) : null}
      <WeekConfirmModal
        errorMessage={drafts.saveError}
        loading={drafts.saving}
        onCancel={drafts.closeConfirm}
        onConfirm={async () => {
          if (!drafts.confirmWeekId) return;
          const ok = await drafts.confirmSave(drafts.confirmWeekId);
          if (ok) props.onSaved();
        }}
        summary={drafts.confirmSummary}
        t={t as never}
        visible={Boolean(drafts.confirmWeekId)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  actions: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  bar: { gap: space.md },
  chips: { maxWidth: '100%', width: '100%' },
  drawer: { gap: space.sm },
  size: { color: colors.textMuted, fontSize: fontSize.xs },
});
