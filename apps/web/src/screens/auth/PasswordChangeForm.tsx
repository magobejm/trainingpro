import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { Button, TextField, colors, fontSize, space, useToast } from '@trainerpro/ui';
import {
  PASSWORD_ISSUE_I18N,
  mapLoginError,
  passwordIssueField,
  validateNewPassword,
  type PasswordIssue,
} from '@trainerpro/shared';
import { changeCurrentPassword, readSignedInEmail } from '../../data/auth-service';

export function PasswordChangeForm(): React.JSX.Element {
  const { t } = useTranslation();
  const toast = useToast();
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [email, setEmail] = useState('');
  const [issue, setIssue] = useState<PasswordIssue | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);
  useEffect(() => {
    void readSignedInEmail().then((value) => setEmail(value ?? ''));
  }, []);
  const onSubmit = (): void => {
    if (pending) return;
    const found = validateNewPassword(password, confirmation, { email });
    setIssue(found);
    setError(null);
    setSaved(false);
    if (found) return;
    setPending(true);
    void changeCurrentPassword({ currentPassword, password })
      .then(() => {
        setCurrentPassword('');
        setPassword('');
        setConfirmation('');
        setSaved(true);
        toast.success(t('auth.password.updated'));
      })
      .catch((caught: unknown) => {
        setError(mapLoginError(caught, t) ?? t('auth.password.error'));
      })
      .finally(() => setPending(false));
  };
  const issueText = issue ? t(PASSWORD_ISSUE_I18N[issue]) : null;
  return (
    <View style={styles.form}>
      <Text style={styles.title}>{t('auth.password.title')}</Text>
      <Text style={styles.hint}>{t('auth.password.policy')}</Text>
      <TextField
        label={t('auth.password.current')}
        onChangeText={setCurrentPassword}
        secureTextEntry
        value={currentPassword}
      />
      <TextField
        error={fieldError(issue, 'password', issueText)}
        label={t('auth.reset.password.placeholder')}
        onChangeText={setPassword}
        secureTextEntry
        value={password}
      />
      <TextField
        error={fieldError(issue, 'confirmation', issueText)}
        label={t('auth.reset.confirm.placeholder')}
        onChangeText={setConfirmation}
        onSubmitEditing={onSubmit}
        secureTextEntry
        value={confirmation}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {saved ? <Text style={styles.saved}>{t('auth.password.updated')}</Text> : null}
      <Button label={pending ? t('auth.password.saving') : t('auth.password.submit')} loading={pending} onPress={onSubmit} />
    </View>
  );
}

function fieldError(issue: PasswordIssue | null, field: 'confirmation' | 'password', text: string | null): string | null {
  if (!issue || !text || passwordIssueField(issue) !== field) return null;
  return text;
}

const styles = StyleSheet.create({
  error: {
    color: colors.danger,
    fontSize: fontSize.sm,
  },
  form: {
    gap: space.sm,
  },
  hint: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },
  saved: {
    color: colors.success,
    fontSize: fontSize.sm,
  },
  title: {
    color: colors.text,
    fontSize: fontSize.md,
    fontWeight: '700',
  },
});
