import { colors, fontSize, radius, space } from '@trainerpro/ui';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { CalendarEventData } from './calendar-screen.types';
import { callStatusLabelKey } from './calendar-fixed-colors';
import { workoutStatusLines } from './calendar-workout-label';

type TFunc = (key: string, options?: Record<string, unknown>) => string;

export type AgendaDay = { dateStr: string; events: CalendarEventData[] };

/** Agrupa los eventos por día (ordenados) y por hora dentro del día. */
export function groupAgendaDays(events: CalendarEventData[]): AgendaDay[] {
  const byDay = new Map<string, CalendarEventData[]>();
  for (const event of events) {
    const date = event.date instanceof Date ? event.date : new Date(event.date);
    const key = date.toISOString().slice(0, 10);
    byDay.set(key, [...(byDay.get(key) ?? []), event]);
  }
  return [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateStr, dayEvents]) => ({
      dateStr,
      events: [...dayEvents].sort((a, b) => (a.time ?? '99:99').localeCompare(b.time ?? '99:99')),
    }));
}

export function agendaEventLabel(event: CalendarEventData, t: TFunc): string {
  const statusKey = callStatusLabelKey(event.callStatus);
  return (
    (statusKey ? t(statusKey) : null) ??
    event.title ??
    event.planDayTitle ??
    (event.type === 'reminder' ? event.content : null) ??
    '—'
  );
}

function dayHeading(dateStr: string, language: string): string {
  return new Date(`${dateStr}T12:00:00Z`).toLocaleDateString(language, {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
    weekday: 'long',
  });
}

type Props = {
  events: CalendarEventData[];
  language: string;
  onDayClick: (dateStr: string) => void;
  t: TFunc;
};

export function CalendarAgenda({ events, language, onDayClick, t }: Props): React.JSX.Element {
  const days = groupAgendaDays(events);
  if (days.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>{t('coach.calendar.agenda.empty')}</Text>
      </View>
    );
  }
  return (
    <ScrollView contentContainerStyle={styles.page}>
      {days.map((day) => (
        <View key={day.dateStr} style={styles.day}>
          <Pressable accessibilityRole="button" onPress={() => onDayClick(day.dateStr)}>
            <Text style={styles.heading}>{dayHeading(day.dateStr, language)}</Text>
          </Pressable>
          {day.events.map((event) => (
            <Pressable accessibilityRole="button" key={event.id} onPress={() => onDayClick(day.dateStr)} style={styles.row}>
              <Text style={styles.time}>{event.time ?? t('coach.calendar.agenda.allDay')}</Text>
              <View style={styles.body}>
                <Text style={styles.client}>{event.clientName ?? t('coach.calendar.agenda.mine')}</Text>
                <Text style={styles.label}>{agendaEventLabel(event, t)}</Text>
                {workoutStatusLines(event, t, language).map((line) => (
                  <Text key={line} style={styles.status}>
                    {line}
                  </Text>
                ))}
              </View>
            </Pressable>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: 2 },
  client: { color: colors.text, fontSize: fontSize.sm, fontWeight: '700' },
  day: { gap: space.sm },
  empty: { alignItems: 'center', padding: space.xl },
  emptyText: { color: colors.textMuted, fontSize: fontSize.sm },
  heading: { color: colors.text, fontSize: fontSize.md, fontWeight: '800', textTransform: 'capitalize' },
  label: { color: colors.textMuted, fontSize: fontSize.sm },
  status: { color: colors.text, fontSize: fontSize.sm, fontWeight: '700' },
  page: { gap: space.lg, padding: space.xl },
  row: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: space.md,
    padding: space.md,
  },
  time: { color: colors.textMuted, fontSize: fontSize.sm, fontWeight: '700', minWidth: 56 },
});
