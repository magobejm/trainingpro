import React from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import '../../i18n';
import {
  useNotificationPreferencesQuery,
  useSetNotificationPreferenceMutation,
  type NotificationPreference,
} from '../../data/hooks/useNotificationPreferences';
import { useChatPresencePreferenceQuery, useSetChatPresencePreferenceMutation } from '../../data/hooks/useChatPresence';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';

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
  const update = (topic: NotificationPreference['topic'], enabled: boolean) => mutation.mutate({ enabled, topic });
  const togglePresence = (next: boolean) => presenceMutation.mutate(next);
  return { presenceMutation, presenceQuery, query, t, togglePresence, update };
}

type ViewModel = ReturnType<typeof useNotificationSettingsModel>;

function NotificationSettingsView(props: ViewModel) {
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const denied = useDeniedPushPermission();
  if (props.query.isLoading) {
    return <ActivityIndicator color={theme.accentText} />;
  }
  const preferences = props.query.data ?? [];
  return (
    <View style={styles.page}>
      <Text style={styles.title}>{props.t('coach.notifications.title')}</Text>
      <Text style={styles.subtitle}>{props.t('coach.notifications.subtitle')}</Text>
      {denied ? <PermissionNotice styles={styles} t={props.t} /> : null}
      <View style={styles.list}>{renderRows(TOPIC_KEYS, preferences, props, styles)}</View>
      <PresencePrivacySection props={props} styles={styles} />
    </View>
  );
}

function PresencePrivacySection({ props, styles }: { props: ViewModel; styles: ReturnType<typeof createStyles> }) {
  const enabled = props.presenceQuery.data?.showOnlineStatus ?? true;
  return (
    <View style={styles.list}>
      <Text style={styles.sectionTitle}>{props.t('chat.presence.privacyTitle')}</Text>
      <View style={styles.row}>
        <Text style={styles.rowLabel}>{props.t('chat.presence.privacyToggleLabel')}</Text>
        <Pressable
          accessibilityRole={'switch'}
          accessibilityState={{ checked: enabled }}
          disabled={props.presenceQuery.isLoading || props.presenceMutation.isPending}
          onPress={() => props.togglePresence(!enabled)}
          style={[styles.toggle, enabled ? styles.toggleOn : null]}
        >
          <Text style={[styles.toggleLabel, enabled ? styles.toggleLabelOn : null]}>
            {readToggleLabel(enabled, props.t)}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function PermissionNotice(props: { styles: ReturnType<typeof createStyles>; t: (key: string) => string }) {
  const { styles } = props;
  return (
    <View style={styles.notice}>
      <Text style={styles.noticeText}>{props.t('coach.notifications.permissionDenied')}</Text>
      <Pressable onPress={() => Linking.openSettings()} style={styles.noticeButton}>
        <Text style={styles.noticeButtonLabel}>{props.t('coach.notifications.openSettings')}</Text>
      </Pressable>
    </View>
  );
}

function useDeniedPushPermission(): boolean {
  const [denied, setDenied] = React.useState(false);
  React.useEffect(() => {
    if (Platform.OS === 'web') {
      return;
    }
    void import('expo-notifications')
      .then(async (Notifications) => {
        const current = await Notifications.getPermissionsAsync();
        setDenied(!current.granted && current.canAskAgain === false);
      })
      .catch(() => undefined);
  }, []);
  return denied;
}

function renderRows(
  topics: Array<NotificationPreference['topic']>,
  preferences: NotificationPreference[],
  props: ViewModel,
  styles: ReturnType<typeof createStyles>,
) {
  return topics.map((topic) => {
    const enabled = preferences.find((item) => item.topic === topic)?.enabled ?? false;
    return (
      <View key={topic} style={styles.row}>
        <Text style={styles.rowLabel}>{labelForTopic(topic, props.t)}</Text>
        <Pressable onPress={() => props.update(topic, !enabled)} style={[styles.toggle, enabled ? styles.toggleOn : null]}>
          <Text style={[styles.toggleLabel, enabled ? styles.toggleLabelOn : null]}>
            {readToggleLabel(enabled, props.t)}
          </Text>
        </Pressable>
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

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    list: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: 14,
      borderWidth: 1,
      gap: 8,
      padding: 12,
    },
    page: {
      backgroundColor: t.bgSoft,
      flex: 1,
      gap: 12,
      padding: 18,
    },
    notice: {
      backgroundColor: t.redSoft,
      borderColor: t.error,
      borderRadius: 12,
      borderWidth: 1,
      gap: 8,
      padding: 12,
    },
    noticeButton: {
      alignSelf: 'flex-start',
      backgroundColor: t.accent,
      borderRadius: 999,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    noticeButtonLabel: {
      color: t.textOnNavy,
      fontSize: 12,
      fontWeight: '800',
    },
    noticeText: {
      color: t.error,
      fontSize: 13,
      fontWeight: '700',
    },
    row: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    rowLabel: {
      color: t.text,
      flex: 1,
      fontSize: 13,
      fontWeight: '700',
      paddingRight: 12,
    },
    sectionTitle: {
      color: t.textMuted,
      fontSize: 12,
      fontWeight: '700',
      textTransform: 'uppercase',
    },
    subtitle: {
      color: t.textMuted,
      fontSize: 14,
    },
    title: {
      color: t.textStrong,
      fontSize: 26,
      fontWeight: '800',
    },
    toggle: {
      alignItems: 'center',
      backgroundColor: t.bgSoft,
      borderColor: t.border,
      borderRadius: 999,
      borderWidth: 1,
      minWidth: 88,
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    toggleLabel: {
      color: t.textMuted,
      fontSize: 12,
      fontWeight: '800',
    },
    toggleLabelOn: {
      color: t.success,
    },
    toggleOn: {
      backgroundColor: t.emeraldSoft,
      borderColor: t.emerald,
    },
  });
}
