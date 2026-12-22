import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useClientShellStyles } from './client-shell.styles';
import type { MoreMenuId } from './client-shell.constants';
import { HealthConnectRow } from '../../health/HealthConnectRow';
import { WearablesSection } from '../../health/WearablesSection';
import { useLogout } from '../../data/hooks/useAuthMutations';
import { CoachButton } from '../../features/coach/CoachUi';

type MoreScreenProps = {
  onNavigate: (id: MoreMenuId) => void;
};

type MoreItem = { emoji: string; id: MoreMenuId; labelKey: string };

export const MORE_SECTIONS: {
  id: 'training' | 'health' | 'account';
  items: MoreItem[];
  labelKey: string;
}[] = [
  {
    id: 'training',
    labelKey: 'mobile.client.more.training',
    items: [
      { emoji: '📅', id: 'calendar', labelKey: 'mobile.client.more.calendar' },
      { emoji: '📋', id: 'planning', labelKey: 'mobile.client.more.planning' },
      { emoji: '🎬', id: 'library', labelKey: 'mobile.client.more.library' },
      { emoji: '📊', id: 'volume', labelKey: 'mobile.client.more.volume' },
    ],
  },
  {
    id: 'health',
    labelKey: 'mobile.client.more.health',
    items: [
      { emoji: '📐', id: 'measures', labelKey: 'mobile.client.more.measures' },
      { emoji: '🏃', id: 'physicalTests', labelKey: 'mobile.client.more.physicalTests' },
      { emoji: '⚠️', id: 'incidents', labelKey: 'mobile.client.more.incidents' },
    ],
  },
  {
    id: 'account',
    labelKey: 'mobile.client.more.account',
    items: [
      { emoji: '🛠️', id: 'tools', labelKey: 'mobile.client.more.tools' },
      { emoji: '🔒', id: 'password', labelKey: 'auth.password.title' },
      { emoji: '❔', id: 'help', labelKey: 'mobile.guide.helpTitle' },
      { emoji: '📖', id: 'glossary', labelKey: 'mobile.client.more.glossary' },
      { emoji: '📝', id: 'notes', labelKey: 'mobile.client.more.notes' },
    ],
  },
];

export const MORE_ITEMS: MoreItem[] = MORE_SECTIONS.flatMap((section) => section.items);

function MoreMenuRow(props: { item: MoreItem; onNavigate: (id: MoreMenuId) => void }): React.JSX.Element {
  const { t } = useTranslation();
  const s = useClientShellStyles();
  return (
    <Pressable
      accessibilityLabel={t(props.item.labelKey)}
      accessibilityRole="button"
      onPress={() => props.onNavigate(props.item.id)}
      style={({ pressed }) => [s.moreItem, pressed && { opacity: 0.9 }]}
    >
      <View style={s.moreItemLeft}>
        <View accessible={false} style={s.moreItemIcon}>
          <Text style={{ fontSize: 22 }}>{props.item.emoji}</Text>
        </View>
        <Text style={s.moreItemLabel}>{t(props.item.labelKey)}</Text>
      </View>
      <Text accessible={false} style={s.moreChevron}>
        {'›'}
      </Text>
    </Pressable>
  );
}

export function MoreScreen(props: MoreScreenProps): React.JSX.Element {
  const { t } = useTranslation();
  const s = useClientShellStyles();
  const logout = useLogout();
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 100 }}>
      <View style={s.moreHeader}>
        <Text style={s.moreHeaderTitle}>{t('mobile.client.more.title')}</Text>
        <Text style={s.moreHeaderSub}>{t('mobile.client.more.subtitle')}</Text>
      </View>
      <View style={s.moreList}>
        {MORE_SECTIONS.map((section) => (
          <React.Fragment key={section.id}>
            <Text style={s.sectionLabel}>{t(section.labelKey)}</Text>
            {section.items.map((item) => (
              <MoreMenuRow item={item} key={item.id} onNavigate={props.onNavigate} />
            ))}
            {section.id === 'health' ? (
              <>
                <HealthConnectRow />
                <WearablesSection />
              </>
            ) : null}
          </React.Fragment>
        ))}
        <CoachButton danger label={t('mobile.shell.logout')} onPress={logout} />
      </View>
    </ScrollView>
  );
}
