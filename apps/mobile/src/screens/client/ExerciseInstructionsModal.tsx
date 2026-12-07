import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { useSessionStyles } from '../../theme/sessionStyles';

type ExerciseInstructionsModalProps = {
  emptyKey?: string;
  instructions: null | string;
  title: string;
  visible: boolean;
  onClose: () => void;
};

export function ExerciseInstructionsModal({
  emptyKey = 'mobile.client.exercise.instructionsEmpty',
  instructions,
  title,
  visible,
  onClose,
}: ExerciseInstructionsModalProps): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const sessionStyles = useSessionStyles();
  const text = instructions?.trim() ?? '';

  return (
    <Modal visible={visible} transparent animationType={'fade'} onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(event) => event.stopPropagation()}>
          <Text style={styles.title}>{title}</Text>
          {text ? (
            <ScrollView style={styles.scroll}>
              <Text style={styles.body}>{text}</Text>
            </ScrollView>
          ) : (
            <Text style={styles.empty}>{t(emptyKey)}</Text>
          )}
          <Pressable style={sessionStyles.secondaryBtn} onPress={onClose}>
            <Text style={sessionStyles.secondaryBtnText}>{t('client.wizard.close')}</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function createStyles(t: MobileTheme) {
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
      borderRadius: t.radiusXl,
      gap: 12,
      maxHeight: '80%',
      padding: 24,
      width: '100%',
    },
    title: {
      color: t.textStrong,
      fontSize: 18,
      fontWeight: '800',
    },
    scroll: {
      maxHeight: 320,
    },
    body: {
      color: t.text,
      fontSize: 15,
      lineHeight: 22,
    },
    empty: {
      color: t.textMuted,
      fontSize: 14,
    },
  });
}
