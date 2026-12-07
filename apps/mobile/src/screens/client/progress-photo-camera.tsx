import React, { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import type { ProgressPose } from './client-measures.helpers';
import { ProgressPhotoSilhouette } from './progress-photo-silhouette';

const FACING = 'back' as const;

type Props = { onCapture: (uri: string) => void; pose: ProgressPose };

export function ProgressPhotoCamera(props: Props): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const camera = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  if (!permission?.granted) return <PermissionPrompt onRequest={() => void requestPermission()} t={t} />;
  return (
    <View style={styles.fill}>
      <CameraView facing={FACING} ref={camera} style={styles.fill} />
      <View pointerEvents={'none'} style={styles.overlay}>
        <ProgressPhotoSilhouette pose={props.pose} />
      </View>
      <Pressable onPress={() => void shoot(camera, props.onCapture)} style={styles.shutter}>
        <Text style={styles.shutterText}>{t('client.measures.capture.shutter')}</Text>
      </Pressable>
    </View>
  );
}

function PermissionPrompt(props: { onRequest: () => void; t: (key: string) => string }): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.fallback}>
      <Text style={styles.permission}>{props.t('client.measures.capture.permission')}</Text>
      <Pressable onPress={props.onRequest} style={styles.permissionBtn}>
        <Text style={styles.permissionBtnText}>{props.t('client.measures.capture.permissionAction')}</Text>
      </Pressable>
    </View>
  );
}

async function shoot(camera: React.RefObject<CameraView | null>, onCapture: (uri: string) => void): Promise<void> {
  const photo = await camera.current?.takePictureAsync({ quality: 0.7 });
  if (photo?.uri) onCapture(photo.uri);
}

const createStyles = (t: MobileTheme) => ({
  fallback: { alignItems: 'center' as const, flex: 1, justifyContent: 'center' as const, padding: 24 },
  fill: { flex: 1 },
  overlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center' as const, justifyContent: 'center' as const },
  permission: { color: t.textOnNavy, fontSize: 15, marginBottom: 16, textAlign: 'center' as const },
  permissionBtn: {
    backgroundColor: t.accent,
    borderRadius: t.radiusFull,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  permissionBtnText: { color: t.textOnNavy, fontWeight: '700' as const },
  shutter: {
    alignSelf: 'center' as const,
    backgroundColor: t.bgCard,
    borderRadius: t.radiusFull,
    bottom: 24,
    paddingHorizontal: 22,
    paddingVertical: 12,
    position: 'absolute' as const,
  },
  shutterText: { color: t.textStrong, fontWeight: '700' as const },
});
