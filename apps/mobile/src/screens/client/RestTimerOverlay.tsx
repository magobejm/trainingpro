import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useClientPreferencesStore } from '../../store/client-preferences.store';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { CircularCountdown } from './CircularCountdown';

type RestTimerOverlayProps = {
  remaining: number;
  totalSeconds: number;
  visible: boolean;
  onHide: () => void;
  onFinish: () => void;
  onShift: (deltaSeconds: number) => void;
};

export function RestTimerOverlay({
  remaining,
  totalSeconds,
  visible,
  onHide,
  onFinish,
  onShift,
}: RestTimerOverlayProps): React.JSX.Element | null {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const shiftSeconds = useClientPreferencesStore((state) => state.restShiftSeconds);

  if (!visible) return null;

  return (
    <View style={styles.overlay}>
      <View style={styles.card}>
        <Text style={styles.label}>{t('client.today.restTimer')}</Text>
        <CircularCountdown remaining={remaining} size={220} strokeWidth={14} totalSeconds={totalSeconds} />
        <View style={styles.shiftRow}>
          <Pressable onPress={() => onShift(-shiftSeconds)} style={styles.shiftBtn}>
            <Text style={styles.shiftText}>{t('mobile.client.rest.minusSeconds', { seconds: shiftSeconds })}</Text>
          </Pressable>
          <Pressable onPress={() => onShift(shiftSeconds)} style={styles.shiftBtn}>
            <Text style={styles.shiftText}>{t('mobile.client.rest.plusSeconds', { seconds: shiftSeconds })}</Text>
          </Pressable>
        </View>
        <View style={styles.actions}>
          <Pressable style={styles.secondaryBtn} onPress={onHide}>
            <Text style={styles.secondaryText}>{t('mobile.client.rest.hide')}</Text>
          </Pressable>
          <Pressable style={styles.primaryBtn} onPress={onFinish}>
            <Text style={styles.primaryText}>{t('mobile.client.rest.finishEarly')}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    overlay: {
      ...StyleSheet.absoluteFillObject,
      alignItems: 'center',
      backgroundColor: t.overlay,
      justifyContent: 'center',
      padding: 24,
      zIndex: 100,
    },
    card: {
      alignItems: 'center',
      backgroundColor: t.bgCard,
      borderRadius: t.radiusXl,
      gap: 24,
      padding: 32,
      width: '100%',
    },
    label: {
      color: t.accentText,
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 1,
      textTransform: 'uppercase',
    },
    shiftRow: {
      flexDirection: 'row',
      gap: 12,
      width: '100%',
    },
    shiftBtn: {
      alignItems: 'center',
      backgroundColor: t.bgSoft,
      borderRadius: t.radiusMd,
      flex: 1,
      paddingVertical: 12,
    },
    shiftText: {
      color: t.textStrong,
      fontSize: 16,
      fontWeight: '800',
    },
    actions: {
      flexDirection: 'row',
      gap: 12,
      width: '100%',
    },
    secondaryBtn: {
      alignItems: 'center',
      backgroundColor: t.accentSoft,
      borderRadius: t.radiusMd,
      flex: 1,
      paddingVertical: 14,
    },
    secondaryText: {
      color: t.accentText,
      fontSize: 14,
      fontWeight: '700',
    },
    primaryBtn: {
      alignItems: 'center',
      backgroundColor: t.emeraldBg,
      borderRadius: t.radiusMd,
      flex: 1,
      paddingVertical: 14,
    },
    primaryText: {
      color: t.textOnNavy,
      fontSize: 14,
      fontWeight: '700',
    },
  });
}
