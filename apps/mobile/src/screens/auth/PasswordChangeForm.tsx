import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { useToast } from '@trainerpro/ui';
import {
  PASSWORD_ISSUE_I18N,
  mapLoginError,
  passwordIssueField,
  validateNewPassword,
  type PasswordIssue,
} from '@trainerpro/shared';
import { changeCurrentPassword, readSignedInEmail } from '../../data/auth-service';
import { CoachButton, CoachField } from '../../features/coach/CoachUi';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';

export function PasswordChangeForm(): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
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
    <View style={styles.card}>
      <Text style={styles.label}>{t('auth.password.title')}</Text>
      <Text style={styles.muted}>{t('auth.password.policy')}</Text>
      <CoachField label={t('auth.password.current')} onChange={setCurrentPassword} secure value={currentPassword} />
      <CoachField label={t('auth.reset.password.placeholder')} onChange={setPassword} secure value={password} />
      {fieldError(issue, 'password', issueText) ? <Text style={styles.error}>{issueText}</Text> : null}
      <CoachField label={t('auth.reset.confirm.placeholder')} onChange={setConfirmation} secure value={confirmation} />
      {fieldError(issue, 'confirmation', issueText) ? <Text style={styles.error}>{issueText}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {saved ? <Text style={styles.muted}>{t('auth.password.updated')}</Text> : null}
      <CoachButton
        label={pending ? t('auth.password.saving') : t('auth.password.submit')}
        loading={pending}
        onPress={onSubmit}
      />
    </View>
  );
}

function fieldError(issue: PasswordIssue | null, field: 'confirmation' | 'password', text: string | null): string | null {
  if (!issue || !text || passwordIssueField(issue) !== field) return null;
  return text;
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    card: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusLg,
      borderWidth: 1,
      gap: 12,
      padding: 16,
    },
    error: { color: t.error, fontSize: 14 },
    label: { color: t.text, fontSize: 14, fontWeight: '600' },
    muted: { color: t.textMuted, fontSize: 14 },
  });
}
