import React from 'react';
import { Pressable, ScrollView, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import type { LibraryTabId } from './client-library.helpers';
import { getLibraryTypeBadge, LIBRARY_TABS } from './client-library.helpers';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';

type Props = {
  active: LibraryTabId;
  onSelect: (id: LibraryTabId) => void;
};

export function LibraryTabBar({ active, onSelect }: Props): React.JSX.Element {
  const { t } = useTranslation();
  const { isDark } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <ScrollView
      contentContainerStyle={styles.content}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
    >
      {LIBRARY_TABS.map((tab) => {
        const isActive = tab.id === active;
        const badge = getLibraryTypeBadge(tab.id, isDark);
        return (
          <Pressable
            key={tab.id}
            onPress={() => onSelect(tab.id)}
            style={[styles.tab, isActive && { backgroundColor: badge.bg, borderColor: badge.text }]}
          >
            <Text style={[styles.tabText, isActive && { color: badge.text }]}>{t(tab.labelKey)}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const TAB_ROW_HEIGHT = 44;

const createStyles = (t: MobileTheme) => ({
  content: { alignItems: 'center' as const, gap: 8, paddingHorizontal: 16 },
  scroll: { flexGrow: 0, flexShrink: 0, height: TAB_ROW_HEIGHT, marginBottom: 12 },
  tab: {
    backgroundColor: t.bgCard,
    borderColor: t.border,
    borderRadius: t.radiusFull,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  tabText: { color: t.textMuted, fontSize: 13, fontWeight: '600' as const },
});
