import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { CoachPage } from '../../features/coach/CoachUi';
import { OverlayBackHeader } from '../../shell/client/client-shell.primitives';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import { PasswordChangeForm } from './PasswordChangeForm';

export function ChangePasswordScreen(props: { onClose?: () => void }): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  if (props.onClose) {
    return (
      <View style={styles.root}>
        <OverlayBackHeader onClose={props.onClose} title={t('auth.password.title')} />
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps={'handled'}>
          <PasswordChangeForm />
        </ScrollView>
      </View>
    );
  }
  return (
    <CoachPage title={t('auth.password.title')}>
      <PasswordChangeForm />
    </CoachPage>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    root: {
      backgroundColor: t.bgSoft,
      flex: 1,
    },
    scroll: {
      padding: 16,
    },
  });
}
