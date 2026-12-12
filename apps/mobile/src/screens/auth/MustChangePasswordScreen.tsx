import React from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { PasswordChangeForm } from './PasswordChangeForm';

export function MustChangePasswordScreen(): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.card}>
        <Text style={styles.lead}>{t('auth.password.required')}</Text>
        <PasswordChangeForm />
      </View>
    </ScrollView>
  );
}

function createStyles(theme: MobileTheme) {
  return StyleSheet.create({
    card: {
      backgroundColor: theme.bgCard,
      borderRadius: theme.radiusXl,
      maxWidth: 440,
      padding: 24,
      width: '100%',
    },
    lead: {
      color: theme.textStrong,
      fontSize: 16,
      marginBottom: 16,
    },
    page: {
      alignItems: 'center',
      backgroundColor: theme.bgSoft,
      flexGrow: 1,
      justifyContent: 'center',
      padding: 24,
    },
  });
}
