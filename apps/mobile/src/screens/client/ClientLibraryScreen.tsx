import React, { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import {
  useClientLibraryCardioQuery,
  useClientLibraryExercisesQuery,
  useClientLibraryIsometricQuery,
  useClientLibraryMobilityQuery,
  useClientLibraryPlioQuery,
  useClientLibrarySportsQuery,
} from '../../data/hooks/useClientLibrary';
import { OverlayBackHeader } from '../../shell/client/client-shell.primitives';
import { filterLibraryItems, type LibraryDisplayItem, type LibraryTabId } from './client-library.helpers';
import { QueryErrorNotice } from './QueryErrorNotice';
import { LibraryItemCard } from './ClientLibraryItemCard';
import { LibraryItemDetail } from './ClientLibraryItemDetail';
import { LibrarySearchBar } from './ClientLibrarySearchBar';
import { LibraryTabBar } from './ClientLibraryTabs';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';
import { useScreenStyles } from '../../theme/sessionStyles';

type Props = { onClose: () => void };

const SPINNER_SIZE = 'large' as const;

function useLibraryTabData(activeTab: LibraryTabId) {
  const exercises = useClientLibraryExercisesQuery(activeTab === 'strength');
  const cardio = useClientLibraryCardioQuery(activeTab === 'cardio');
  const plio = useClientLibraryPlioQuery(activeTab === 'plio');
  const mobility = useClientLibraryMobilityQuery(activeTab === 'mobility');
  const isometric = useClientLibraryIsometricQuery(activeTab === 'isometric');
  const sports = useClientLibrarySportsQuery(activeTab === 'sport');
  type TabData = { data?: unknown[]; isError: boolean; isLoading: boolean; isRefetching: boolean; refetch: () => unknown };
  const map: Record<LibraryTabId, TabData> = {
    cardio,
    isometric,
    mobility,
    plio,
    sport: sports,
    strength: exercises,
  };
  return map[activeTab];
}

export function ClientLibraryScreen({ onClose }: Props): React.JSX.Element {
  const { t } = useTranslation();
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const screenStyles = useScreenStyles();
  const [activeTab, setActiveTab] = useState<LibraryTabId>('strength');
  const [search, setSearch] = useState('');
  const [selectedItem, setSelectedItem] = useState<LibraryDisplayItem | null>(null);

  const { data, isError, isLoading, isRefetching, refetch } = useLibraryTabData(activeTab);
  // Se descarga el catálogo de la pestaña una vez y la búsqueda filtra en el móvil, sin pedir al servidor por tecla.
  const items = useMemo(() => filterLibraryItems((data ?? []) as LibraryDisplayItem[], search), [data, search]);

  return (
    <View style={screenStyles.root}>
      <OverlayBackHeader onClose={onClose} title={t('client.library.title')} />
      <LibrarySearchBar onChange={setSearch} value={search} />
      <LibraryTabBar active={activeTab} onSelect={setActiveTab} />

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={theme.accentText} size={SPINNER_SIZE} />
        </View>
      ) : isError && items.length === 0 ? (
        <View style={styles.center}>
          <QueryErrorNotice onRetry={() => void refetch()} />
        </View>
      ) : items.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyText}>{search ? t('client.library.noResults') : t('client.library.empty')}</Text>
        </View>
      ) : (
        <FlatList
          contentContainerStyle={styles.list}
          data={items}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              colors={[theme.accentText]}
              onRefresh={() => void refetch()}
              refreshing={isRefetching}
              tintColor={theme.accentText}
            />
          }
          renderItem={({ item }) => (
            <LibraryItemCard activeTab={activeTab} item={item} onPress={() => setSelectedItem(item)} />
          )}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          removeClippedSubviews
          showsVerticalScrollIndicator={false}
          windowSize={7}
        />
      )}

      <LibraryItemDetail category={activeTab} item={selectedItem} onClose={() => setSelectedItem(null)} />
    </View>
  );
}

const createStyles = (t: MobileTheme) => ({
  center: { alignItems: 'center' as const, flex: 1, justifyContent: 'center' as const },
  emptyText: { color: t.textMuted, fontSize: 14 },
  list: { paddingBottom: 32 },
});
