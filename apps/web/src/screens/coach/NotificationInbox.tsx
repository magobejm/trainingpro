import { QueryResult } from '../../components/AsyncStatus';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigate } from 'react-router';
import { useNotificationEventsQuery, type NotificationEvent } from '../../data/hooks/useNotificationEvents';
import { writeRouteClientId } from '../../layout/list-context';
import { clientPath } from '../../layout/shell-routes';
import { useShellRouter } from '../../layout/useShellRouter';
import { Card, colors, fontSize, radius, space } from '@trainerpro/ui';
import { formatIsoDateInLocale } from './client-profile-format';
import { openTriageChat, openTriageIncident } from './coach-triage-navigation';
import { notificationEventTarget } from './notification-event-target';

export function NotificationInbox(): React.JSX.Element {
  const { i18n, t } = useTranslation();
  const query = useNotificationEventsQuery();
  const events = query.data?.data ?? [];
  const locale = i18n.language || 'es';
  return (
    <QueryResult
      emptyTitle={t('coach.notifications.inboxEmpty')}
      error={query.error}
      isError={query.isError}
      isLoading={query.isLoading}
      itemCount={events.length}
      onRetry={() => void query.refetch()}
      skeleton={'panel'}
    >
      <Card style={styles.list}>
        {events.map((event) => (
          <NotificationInboxRow event={event} key={event.id} locale={locale} t={t} />
        ))}
      </Card>
    </QueryResult>
  );
}

function NotificationInboxRow(props: {
  event: NotificationEvent;
  locale: string;
  t: (key: string) => string;
}): React.JSX.Element {
  const open = useOpenNotificationEvent(props.event);
  const topic = props.t(`coach.notifications.topic.${props.event.topic.toLowerCase()}`);
  const date = formatIsoDateInLocale(props.event.createdAt, props.locale);
  const name = props.event.clientName ?? props.t('coach.notifications.unknownClient');
  return (
    <Pressable accessibilityRole="button" disabled={!open} onPress={open ?? undefined} style={styles.row}>
      <View style={styles.copy}>
        <Text style={styles.rowLabel}>{topic}</Text>
        <Text style={styles.meta}>{name}</Text>
        <Text style={styles.meta}>{date}</Text>
      </View>
      {open ? <Text style={styles.open}>{props.t('coach.notifications.open')}</Text> : null}
    </Pressable>
  );
}

function useOpenNotificationEvent(event: NotificationEvent): (() => void) | null {
  const navigate = useNavigate();
  const { goTo } = useShellRouter('coach');
  const target = notificationEventTarget(event);
  if (!target) {
    return null;
  }
  return () => {
    if (target.kind === 'profile') {
      writeRouteClientId(target.clientId);
      navigate(clientPath(target.clientId, null));
      return;
    }
    if (target.kind === 'chat') {
      openTriageChat(target.clientId, goTo);
      return;
    }
    openTriageIncident(target.clientId, target.incidentId, goTo);
  };
}

const styles = StyleSheet.create({
  copy: {
    flex: 1,
    gap: space.xs,
    paddingRight: space.md,
  },
  list: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: space.sm,
    padding: space.md,
  },
  meta: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
  },
  open: {
    color: colors.primary,
    fontSize: fontSize.sm,
    fontWeight: '700',
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  rowLabel: {
    color: colors.text,
    fontSize: fontSize.sm,
    fontWeight: '700',
  },
});
