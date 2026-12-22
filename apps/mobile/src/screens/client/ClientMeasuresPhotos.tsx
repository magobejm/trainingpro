import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { getCurrentLocale } from '../../i18n/locale';
import '../../i18n';
import type { ClientProgressPhoto } from '../../data/hooks/useClientMeQuery';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { groupPhotosByPose, PROGRESS_POSES, type ProgressPose } from './client-measures.helpers';

type Props = { onUpload?: () => void; photos: ClientProgressPhoto[] };
const GROUPS: Array<ProgressPose | 'other'> = [...PROGRESS_POSES, 'other'];

export function MeasuresPhotos(props: Props): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const groups = groupPhotosByPose(props.photos);
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{t('client.measures.photos.title')}</Text>
      {props.photos.length === 0 ? (
        <View style={styles.emptyCard} testID={'measures-photos-empty'}>
          <Text style={styles.empty}>{t('client.measures.photos.empty')}</Text>
          {props.onUpload ? (
            <Pressable accessibilityRole={'button'} onPress={props.onUpload} style={styles.uploadBtn}>
              <Text style={styles.uploadBtnText}>{t('mobile.client.profile.uploadFirstPhoto')}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {GROUPS.map((pose) => (
        <PhotoGroup key={pose} photos={groups[pose]} title={t(`client.measures.photos.pose.${pose}`)} />
      ))}
    </View>
  );
}

function PhotoGroup(props: { photos: ClientProgressPhoto[]; title: string }): React.JSX.Element | null {
  const styles = useThemedStyles(createStyles);
  if (props.photos.length === 0) return null;
  return (
    <View style={styles.group}>
      <Text style={styles.pose}>{props.title}</Text>
      <ScrollView contentContainerStyle={styles.row} horizontal showsHorizontalScrollIndicator={false}>
        {props.photos.map((photo) => (
          <View key={photo.id} style={styles.thumbWrap}>
            <Image source={{ uri: photo.imageUrl }} style={styles.thumb} />
            <Text style={styles.date}>{formatWhen(photo.createdAt)}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(getCurrentLocale(), { day: 'numeric', month: 'short' });
}

const createStyles = (t: MobileTheme) => ({
  date: { color: t.textMuted, fontSize: 11, marginTop: 4, textAlign: 'center' as const },
  empty: { color: t.textMuted, fontSize: 13, textAlign: 'center' as const },
  emptyCard: {
    alignItems: 'center' as const,
    backgroundColor: t.bgCard,
    borderColor: t.border,
    borderRadius: t.radiusMd,
    borderWidth: 1,
    gap: 10,
    marginTop: 8,
    padding: 18,
  },
  group: { marginTop: 12 },
  pose: { color: t.text, fontSize: 13, fontWeight: '700' as const, marginBottom: 6 },
  row: { gap: 10 },
  section: { marginTop: 20, paddingHorizontal: 16 },
  sectionTitle: { color: t.textMuted, fontSize: 12, fontWeight: '700' as const, textTransform: 'uppercase' as const },
  thumb: { borderColor: t.border, borderRadius: t.radiusMd, borderWidth: 1, height: 120, width: 90 },
  thumbWrap: { width: 90 },
  uploadBtn: {
    alignItems: 'center' as const,
    backgroundColor: t.accent,
    borderRadius: t.radiusFull,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  uploadBtnText: { color: t.textOnNavy, fontSize: 13, fontWeight: '700' as const },
});
