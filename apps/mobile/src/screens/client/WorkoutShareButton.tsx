import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import type { TFunction } from 'i18next';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { showToast } from '../../shell/client/feedback';

export function WorkoutShareButton(props: { target: React.RefObject<View | null>; t: TFunction }): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  const [busy, setBusy] = useState(false);
  return (
    <Pressable
      accessibilityLabel={props.t('mobile.client.summary.share')}
      accessibilityRole={'button'}
      disabled={busy}
      onPress={() => void shareCard(props.target, props.t, setBusy)}
      style={styles.shareStyle}
    >
      <Text style={styles.shareText}>{props.t('mobile.client.summary.share')}</Text>
    </Pressable>
  );
}

async function shareCard(
  target: React.RefObject<View | null>,
  t: TFunction,
  setBusy: (busy: boolean) => void,
): Promise<void> {
  const view = target.current;
  if (!view) return;
  setBusy(true);
  try {
    const uri = await captureRef(view, { format: 'png', quality: 1 });
    const available = await Sharing.isAvailableAsync();
    if (!available) {
      showToast(t('mobile.client.summary.shareFailed'));
      return;
    }
    await Sharing.shareAsync(uri, { dialogTitle: t('mobile.client.summary.share'), mimeType: 'image/png' });
  } catch {
    showToast(t('mobile.client.summary.shareFailed'));
  } finally {
    setBusy(false);
  }
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    shareStyle: {
      alignItems: 'center',
      backgroundColor: t.bgNavy,
      borderRadius: t.radiusMd,
      marginBottom: 8,
      padding: 14,
    },
    shareText: { color: t.textOnNavy, fontWeight: '700' },
  });
}
