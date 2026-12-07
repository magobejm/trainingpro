import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';

type ExerciseNotesPanelProps = {
  coachInstructions?: null | string;
  trainerNote?: null | string;
};

export function ExerciseNotesPanel(props: ExerciseNotesPanelProps): React.JSX.Element | null {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const sections = [
    props.coachInstructions?.trim()
      ? { key: 'instructions', label: t('client.notes.exerciseInstructions'), text: props.coachInstructions.trim() }
      : null,
    props.trainerNote?.trim()
      ? { key: 'trainer', label: t('client.notes.trainerNote'), text: props.trainerNote.trim() }
      : null,
  ].filter(Boolean) as Array<{ key: string; label: string; text: string }>;

  if (sections.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      {sections.map((section) => (
        <View key={section.key} style={styles.section}>
          <Text style={styles.label}>{section.label}</Text>
          <Text style={styles.text}>{section.text}</Text>
        </View>
      ))}
    </View>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    container: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusSm,
      borderWidth: 1,
      gap: 10,
      marginBottom: 12,
      padding: 12,
    },
    label: {
      color: t.textMuted,
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.4,
      marginBottom: 4,
      textTransform: 'uppercase',
    },
    section: {
      gap: 2,
    },
    text: {
      color: t.text,
      fontSize: 14,
      lineHeight: 20,
    },
  });
}
