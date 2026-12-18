import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { BlurredImageFrame } from '../../../components/BlurredImageFrame';
import { YouTubeVideoModal } from '../../../components/YouTubeVideoModal';
import { useThemedStyles, type MobileTheme } from '../../../theme/theme';
import { getFullMediaUrl, toYouTubeEmbedUrl, type LibraryMediaCategory } from '../../../utils/library-media.helpers';

const DEFAULT_MEDIA_HEIGHT = 190;
const PLAY_ICON = '▶';

export type ExerciseCardMediaProps = {
  category: LibraryMediaCategory;
  height?: number;
  mediaUrl?: null | string;
  title: string;
  youtubeUrl?: null | string;
};

export function hasPlayableVideo(youtubeUrl?: null | string): boolean {
  return Boolean(youtubeUrl && toYouTubeEmbedUrl(youtubeUrl));
}

export function ExerciseCardMedia(props: ExerciseCardMediaProps): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const [videoOpen, setVideoOpen] = useState(false);
  const height = props.height ?? DEFAULT_MEDIA_HEIGHT;
  const imageUri = getFullMediaUrl(props.category, props.mediaUrl);
  const playable = hasPlayableVideo(props.youtubeUrl);

  if (!playable) {
    return (
      <View style={[styles.frame, { height }]} testID="exercise-card-media-static">
        <BlurredImageFrame imageUri={imageUri} />
        <View style={styles.mutedBadge} testID="exercise-card-media-no-video">
          <Text style={styles.badgeText}>{t('mobile.client.cardView.noVideo')}</Text>
        </View>
      </View>
    );
  }

  return (
    <>
      <Pressable
        accessibilityLabel={t('mobile.client.cardView.watchVideo')}
        accessibilityRole="button"
        onPress={() => setVideoOpen(true)}
        style={[styles.frame, { height }]}
        testID="exercise-card-media-trigger"
      >
        <BlurredImageFrame imageUri={imageUri} />
        <View style={styles.playPill}>
          <Text style={styles.badgeText}>{`${PLAY_ICON} ${t('mobile.client.cardView.watchVideo')}`}</Text>
        </View>
      </Pressable>
      <YouTubeVideoModal
        onClose={() => setVideoOpen(false)}
        title={props.title}
        visible={videoOpen}
        youtubeUrl={props.youtubeUrl ?? null}
      />
    </>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    badgeText: {
      color: t.textOnNavy,
      fontSize: 12,
      fontWeight: '700',
    },
    frame: {
      backgroundColor: t.bgNavy,
      borderRadius: t.radiusXl,
      overflow: 'hidden',
      position: 'relative',
      width: '100%',
    },
    mutedBadge: {
      backgroundColor: t.bgNavy,
      borderRadius: t.radiusFull,
      bottom: 10,
      opacity: 0.85,
      paddingHorizontal: 10,
      paddingVertical: 5,
      position: 'absolute',
      right: 10,
    },
    playPill: {
      backgroundColor: t.accentDark,
      borderRadius: t.radiusFull,
      bottom: 10,
      paddingHorizontal: 12,
      paddingVertical: 6,
      position: 'absolute',
      right: 10,
    },
  });
}
