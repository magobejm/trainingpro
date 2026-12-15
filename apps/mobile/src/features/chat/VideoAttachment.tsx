import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';

const videoStyle = { borderRadius: 12, height: 180, marginTop: 6, width: 240 };

export function VideoAttachment(props: { uri: string }): React.JSX.Element {
  if (Platform.OS === 'web') return <UnavailableVideo />;
  return (
    <VideoPlaybackBoundary>
      <PlayableVideo uri={props.uri} />
    </VideoPlaybackBoundary>
  );
}

function PlayableVideo(props: { uri: string }): React.JSX.Element {
  const player = useVideoPlayer(props.uri, (instance) => {
    instance.loop = false;
  });
  const [failed, setFailed] = useState(player.status === 'error');
  useEffect(() => {
    const subscription = player.addListener('statusChange', ({ status }) => {
      if (status === 'error') setFailed(true);
    });
    return () => subscription.remove();
  }, [player]);
  if (failed) return <UnavailableVideo />;
  return <VideoView accessibilityLabel={'video'} nativeControls player={player} style={videoStyle} />;
}

function UnavailableVideo(): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  return <Text style={styles.unavailable}>{t('client.chat.attachment.unavailable')}</Text>;
}

class VideoPlaybackBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  render(): React.ReactNode {
    if (this.state.failed) return <UnavailableVideo />;
    return this.props.children;
  }
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    unavailable: { color: t.textMuted, fontSize: 14, marginTop: 6 },
  });
}
