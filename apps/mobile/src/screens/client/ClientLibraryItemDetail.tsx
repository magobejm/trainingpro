import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import { YouTubeVideoModal } from '../../components/YouTubeVideoModal';
import { getFullMediaUrl } from '../../utils/library-media.helpers';
import type { LibraryDisplayItem, LibraryTabId } from './client-library.helpers';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';

type Props = {
  category: LibraryTabId;
  item: LibraryDisplayItem | null;
  onClose: () => void;
};

const MODAL_ANIM = 'slide' as const;

export function LibraryItemDetail({ category, item, onClose }: Props): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const [videoOpen, setVideoOpen] = useState(false);

  const typeLabel = item?.methodType ?? item?.plioType ?? item?.mobilityType ?? item?.isometricType ?? null;
  const bodyText = item?.instructions ?? item?.description ?? null;
  const coachText = item?.coachInstructions?.trim() ?? '';
  const videoUrl = item?.youtubeUrl ?? null;
  const imageUri = item?.mediaUrl ? getFullMediaUrl(category, item.mediaUrl) : null;
  const hasExtra = Boolean(item?.equipment) || Boolean(item?.muscleGroups?.length);

  return (
    <Modal animationType={MODAL_ANIM} onRequestClose={onClose} visible={Boolean(item)}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>{item?.name ?? ''}</Text>
          <Pressable
            accessibilityLabel={t('mobile.a11y.close')}
            accessibilityRole="button"
            onPress={onClose}
            style={styles.closeBtn}
          >
            <Text style={styles.closeBtnText}>{'✕'}</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
          {imageUri ? (
            <Image accessibilityLabel={item?.name} contentFit={'contain'} source={{ uri: imageUri }} style={styles.photo} />
          ) : null}
          {typeLabel ? <Text style={styles.typeChip}>{typeLabel}</Text> : null}

          {hasExtra ? (
            <View style={styles.section}>
              {item?.equipment ? (
                <Text style={styles.fieldRow}>
                  <Text style={styles.fieldLabel}>{t('client.library.fields.equipment')}</Text>
                  {`  ${item.equipment}`}
                </Text>
              ) : null}
              {item?.muscleGroups?.length ? (
                <Text style={styles.fieldRow}>
                  <Text style={styles.fieldLabel}>{t('client.library.fields.muscles')}</Text>
                  {`  ${item.muscleGroups.map((m) => m.label).join(', ')}`}
                </Text>
              ) : null}
            </View>
          ) : null}

          {bodyText ? (
            <View style={styles.section}>
              <Text style={styles.fieldLabel}>{t('client.library.fields.instructions')}</Text>
              <Text style={styles.bodyText}>{bodyText}</Text>
            </View>
          ) : null}

          {coachText ? (
            <View style={styles.section}>
              <Text style={styles.fieldLabel}>{t('client.library.fields.coachInstructions')}</Text>
              <Text style={styles.bodyText}>{coachText}</Text>
            </View>
          ) : null}

          {item?.notes ? (
            <View style={styles.section}>
              <Text style={styles.bodyText}>{item.notes}</Text>
            </View>
          ) : null}

          {videoUrl ? (
            <Pressable onPress={() => setVideoOpen(true)} style={styles.videoBtn}>
              <Text style={styles.videoBtnText}>{t('client.library.detail.viewVideo')}</Text>
            </Pressable>
          ) : null}
        </ScrollView>
      </View>
      <YouTubeVideoModal title={item?.name} visible={videoOpen} youtubeUrl={videoUrl} onClose={() => setVideoOpen(false)} />
    </Modal>
  );
}

const createStyles = (t: MobileTheme) => ({
  body: { padding: 20 },
  bodyText: { color: t.text, fontSize: 14, lineHeight: 21, marginTop: 6 },
  closeBtn: { alignItems: 'center' as const, justifyContent: 'center' as const, minHeight: 44, minWidth: 44 },
  closeBtnText: { color: t.textMuted, fontSize: 20 },
  container: { backgroundColor: t.bgSoft, flex: 1 },
  fieldLabel: {
    color: t.textMuted,
    fontSize: 12,
    fontWeight: '700' as const,
    textTransform: 'uppercase' as const,
  },
  fieldRow: { color: t.textStrong, fontSize: 14, marginBottom: 4 },
  header: {
    alignItems: 'center' as const,
    backgroundColor: t.bgCard,
    borderBottomColor: t.border,
    borderBottomWidth: 1,
    flexDirection: 'row' as const,
    gap: 12,
    justifyContent: 'space-between' as const,
    paddingBottom: 12,
    paddingHorizontal: 16,
    paddingTop: 52,
  },
  photo: {
    backgroundColor: t.bgCard,
    borderRadius: t.radiusMd,
    height: 220,
    marginBottom: 16,
    width: '100%' as const,
  },
  section: { marginBottom: 18 },
  title: { color: t.textStrong, flex: 1, fontSize: 18, fontWeight: '700' as const },
  typeChip: {
    alignSelf: 'flex-start' as const,
    backgroundColor: t.accentSoft,
    borderRadius: t.radiusSm,
    color: t.accentText,
    fontSize: 12,
    fontWeight: '700' as const,
    marginBottom: 16,
    paddingHorizontal: 10,
    paddingVertical: 4,
    textTransform: 'capitalize' as const,
  },
  videoBtn: {
    alignItems: 'center' as const,
    backgroundColor: t.accentSoft,
    borderColor: t.accentText,
    borderRadius: t.radiusMd,
    borderWidth: 1,
    marginTop: 8,
    paddingVertical: 14,
  },
  videoBtnText: { color: t.accentText, fontWeight: '700' as const },
});
