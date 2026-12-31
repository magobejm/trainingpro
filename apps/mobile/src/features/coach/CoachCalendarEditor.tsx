import React from 'react';
import { useTranslation } from 'react-i18next';
import { createApiClient } from '../../data/api-client';
import { useCoachAuth, useCoachQuery, useCoachWrite } from '../../data/hooks/useCoachData';
import { useCoachDraft } from '../../data/hooks/useCoachDraft';
import { CoachClientPicker } from './CoachClientPicker';
import { CoachButton, CoachConflict, CoachField, CoachPage, CoachSelect, CoachStatus, confirmCoachDelete } from './CoachUi';
import type { CoachCalendarEvent } from './CoachCalendarScreen';
import { calendarEditorTitleKey } from './coach-calendar-editor-title';
import { isCoachDate } from './coach-calendar';
import { stableDraftValue } from '../../data/coach-draft-policy';
import { useCoachSaveGuard } from './useCoachSaveGuard';

type EventDraft = {
  type: string;
  date: string;
  title: string;
  content: string;
  time: string;
  clientId: string;
  planDayId: string;
};
type PlanDay = { id: string; title: string; dayIndex: number };

export function CalendarEditor({
  event,
  initialDate,
  clientId,
  onClose,
}: {
  event?: CoachCalendarEvent;
  initialDate: string;
  clientId?: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const write = useCoachWrite();
  const auth = useCoachAuth();
  const guard = useCoachSaveGuard();
  const draft = useCoachDraft<EventDraft>(
    'calendar:' + (event?.id ?? 'new:' + clientId),
    {
      type: event?.type ?? 'note',
      date: event?.date.slice(0, 10) ?? initialDate,
      title: event?.title ?? '',
      content: event?.content ?? '',
      time: event?.time ?? '09:00',
      clientId: event?.clientId ?? clientId ?? '',
      planDayId: event?.planDayId ?? '',
    },
    event ? stableDraftValue(event) : undefined,
  );
  const value = draft.value;
  const client = useCoachQuery<{ trainingPlanId?: string | null }>(value.clientId ? '/clients/' + value.clientId : null);
  const routine = useCoachQuery<{ days: PlanDay[] }>(
    client.data?.trainingPlanId ? '/plans/templates/routines/' + client.data.trainingPlanId : null,
  );
  const set = (key: keyof EventDraft, next: string) => draft.setValue((old) => ({ ...old, [key]: next }));
  const persist = async () => {
    if (draft.conflict || !draft.ready) return;
    if (!event && value.type === 'call')
      await write.mutateAsync({
        path: '/calls/proposals',
        body: { clientId: value.clientId, date: value.date, time: value.time },
      });
    else
      await write.mutateAsync({
        path: '/calendar' + (event ? '/' + event.id : ''),
        method: event ? 'PATCH' : 'POST',
        body: event
          ? { title: value.title, content: value.content, date: value.date, time: value.time }
          : { ...value, clientId: value.clientId || undefined, planDayId: value.planDayId || undefined },
      });
    await draft.clear();
    onClose();
  };
  const save = () =>
    event
      ? guard.run(
          event,
          async () => {
            const params = new URLSearchParams({ dateFrom: event.date.slice(0, 10), dateTo: event.date.slice(0, 10) });
            const latest = await createApiClient(auth).get<{ data: CoachCalendarEvent[] }>('/calendar?' + params);
            return latest.data.find((item) => item.id === event.id);
          },
          persist,
        )
      : persist();
  const valid =
    validCoachEvent(value) &&
    (event || value.type !== 'workout' || (routine.data?.days ?? []).some((day) => day.id === value.planDayId));
  return (
    <CoachPage title={t(calendarEditorTitleKey(Boolean(event)))} onBack={onClose}>
      <CoachConflict conflict={draft.conflict || guard.conflict} onDiscard={() => void draft.clear().then(onClose)} />
      <CalendarTypeField event={event} value={value.type} onChange={(next) => set('type', next)} />
      {!event ? (
        <CoachClientPicker
          value={value.clientId}
          onChange={(next) => draft.setValue((old) => ({ ...old, clientId: next, planDayId: '' }))}
          optional
          emptyLabel={t('coachWorkspace.unassignedClient')}
        />
      ) : null}
      <CalendarTextFields value={value} set={set} />
      {value.type === 'workout' && !event ? (
        <CalendarRoutineField query={routine} value={value.planDayId} onChange={(next) => set('planDayId', next)} />
      ) : null}
      <CoachButton
        label={t('coachWorkspace.save')}
        onPress={() => void save().catch(() => undefined)}
        disabled={!valid || !draft.ready || draft.conflict || guard.conflict}
        loading={write.isPending || guard.busy}
      />
      {event ? (
        <CoachButton
          label={t('coachWorkspace.delete')}
          onPress={() => removeCalendarEvent(event, write, onClose, t)}
          disabled={write.isPending}
          danger
        />
      ) : null}
    </CoachPage>
  );
}

function CalendarTextFields({ value, set }: { value: EventDraft; set: (key: keyof EventDraft, next: string) => void }) {
  const { t } = useTranslation();
  return (
    <>
      {(['date', 'time', 'title', 'content'] as const).map((field) => (
        <CoachField
          key={field}
          label={t('coachWorkspace.' + field)}
          value={value[field]}
          onChange={(next) => set(field, next)}
          multiline={field === 'content'}
        />
      ))}
    </>
  );
}

function validCoachEvent(value: EventDraft) {
  return (
    isCoachDate(value.date) &&
    /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value.time) &&
    (value.type !== 'call' || !!value.clientId) &&
    (value.type !== 'workout' || !!value.planDayId)
  );
}

function removeCalendarEvent(
  event: CoachCalendarEvent,
  write: ReturnType<typeof useCoachWrite>,
  onClose: () => void,
  t: ReturnType<typeof useTranslation>['t'],
) {
  return confirmCoachDelete(
    event.title ?? t('coachWorkspace.event'),
    () => {
      const request = { path: '/calendar/' + event.id, method: 'DELETE' as const };
      void write
        .mutateAsync(request)
        .then(onClose)
        .catch(() => undefined);
    },
    t,
  );
}

function CalendarTypeField({
  event,
  value,
  onChange,
}: {
  event?: CoachCalendarEvent;
  value: string;
  onChange: (value: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <CoachSelect
      label={t('coachWorkspace.type')}
      value={value}
      onChange={onChange}
      options={(event ? [event.type] : ['note', 'reminder', 'workout', 'call']).map((type) => ({
        value: type,
        label: t('coachWorkspace.event.' + type),
      }))}
    />
  );
}

function CalendarRoutineField({
  query,
  value,
  onChange,
}: {
  query: ReturnType<typeof useCoachQuery<{ days: PlanDay[] }>>;
  value: string;
  onChange: (value: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      <CoachStatus query={query} />
      <CoachSelect
        label={t('coachWorkspace.routineDay')}
        value={value}
        onChange={onChange}
        options={(query.data?.days ?? []).map((day) => ({ value: day.id, label: day.title }))}
      />
    </>
  );
}
