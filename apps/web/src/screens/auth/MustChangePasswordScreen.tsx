import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, space } from '@trainerpro/ui';
import { PasswordChangeForm } from './PasswordChangeForm';

export function MustChangePasswordScreen(): React.JSX.Element {
  const { t } = useTranslation();
  return (
    <View style={styles.page}>
      <View style={styles.card}>
        <Text style={styles.lead}>{t('auth.password.required')}</Text>
        <PasswordChangeForm />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    maxWidth: 440,
    padding: space.xl,
    width: '100%',
  },
  lead: {
    color: colors.text,
    fontSize: fontSize.md,
    marginBottom: space.md,
  },
  page: {
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    flex: 1,
    justifyContent: 'center',
    padding: space.lg,
  },
});
