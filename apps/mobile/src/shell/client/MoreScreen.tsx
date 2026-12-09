import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useClientShellStyles } from './client-shell.styles';
import type { MoreMenuId } from './client-shell.constants';
import { HealthConnectRow } from '../../health/HealthConnectRow';
import { WearablesSection } from '../../health/WearablesSection';
import { useChatPresencePreferenceQuery, useSetChatPresencePreferenceMutation } from '../../data/hooks/useChatPresence';

type MoreScreenProps = {
  onNavigate: (id: MoreMenuId) => void;
};

const MORE_ITEMS: { emoji: string; id: MoreMenuId; labelKey: string }[] = [
  { emoji: '🛠️', id: 'tools', labelKey: 'mobile.client.more.tools' },
  { emoji: '❔', id: 'help', labelKey: 'mobile.guide.helpTitle' },
  { emoji: '📖', id: 'glossary', labelKey: 'mobile.client.more.glossary' },
  { emoji: '⚠️', id: 'incidents', labelKey: 'mobile.client.more.incidents' },
  { emoji: '📝', id: 'notes', labelKey: 'mobile.client.more.notes' },
  { emoji: '📐', id: 'measures', labelKey: 'mobile.client.more.measures' },
  { emoji: '🏃', id: 'physicalTests', labelKey: 'mobile.client.more.physicalTests' },
  { emoji: '📋', id: 'planning', labelKey: 'mobile.client.more.planning' },
  { emoji: '🎬', id: 'library', labelKey: 'mobile.client.more.library' },
  { emoji: '📅', id: 'calendar', labelKey: 'mobile.client.more.calendar' },
  { emoji: '📊', id: 'volume', labelKey: 'mobile.client.more.volume' },
];

export function MoreScreen(props: MoreScreenProps): React.JSX.Element {
  const { t } = useTranslation();
  const s = useClientShellStyles();
  const presenceQuery = useChatPresencePreferenceQuery();
  const presenceMutation = useSetChatPresencePreferenceMutation();
  const showOnlineStatus = presenceQuery.data?.showOnlineStatus ?? true;
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 100 }}>
      <View style={s.moreHeader}>
        <Text style={s.moreHeaderTitle}>{t('mobile.client.more.title')}</Text>
        <Text style={s.moreHeaderSub}>{t('mobile.client.more.subtitle')}</Text>
      </View>
      <View style={s.moreList}>
        {MORE_ITEMS.map((item) => (
          <Pressable
            accessibilityLabel={t(item.labelKey)}
            accessibilityRole="button"
            key={item.id}
            onPress={() => props.onNavigate(item.id)}
            style={({ pressed }) => [s.moreItem, pressed && { opacity: 0.9 }]}
          >
            <View style={s.moreItemLeft}>
              <View accessible={false} style={s.moreItemIcon}>
                <Text style={{ fontSize: 22 }}>{item.emoji}</Text>
              </View>
              <Text style={s.moreItemLabel}>{t(item.labelKey)}</Text>
            </View>
            <Text accessible={false} style={s.moreChevron}>
              {'›'}
            </Text>
          </Pressable>
        ))}
        <HealthConnectRow />
        <WearablesSection />
        <Pressable
          accessibilityLabel={t('chat.presence.privacyToggleLabel')}
          accessibilityRole={'switch'}
          accessibilityState={{ checked: showOnlineStatus }}
          disabled={presenceQuery.isLoading || presenceMutation.isPending}
          onPress={() => presenceMutation.mutate(!showOnlineStatus)}
          style={({ pressed }) => [s.moreItem, pressed && { opacity: 0.9 }]}
        >
          <View style={[s.moreItemLeft, { flex: 1, paddingRight: 12 }]}>
            <View accessible={false} style={s.moreItemIcon}>
              <Text style={{ fontSize: 22 }}>{'🟢'}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.moreItemLabel}>{t('chat.presence.privacyToggleLabel')}</Text>
            </View>
          </View>
          <Text style={[s.moreChevron, { fontSize: 13, fontWeight: '800' }]}>
            {showOnlineStatus ? t('coach.notifications.on') : t('coach.notifications.off')}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
