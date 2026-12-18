import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Sentry from '@sentry/react-native';
import i18n from '../i18n';
import { useThemedStyles, type MobileTheme } from '../theme/theme';

type State = { failed: boolean };

/** Evita la pantalla en blanco si un componente lanza durante el render. */
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    Sentry.captureException(error, { contexts: { react: { componentStack: info.componentStack ?? '' } } });
  }

  render(): React.ReactNode {
    if (!this.state.failed) return this.props.children;
    return <ErrorFallback onRetry={() => this.setState({ failed: false })} />;
  }
}

function ErrorFallback(props: { onRetry: () => void }): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{i18n.t('mobile.error.title')}</Text>
      <Pressable accessibilityRole="button" onPress={props.onRetry} style={styles.button}>
        <Text style={styles.label}>{i18n.t('mobile.error.retry')}</Text>
      </Pressable>
    </View>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    button: {
      backgroundColor: t.accent,
      borderRadius: t.radiusMd,
      justifyContent: 'center',
      minHeight: 44,
      paddingHorizontal: 20,
    },
    label: { color: t.textOnNavy, fontWeight: '700' },
    title: { color: t.textStrong, fontSize: 16, fontWeight: '600', textAlign: 'center' },
    wrap: { alignItems: 'center', backgroundColor: t.bgSoft, flex: 1, gap: 16, justifyContent: 'center', padding: 24 },
  });
}
