import { mapLoginError } from '@trainerpro/shared';
import Constants from 'expo-constants';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import '../../i18n';
import logo from '../../../assets/logo.png';
import { warmupApi } from '../../data/api-warmup';
import { useLoginMutation, usePasswordResetMutation } from '../../data/hooks/useAuthMutations';
import { usePasswordRecoveryStore } from '../../store/password-recovery.store';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';
import { isValidEmail, readAppVersion, readResetNotice, type ResetNotice } from './login-form.logic';
import { LoginCaptcha, useLoginCaptcha } from './LoginCaptcha';

const EMAIL_PROPS = {
  autoCapitalize: 'none' as const,
  keyboardType: 'email-address' as const,
};

const ACCESSIBILITY_ROLE_BUTTON = 'button' as const;
const TAPS_HANDLED = 'handled' as const;

export function LoginScreen(): React.JSX.Element {
  const vm = useLoginViewModel();
  return <LoginCard {...vm} />;
}

function useLoginViewModel() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [recoveryArmed, setRecoveryArmed] = useState(false);
  const loginMutation = useLoginMutation();
  const resetMutation = usePasswordResetMutation();
  const captcha = useLoginCaptcha(email, loginMutation.failureCount, recoveryArmed);
  const passwordUpdated = usePasswordRecoveryStore((state) => state.passwordUpdated);
  useEffect(() => {
    void warmupApi();
  }, []);
  const onLogin = (): void => {
    if (captcha.required && !captcha.token) return;
    loginMutation.mutate({ captchaToken: captcha.token, email, password });
  };
  const onForgotPassword = (): void => {
    if (resetMutation.isPending || !isValidEmail(email)) {
      setEmailError(isValidEmail(email) ? null : t('auth.login.email.invalid'));
      return;
    }
    setEmailError(null);
    if (captcha.required && !captcha.token) {
      setRecoveryArmed(true);
      return;
    }
    resetMutation.mutate({ captchaToken: captcha.token ?? '', email: email.trim() });
  };
  const changeEmail = (value: string): void => {
    setEmail(value);
    setEmailError(null);
  };
  const error = mapLoginError(loginMutation.error, t);
  const resetNotice = passwordUpdated
    ? { isError: false, text: t('auth.reset.updated') }
    : readResetNotice(resetMutation, t);
  return {
    t,
    email,
    emailError,
    password,
    error,
    isLoading: loginMutation.isPending,
    onForgotPassword,
    captcha,
    captchaReset: loginMutation.failureCount,
    onLogin,
    resetNotice,
    setEmail: changeEmail,
    setPassword,
  };
}

type LoginCardProps = ReturnType<typeof useLoginViewModel>;

function LoginCard(props: LoginCardProps): React.JSX.Element {
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps={TAPS_HANDLED} style={styles.scroll}>
        <LoginBrand title={props.t('app.title')} />
        <View style={styles.card}>
          <Text style={styles.title}>{props.t('auth.login.title')}</Text>
          <Text style={styles.subtitle}>{props.t('auth.login.subtitle')}</Text>
          <Text style={styles.fieldLabel}>{props.t('auth.login.email.placeholder')}</Text>
          <TextInput
            {...EMAIL_PROPS}
            onChangeText={props.setEmail}
            placeholder={props.t('auth.login.email.placeholder')}
            placeholderTextColor={theme.textMuted}
            style={styles.input}
            value={props.email}
          />
          {props.emailError ? <Text style={styles.error}>{props.emailError}</Text> : null}
          <Text style={styles.fieldLabel}>{props.t('auth.login.password.placeholder')}</Text>
          <TextInput
            onChangeText={props.setPassword}
            placeholder={props.t('auth.login.password.placeholder')}
            placeholderTextColor={theme.textMuted}
            secureTextEntry
            style={styles.input}
            value={props.password}
          />
          {props.captcha.required ? (
            <LoginCaptcha
              key={`${props.captcha.failures}-${props.captchaReset}`}
              onToken={props.captcha.setToken}
              siteKey={props.captcha.siteKey}
            />
          ) : null}
          {props.captcha.required && !props.captcha.siteKey ? (
            <Text style={styles.error}>{props.t('auth.login.captchaRequired')}</Text>
          ) : null}
          {props.error ? <Text style={styles.error}>{props.error}</Text> : null}
          {props.resetNotice ? <ResetNoticeText notice={props.resetNotice} /> : null}
          <Pressable
            accessibilityRole={ACCESSIBILITY_ROLE_BUTTON}
            disabled={props.captcha.required && !props.captcha.token}
            onPress={props.onLogin}
            style={styles.button}
          >
            <SubmitContent isLoading={props.isLoading} label={props.t('auth.login.submit')} />
          </Pressable>
          <Pressable accessibilityRole={ACCESSIBILITY_ROLE_BUTTON} onPress={props.onForgotPassword}>
            <Text style={styles.forgot}>{props.t('auth.login.forgot')}</Text>
          </Pressable>
        </View>
      </ScrollView>
      <LoginVersion />
    </KeyboardAvoidingView>
  );
}

function LoginBrand(props: { title: string }): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.hero}>
      <Image accessibilityLabel={props.title} source={logo} style={styles.logo} />
      <Text style={styles.appName}>{props.title}</Text>
    </View>
  );
}

function LoginVersion(): React.JSX.Element | null {
  const styles = useThemedStyles(createStyles);
  const version = readAppVersion(Constants.expoConfig?.version);
  if (!version) return null;
  return <Text style={styles.version}>{version}</Text>;
}

function ResetNoticeText(props: { notice: ResetNotice }): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return <Text style={props.notice.isError ? styles.error : styles.notice}>{props.notice.text}</Text>;
}

function SubmitContent(props: { isLoading: boolean; label: string }): React.JSX.Element {
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  if (props.isLoading) {
    return <ActivityIndicator color={theme.textOnNavy} />;
  }
  return <Text style={styles.buttonText}>{props.label}</Text>;
}

function createLayoutStyles(t: MobileTheme) {
  return {
    flex: { backgroundColor: t.bgSoft, flex: 1 },
    scroll: { flex: 1 },
    page: {
      alignItems: 'center' as const,
      backgroundColor: t.bgSoft,
      flexGrow: 1,
      justifyContent: 'center' as const,
      padding: 24,
    },
    hero: { alignItems: 'center' as const, marginBottom: 28 },
    logo: { borderRadius: t.radiusMd, height: 72, marginBottom: 12, width: 72 },
    appName: { color: t.textStrong, fontSize: 24, fontWeight: '800' as const },
    version: {
      color: t.textMuted,
      fontSize: 12,
      fontWeight: '600' as const,
      paddingBottom: 20,
      textAlign: 'center' as const,
    },
    card: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      maxWidth: 420,
      padding: 24,
      shadowColor: t.shadow,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
      width: '100%' as const,
    },
  };
}

function createFormStyles(t: MobileTheme) {
  return {
    fieldLabel: {
      color: t.textMuted,
      fontSize: 10,
      fontWeight: '700' as const,
      letterSpacing: 0.5,
      marginBottom: 6,
      textTransform: 'uppercase' as const,
    },
    button: {
      alignItems: 'center' as const,
      backgroundColor: t.accent,
      borderRadius: t.radiusMd,
      height: 48,
      justifyContent: 'center' as const,
      marginTop: 8,
    },
    buttonText: { color: t.textOnNavy, fontSize: 15, fontWeight: '800' as const },
    error: { color: t.error, fontSize: 13, fontWeight: '600' as const, marginBottom: 8, marginTop: 4 },
    forgot: { color: t.accentText, fontSize: 14, fontWeight: '700' as const, marginTop: 16, textAlign: 'center' as const },
    notice: { color: t.textMuted, fontSize: 13, lineHeight: 18, marginBottom: 8 },
    input: {
      backgroundColor: t.bgSoft,
      borderColor: t.border,
      borderRadius: t.radiusSm,
      borderWidth: 1,
      color: t.textStrong,
      fontSize: 15,
      marginBottom: 16,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    subtitle: { color: t.textMuted, fontSize: 14, lineHeight: 20, marginBottom: 20 },
    title: { color: t.textStrong, fontSize: 22, fontWeight: '800' as const, marginBottom: 8 },
  };
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    ...createLayoutStyles(t),
    ...createFormStyles(t),
  });
}
