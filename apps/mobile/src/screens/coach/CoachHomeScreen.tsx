import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ClientListResponse } from '@trainerpro/shared';
import { useCoachQuery } from '../../data/hooks/useCoachData';
import { CalendarEditor, CalendarEventCard, type CoachCalendarEvent } from '../../features/coach/CoachCalendarScreen';
import { countClientsWithOpenIncidents } from '../../features/coach/coach-triage-model';
import { CoachPage, CoachButton, CoachStatus } from '../../features/coach/CoachUi';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { getCurrentLocale } from '../../i18n/locale';
import { useCoachCopy } from './coach-copy';
export function CoachHomeScreen(props: {
  onOpen: (feature: string, clientId?: string) => void;
  onClients: () => void;
  onCreate: () => void;
  onOpenSession: (sessionId: string) => void;
}): React.JSX.Element {
  const c = useCoachCopy();
  const styles = useThemedStyles(createStyles);
  const [editing, setEditing] = useState<CoachCalendarEvent | null>(null);
  const now = new Date();
  const date = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join(
    '-',
  );
  const agenda = useCoachQuery<{ data: CoachCalendarEvent[] }>(
    '/calendar?' + new URLSearchParams({ dateFrom: date, dateTo: date }),
  );
  const clients = useCoachQuery<ClientListResponse>('/clients');
  const incidents =
    useCoachQuery<Array<{ id: string; clientId: string; status: string; description: string }>>('/incidents');
  const open = countClientsWithOpenIncidents(incidents.data ?? []);
  if (editing) {
    return (
      <CalendarEditor
        clientId={editing.clientId ?? undefined}
        event={editing}
        initialDate={editing.date.slice(0, 10)}
        onClose={() => setEditing(null)}
      />
    );
  }
  return (
    <CoachPage title={c('home')}>
      <Text style={styles.title}>{c('today')}</Text>
      <Text style={styles.subtitle}>{now.toLocaleDateString(getCurrentLocale())}</Text>
      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.value}>{clients.data?.items.length ?? '–'}</Text>
          <Text style={styles.subtitle}>{c('clients')}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.value}>{open}</Text>
          <Text style={styles.subtitle}>{c('clientsOpenIncidents')}</Text>
        </View>
      </View>
      <CoachStatus query={clients} />
      <CoachStatus query={incidents} />
      <CoachButton label={c('openIncidents')} onPress={() => props.onOpen('incidents')} />
      <Text style={styles.title}>{c('agendaToday')}</Text>
      <CoachStatus query={agenda} />
      {agenda.data?.data.length === 0 ? <Text style={styles.subtitle}>{c('noEvents')}</Text> : null}
      {agenda.data?.data.map((item) => (
        <CalendarEventCard
          event={item}
          key={item.id}
          onEdit={setEditing}
          onOpen={props.onOpen}
          onOpenSession={props.onOpenSession}
        />
      ))}
      <CoachButton label={c('calendar')} onPress={() => props.onOpen('calendar')} />
      <Text style={styles.title}>{c('quick')}</Text>
      <CoachButton label={c('clients')} onPress={props.onClients} />
      <CoachButton label={c('newClient')} onPress={props.onCreate} />
      <CoachButton label={c('routines')} onPress={() => props.onOpen('routines')} />
      <CoachButton label={c('nutrition')} onPress={() => props.onOpen('nutrition')} />
    </CoachPage>
  );
}
function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    title: { color: t.textStrong, fontSize: 20, fontWeight: '800' },
    subtitle: { color: t.textMuted, fontSize: 14 },
    text: { color: t.text, fontSize: 16 },
    stats: { flexDirection: 'row', gap: 12 },
    stat: {
      flex: 1,
      padding: 20,
      gap: 6,
      borderRadius: t.radiusLg,
      backgroundColor: t.bgCard,
      borderWidth: 1,
      borderColor: t.border,
    },
    value: { color: t.accentText, fontSize: 28, fontWeight: '800' },
    event: { padding: 16, backgroundColor: t.bgCard, borderRadius: t.radiusMd },
  });
}
