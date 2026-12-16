import { useCoachEditor } from './useCoachEditor';
import React, { useState } from 'react';
import type { ClientListResponse, SessionOutcome } from '@trainerpro/shared';
import { Text, View, Pressable, StyleSheet } from 'react-native';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { useTranslation } from 'react-i18next';
import { useCoachQuery } from '../../data/hooks/useCoachData';
import { CalendarEditor } from './CoachCalendarEditor';
import { CoachButton, CoachPage, CoachSelect, CoachStatus, useCoachUi } from './CoachUi';
import { CoachClientPicker } from './CoachClientPicker';
import {
  coachCalendarRange,
  filterCoachCalendarEvents,
  formatCoachDay,
  formatCoachPeriodHeading,
  groupCoachCalendarEventsByDay,
  localCoachDate,
  shiftCoachDate,
  shiftCoachMonth,
  type CoachCalendarMode,
} from './coach-calendar';
import { CoachSessionView } from './CoachProgressScreen';

export { CalendarEditor };

export type CoachCalendarEvent = {
  id: string;
  clientId: string | null;
  clientName?: string;
  type: string;
  date: string;
  title: string | null;
  content: string | null;
  time: string | null;
  callStatus?: string;
  planDayId?: string;
  planDayTitle?: string;
  scheduleId?: string;
  sessionId?: string;
  outcome?: SessionOutcome;
  originDate?: string | null;
  skipReason?: string | null;
  updatedAt?: string;
};
function buildCalendarParams(range: { dateFrom: string; dateTo: string }, filter: string, coachOnly: boolean) {
  return new URLSearchParams({
    dateFrom: range.dateFrom,
    dateTo: range.dateTo,
    ...(filter && !coachOnly ? { clientId: filter } : {}),
    ...(coachOnly ? { coachOnly: 'true' } : {}),
  });
}

export function CoachCalendarScreen({
  clientId,
  onOpen,
}: {
  clientId?: string;
  onOpen: (feature: string, clientId?: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const [date, setDate] = useState(localCoachDate());
  const [mode, setMode] = useState<CoachCalendarMode>('week');
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [filter, setFilter] = useState(clientId ?? '');
  const [coachOnly, setCoachOnly] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const { value: editing, select: setEditing, close: closeEditor } = useCoachEditor<CoachCalendarEvent | 'new'>();
  const range = coachCalendarRange(date, mode);
  const query = useCoachQuery<{ data: CoachCalendarEvent[] }>('/calendar?' + buildCalendarParams(range, filter, coachOnly));
  const clientsQuery = useCoachQuery<ClientListResponse>('/clients');
  const allEvents = query.data?.data ?? [];
  const clientNamesById = new Map(
    (clientsQuery.data?.items ?? []).map((c) => [c.id, `${c.firstName} ${c.lastName}`.trim()]),
  );
  const visibleEvents = filterCoachCalendarEvents(allEvents, {
    listFrom: range.listFrom,
    listTo: range.listTo,
    selectedDay,
  });
  const eventDates = new Set(allEvents.map((event) => event.date.slice(0, 10)));
  if (sessionId) return <CoachSessionView sessionId={sessionId} onBack={() => setSessionId(null)} />;
  if (editing)
    return (
      <CalendarEditor
        key={editing === 'new' ? 'new' : editing.id}
        event={editing === 'new' ? undefined : editing}
        initialDate={selectedDay ?? date}
        clientId={filter}
        onClose={closeEditor}
      />
    );
  const stepPeriod = (dir: -1 | 1) => {
    setDate(mode === 'month' ? shiftCoachMonth(date, dir) : shiftCoachDate(date, dir * 7));
    setSelectedDay(null);
  };
  return (
    <CoachPage title={t('coachWorkspace.calendar')}>
      <CalendarControls
        coachOnly={coachOnly}
        date={date}
        filter={filter}
        language={i18n.language}
        mode={mode}
        onChangeClient={(next) => {
          setFilter(next);
          if (next) setCoachOnly(false);
        }}
        onChangeMode={(next) => {
          setMode(next);
          setSelectedDay(null);
        }}
        onChangeScope={(own) => {
          setCoachOnly(own);
          if (own) setFilter('');
        }}
        onStepPeriod={stepPeriod}
      />
      <CalendarDateGrid
        days={range.days}
        selectedDay={selectedDay}
        today={localCoachDate()}
        eventDates={eventDates}
        onSelectDay={(clicked) => {
          setDate(clicked);
          setSelectedDay((current) => (current === clicked ? null : clicked));
        }}
        language={i18n.language}
      />
      {selectedDay ? (
        <CoachButton
          label={t(mode === 'month' ? 'coachWorkspace.showFullMonth' : 'coachWorkspace.showFullWeek')}
          onPress={() => setSelectedDay(null)}
          variant={'secondary'}
        />
      ) : null}
      <CoachButton label={t('coachWorkspace.newEvent')} onPress={() => setEditing('new')} />
      <CoachStatus query={query} />
      {!query.isLoading && !query.isError ? (
        <CalendarDayGroups
          events={visibleEvents}
          selectedDay={selectedDay}
          clientNamesById={clientNamesById}
          onOpen={onOpen}
          onEdit={setEditing}
          onOpenSession={setSessionId}
        />
      ) : null}
    </CoachPage>
  );
}

function CalendarControls({
  filter,
  coachOnly,
  mode,
  date,
  language,
  onChangeClient,
  onChangeScope,
  onChangeMode,
  onStepPeriod,
}: {
  filter: string;
  coachOnly: boolean;
  mode: CoachCalendarMode;
  date: string;
  language: string;
  onChangeClient: (id: string) => void;
  onChangeScope: (coachOnly: boolean) => void;
  onChangeMode: (mode: CoachCalendarMode) => void;
  onStepPeriod: (dir: -1 | 1) => void;
}) {
  const { t } = useTranslation();
  const ui = useCoachUi();
  return (
    <>
      <CoachClientPicker value={filter} onChange={onChangeClient} optional />
      <CoachSelect
        label={t('coachWorkspace.scope')}
        value={coachOnly ? 'own' : 'all'}
        onChange={(value) => onChangeScope(value === 'own')}
        options={[
          { value: 'all', label: t('coachWorkspace.all') },
          { value: 'own', label: t('coachWorkspace.ownAgenda') },
        ]}
      />
      <CoachSelect
        label={t('coachWorkspace.view')}
        value={mode}
        onChange={(next) => onChangeMode(next === 'month' ? 'month' : 'week')}
        options={['week', 'month'].map((value) => ({ value, label: t('coachWorkspace.' + value) }))}
      />
      <View style={ui.row}>
        <CoachButton label={'‹'} onPress={() => onStepPeriod(-1)} />
        <Text style={ui.text}>{formatCoachPeriodHeading(date, mode, language)}</Text>
        <CoachButton label={'›'} onPress={() => onStepPeriod(1)} />
      </View>
    </>
  );
}

function CalendarDayGroups({
  events,
  selectedDay,
  clientNamesById,
  onOpen,
  onEdit,
  onOpenSession,
}: {
  events: CoachCalendarEvent[];
  selectedDay: string | null;
  clientNamesById: Map<string, string>;
  onOpen: (feature: string, clientId?: string) => void;
  onEdit: (event: CoachCalendarEvent) => void;
  onOpenSession: (id: string) => void;
}) {
  const { t } = useTranslation();
  const ui = useCoachUi();
  const calendarStyles = useThemedStyles(createCalendarStyles);
  if (events.length === 0) {
    return (
      <Text style={ui.muted}>{t(selectedDay ? 'coachWorkspace.calendarDayEmpty' : 'coachWorkspace.calendarEmpty')}</Text>
    );
  }
  const groups = groupCoachCalendarEventsByDay(events);
  return (
    <>
      {groups.map((group) => (
        <View key={group.date} style={calendarStyles.dayGroup}>
          <Text style={ui.label}>{formatCoachDay(group.date)}</Text>
          {group.events.map((event) => (
            <CalendarEventCard
              key={event.id}
              event={event}
              clientNamesById={clientNamesById}
              onOpen={onOpen}
              onEdit={onEdit}
              onOpenSession={onOpenSession}
            />
          ))}
        </View>
      ))}
    </>
  );
}

export function CalendarEventCard({
  event,
  clientNamesById,
  onOpen,
  onEdit,
  onOpenSession,
}: {
  event: CoachCalendarEvent;
  clientNamesById?: Map<string, string>;
  onOpen: (feature: string, clientId?: string) => void;
  onEdit: (event: CoachCalendarEvent) => void;
  onOpenSession: (id: string) => void;
}) {
  const { t } = useTranslation();
  const ui = useCoachUi();
  const calendarStyles = useThemedStyles(createCalendarStyles);
  const title = event.title?.trim() || event.planDayTitle?.trim() || t('coachWorkspace.event.' + event.type);
  const clientLabel =
    event.clientName?.trim() ||
    (event.clientId ? clientNamesById?.get(event.clientId) : '') ||
    (event.clientId ? '' : t('coachWorkspace.ownAgenda'));
  const metaParts = [
    clientLabel,
    event.callStatus ? t('coachWorkspace.call.' + event.callStatus.toLowerCase()) : '',
    event.outcome ? t('training.outcome.' + event.outcome) : '',
  ].filter(Boolean);
  return (
    <View style={[ui.card, eventTone(event.type, calendarStyles)]}>
      <Text style={ui.label}>
        {t('coachWorkspace.event.' + event.type)}
        {event.time ? ' · ' + event.time : ''}
      </Text>
      <Text style={ui.text}>{title}</Text>
      {metaParts.length > 0 ? <Text style={ui.muted}>{metaParts.join(' · ')}</Text> : null}
      <Text style={ui.muted}>{formatCoachDay(event.date)}</Text>
      {event.originDate ? (
        <Text style={ui.muted}>{t('training.originDate') + ': ' + event.originDate.slice(0, 10)}</Text>
      ) : null}
      {event.skipReason ? <Text style={ui.text}>{event.skipReason}</Text> : null}
      {event.content ? <Text style={ui.text}>{event.content}</Text> : null}
      {event.type === 'workout' && event.sessionId ? (
        <CoachButton
          label={t('coachWorkspace.open')}
          onPress={() => {
            if (event.sessionId) onOpenSession(event.sessionId);
          }}
        />
      ) : null}
      {event.type === 'physical_test' ? (
        <CoachButton label={t('coachWorkspace.open')} onPress={() => onOpen('tests', event.clientId ?? undefined)} />
      ) : (
        <CoachButton label={t('coachWorkspace.edit')} onPress={() => onEdit(event)} variant={'secondary'} />
      )}
    </View>
  );
}

function createCalendarStyles(t: MobileTheme) {
  return StyleSheet.create({
    call: { borderLeftWidth: 4, borderLeftColor: t.purple },
    workout: { borderLeftWidth: 4, borderLeftColor: t.accent },
    physical_test: { borderLeftWidth: 4, borderLeftColor: t.emerald },
    reminder: { borderLeftWidth: 4, borderLeftColor: t.orange },
    note: { borderLeftWidth: 4, borderLeftColor: t.indigo },
    grid: { flexDirection: 'row', flexWrap: 'wrap' },
    day: { width: '14.285%', minHeight: 56, alignItems: 'center', justifyContent: 'center', borderRadius: t.radiusSm },
    today: { borderWidth: 1, borderColor: t.accent },
    selected: { backgroundColor: t.accent },
    selectedText: { color: t.textOnNavy, fontWeight: '700' },
    dot: { width: 5, height: 5, borderRadius: 99, backgroundColor: t.accent, marginTop: 2 },
    dotSelected: { backgroundColor: t.textOnNavy },
    dotSpacer: { height: 7 },
    dayGroup: { gap: 8 },
  });
}
function eventTone(type: string, styles: ReturnType<typeof createCalendarStyles>) {
  return styles[type as 'call' | 'workout' | 'physical_test' | 'reminder' | 'note'] ?? styles.note;
}

function CalendarDateGrid({
  days,
  selectedDay,
  today,
  eventDates,
  onSelectDay,
  language,
}: {
  days: string[];
  selectedDay: string | null;
  today: string;
  eventDates: Set<string>;
  onSelectDay: (date: string) => void;
  language: string;
}) {
  const ui = useCoachUi();
  const calendarStyles = useThemedStyles(createCalendarStyles);
  return (
    <View style={calendarStyles.grid}>
      {days.map((value) => {
        const selected = value === selectedDay;
        const hasEvent = eventDates.has(value);
        return (
          <Pressable
            key={value}
            accessibilityRole={'button'}
            accessibilityLabel={value}
            accessibilityState={{ selected }}
            onPress={() => onSelectDay(value)}
            style={[calendarStyles.day, value === today && calendarStyles.today, selected && calendarStyles.selected]}
          >
            <Text style={selected ? calendarStyles.selectedText : ui.text}>
              {new Date(value + 'T12:00:00').toLocaleDateString(language, { weekday: 'short' })}
            </Text>
            <Text style={selected ? calendarStyles.selectedText : ui.text}>{Number(value.slice(-2))}</Text>
            {hasEvent ? (
              <View style={[calendarStyles.dot, selected && calendarStyles.dotSelected]} />
            ) : (
              <View style={calendarStyles.dotSpacer} />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
