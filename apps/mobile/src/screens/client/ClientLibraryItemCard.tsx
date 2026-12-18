import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { getFullMediaUrl } from '../../utils/library-media.helpers';
import type { LibraryDisplayItem, LibraryTabId } from './client-library.helpers';
import { getItemTypeChip, getLibraryTypeBadge } from './client-library.helpers';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';

type Props = {
  activeTab: LibraryTabId;
  item: LibraryDisplayItem;
  onPress: () => void;
};

function LibraryItemCardBase({ item, activeTab, onPress }: Props): React.JSX.Element {
  const { isDark } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const badge = getLibraryTypeBadge(activeTab, isDark);
  const chip = getItemTypeChip(item);
  const muscles = item.muscleGroups?.map((mg) => mg.label).join(', ');

  const imageUri = item.mediaUrl ? getFullMediaUrl(activeTab, item.mediaUrl) : null;
  return (
    <Pressable onPress={onPress} style={styles.card}>
      {imageUri ? (
        <Image accessibilityLabel={item.name} contentFit={'cover'} source={{ uri: imageUri }} style={styles.thumb} />
      ) : null}
      <View style={styles.main}>
        <Text style={styles.name}>{item.name}</Text>
        {chip ? (
          <View style={[styles.chip, { backgroundColor: badge.bg }]}>
            <Text style={[styles.chipText, { color: badge.text }]}>{chip}</Text>
          </View>
        ) : null}
        {muscles ? <Text style={styles.muscles}>{muscles}</Text> : null}
      </View>
      <Text style={styles.chevron}>{'›'}</Text>
    </Pressable>
  );
}

export const LibraryItemCard = React.memo(LibraryItemCardBase);

const createStyles = (t: MobileTheme) => ({
  card: {
    alignItems: 'center' as const,
    backgroundColor: t.bgCard,
    borderColor: t.border,
    borderRadius: t.radiusMd,
    borderWidth: 1,
    flexDirection: 'row' as const,
    marginBottom: 8,
    marginHorizontal: 16,
    padding: 14,
  },
  chevron: { color: t.textMuted, fontSize: 18 },
  chip: { alignSelf: 'flex-start' as const, borderRadius: 6, marginTop: 4, paddingHorizontal: 8, paddingVertical: 2 },
  chipText: { fontSize: 10, fontWeight: '700' as const, textTransform: 'capitalize' as const },
  main: { flex: 1 },
  muscles: { color: t.textMuted, fontSize: 11, marginTop: 3 },
  name: { color: t.textStrong, fontSize: 15, fontWeight: '700' as const },
  thumb: { borderRadius: t.radiusSm, height: 56, marginRight: 12, width: 56 },
});
