import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { TFunction } from 'i18next';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';

export function SetCopyActions(props: {
  lastEnabled: boolean;
  onCopyLast: () => void;
  onCopyTarget: () => void;
  readOnly?: boolean;
  t: TFunction;
  targetEnabled: boolean;
}): React.JSX.Element | null {
  const styles = useThemedStyles(createStyles);
  if (props.readOnly) return null;
  return (
    <View style={styles.row}>
      <CopyChip
        enabled={props.targetEnabled}
        label={props.t('mobile.client.session.copyTarget')}
        onPress={props.onCopyTarget}
      />
      <CopyChip enabled={props.lastEnabled} label={props.t('mobile.client.session.copyLast')} onPress={props.onCopyLast} />
    </View>
  );
}

function CopyChip(props: { enabled: boolean; label: string; onPress: () => void }): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      accessibilityLabel={props.label}
      accessibilityRole={'button'}
      accessibilityState={{ disabled: !props.enabled }}
      disabled={!props.enabled}
      onPress={props.onPress}
      style={[styles.chip, !props.enabled && styles.chipDisabled]}
    >
      <Text style={[styles.chipText, !props.enabled && styles.chipTextDisabled]}>{props.label}</Text>
    </Pressable>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    row: { flexDirection: 'row', gap: 8, marginBottom: 8 },
    chip: {
      backgroundColor: t.accentSoft,
      borderRadius: t.radiusFull,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    chipDisabled: { backgroundColor: t.bgSoft },
    chipText: { color: t.accentText, fontSize: 13, fontWeight: '700' },
    chipTextDisabled: { color: t.textMuted },
  });
}
