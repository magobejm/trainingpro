import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { MobileTheme } from './light';
import { useThemedStyles } from './theme';

type ConfirmModalProps = {
  cancelLabel: string;
  confirmLabel: string;
  confirmTone?: 'accent' | 'danger';
  message: string;
  question?: string;
  title: string;
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ConfirmModal(props: ConfirmModalProps): React.JSX.Element | null {
  const styles = useThemedStyles(createConfirmStyles);
  if (!props.visible) return null;
  return (
    <Modal visible transparent animationType={'none'} onRequestClose={props.onCancel}>
      <View style={styles.backdrop}>
        <Pressable
          accessibilityRole="button"
          onPress={props.onCancel}
          style={StyleSheet.absoluteFill}
          testID="confirm-modal-backdrop"
        />
        <View accessibilityViewIsModal role={'dialog'} style={styles.sheet} testID="confirm-modal-sheet">
          <Text style={styles.title}>{props.title}</Text>
          {props.message ? <Text style={styles.message}>{props.message}</Text> : null}
          {props.question ? <Text style={styles.question}>{props.question}</Text> : null}
          <View style={styles.actions}>
            <Pressable style={styles.cancelBtn} onPress={props.onCancel}>
              <Text style={styles.cancelText}>{props.cancelLabel}</Text>
            </Pressable>
            <Pressable
              onPress={props.onConfirm}
              style={[styles.confirmBtn, props.confirmTone === 'danger' ? styles.confirmBtnDanger : null]}
            >
              <Text style={styles.confirmText}>{props.confirmLabel}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function createConfirmStyles(t: MobileTheme) {
  return StyleSheet.create({
    backdrop: {
      alignItems: 'center',
      backgroundColor: t.overlay,
      flex: 1,
      justifyContent: 'center',
      padding: 24,
    },
    sheet: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      gap: 12,
      maxWidth: 420,
      padding: 24,
      width: '100%',
    },
    title: {
      color: t.textStrong,
      fontSize: 18,
      fontWeight: '800',
    },
    message: {
      color: t.accentText,
      fontSize: 15,
      lineHeight: 22,
    },
    question: {
      color: t.textStrong,
      fontSize: 15,
      fontWeight: '800',
      lineHeight: 22,
    },
    actions: {
      flexDirection: 'row',
      gap: 12,
      marginTop: 8,
    },
    cancelBtn: {
      alignItems: 'center',
      backgroundColor: t.accentSoft,
      borderRadius: t.radiusMd,
      flex: 1,
      paddingVertical: 12,
    },
    cancelText: {
      color: t.accentText,
      fontSize: 14,
      fontWeight: '700',
    },
    confirmBtn: {
      alignItems: 'center',
      backgroundColor: t.accent,
      borderRadius: t.radiusMd,
      flex: 1,
      paddingVertical: 12,
    },
    confirmBtnDanger: {
      backgroundColor: t.redBg,
    },
    confirmText: {
      color: t.textOnNavy,
      fontSize: 14,
      fontWeight: '700',
    },
  });
}
