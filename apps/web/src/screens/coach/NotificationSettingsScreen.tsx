import { QueryResult } from '../../components/AsyncStatus';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import '../../i18n';
import {
  useNotificationPreferencesQuery,
  useSetNotificationPreferenceMutation,
  type NotificationPreference,
} from '../../data/hooks/useNotificationPreferences';
import { useChatPresencePreferenceQuery, useSetChatPresencePreferenceMutation } from '../../data/hooks/useChatPresence';
import { Button, Card, SegmentedControl, colors, fontSize, radius, space } from '@trainerpro/ui';
import { NotificationInbox } from './NotificationInbox';

const VARIANT_SECONDARY = 'secondary' as const;
const SIZE_SM = 'sm' as const;
const TAB_INBOX = 'inbox';
const TAB_PREFERENCES = 'preferences';

const TOPIC_KEYS: Array<NotificationPreference['topic']> = [
  'SESSION_COMPLETED',
  'INCIDENT_CRITICAL',
  'CLIENT_INACTIVE_3D',
  'ADHERENCE_LOW_WEEKLY',
  'CLIENT_REMINDER',
];

export function NotificationSettingsScreen(): React.JSX.Element {
  const vm = useNotificationSettingsModel();
  return <NotificationSettingsView {...vm} />;
}

function useNotificationSettingsModel() {
  const { t } = useTranslation();
  const query = useNotificationPreferencesQuery();
  const mutation = useSetNotificationPreferenceMutation();
  const presenceQuery = useChatPresencePreferenceQuery();
  const presenceMutation = useSetChatPresencePreferenceMutation();
  const [tab, setTab] = useState(TAB_INBOX);
  const update = (topic: NotificationPreference['topic'], enabled: boolean) => mutation.mutate({ enabled, topic });
  const togglePresence = (next: boolean) => presenceMutation.mutate(next);
  return { mutation, presenceMutation, presenceQuery, query, setTab, t, tab, togglePresence, update };
}

type ViewModel = ReturnType<typeof useNotificationSettingsModel>;

function NotificationSettingsView(props: ViewModel) {
  return (
    <View style={styles.page}>
      <Text style={styles.title}>{props.t('coach.notifications.title')}</Text>
      <Text style={styles.subtitle}>{props.t('coach.notifications.subtitle')}</Text>
      <SegmentedControl
        accessibilityLabel={props.t('coach.notifications.title')}
        onChange={props.setTab}
        options={[
          { label: props.t('coach.notifications.tab.inbox'), value: TAB_INBOX },
          { label: props.t('coach.notifications.tab.preferences'), value: TAB_PREFERENCES },
        ]}
        value={props.tab}
      />
      {props.tab === TAB_INBOX ? <NotificationInbox /> : <NotificationPreferencesPanel props={props} />}
    </View>
  );
}

function NotificationPreferencesPanel({ props }: { props: ViewModel }) {
  const preferences = props.query.data ?? [];
  return (
    <>
      <QueryResult
        emptyTitle={props.t('coach.notifications.title')}
        error={props.query.error}
        isError={props.query.isError}
        isLoading={props.query.isLoading}
        itemCount={TOPIC_KEYS.length}
        onRetry={() => void props.query.refetch()}
        skeleton={'panel'}
      >
        <View {...{ dataSet: { 'density-list': 'true' } }}>
          <Card style={styles.list}>{renderRows(TOPIC_KEYS, preferences, props)}</Card>
        </View>
      </QueryResult>
      <PresencePrivacySection props={props} />
    </>
  );
}

function PresencePrivacySection({ props }: { props: ViewModel }) {
  const showOnlineStatus = props.presenceQuery.data?.showOnlineStatus ?? true;
  return (
    <Card style={styles.list}>
      <Text style={styles.sectionTitle}>{props.t('chat.presence.privacyTitle')}</Text>
      <View {...{ dataSet: { 'density-row': 'true' } }} style={styles.row}>
        <Text style={styles.rowLabel}>{props.t('chat.presence.privacyToggleLabel')}</Text>
        <Button
          disabled={props.presenceQuery.isLoading || props.presenceMutation.isPending}
          label={readToggleLabel(showOnlineStatus, props.t)}
          loading={props.presenceMutation.isPending}
          onPress={() => props.togglePresence(!showOnlineStatus)}
          size={SIZE_SM}
          style={styles.toggle}
          variant={showOnlineStatus ? undefined : VARIANT_SECONDARY}
        />
      </View>
    </Card>
  );
}

function renderRows(
  topics: Array<NotificationPreference['topic']>,
  preferences: NotificationPreference[],
  props: ViewModel,
) {
  return topics.map((topic) => {
    const enabled = preferences.find((item) => item.topic === topic)?.enabled ?? false;
    return (
      <View {...{ dataSet: { 'density-row': 'true' } }} key={topic} style={styles.row}>
        <Text style={styles.rowLabel}>{labelForTopic(topic, props.t)}</Text>
        <Button
          disabled={props.mutation.isPending}
          label={readToggleLabel(enabled, props.t)}
          loading={props.mutation.isPending && props.mutation.variables?.topic === topic}
          onPress={() => props.update(topic, !enabled)}
          size={SIZE_SM}
          style={styles.toggle}
          variant={enabled ? undefined : VARIANT_SECONDARY}
        />
      </View>
    );
  });
}

function labelForTopic(topic: NotificationPreference['topic'], t: (key: string) => string): string {
  return t(`coach.notifications.topic.${topic.toLowerCase()}`);
}

function readToggleLabel(enabled: boolean, t: (key: string) => string): string {
  return enabled ? t('coach.notifications.on') : t('coach.notifications.off');
}

const styles = StyleSheet.create({
  list: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: space.sm,
    padding: space.md,
  },
  page: {
    backgroundColor: colors.background,
    flex: 1,
    gap: space.md,
    padding: space.lg,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  rowLabel: {
    color: colors.text,
    flex: 1,
    fontSize: fontSize.sm,
    fontWeight: '700',
    paddingRight: space.md,
  },
  sectionTitle: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },
  title: {
    color: colors.text,
    fontSize: fontSize.xxl,
    fontWeight: '800',
  },
  toggle: {
    minWidth: 88,
  },
});
