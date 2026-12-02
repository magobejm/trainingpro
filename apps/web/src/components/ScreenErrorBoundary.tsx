import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { Button, colors, fontSize, space } from '@trainerpro/ui';

export type ScreenErrorBoundaryProps = {
  children: React.ReactNode;
  message?: string;
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
  resetKey: string;
  retryLabel?: string;
  title?: string;
};

type ScreenErrorBoundaryState = {
  hasError: boolean;
};

export class ScreenErrorBoundary extends React.Component<ScreenErrorBoundaryProps, ScreenErrorBoundaryState> {
  state: ScreenErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ScreenErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    this.props.onError?.(error, errorInfo);
  }

  componentDidUpdate(prevProps: ScreenErrorBoundaryProps): void {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  private readonly handleRetry = () => {
    this.setState({ hasError: false });
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }
    return (
      <ScreenErrorFallback
        message={this.props.message}
        onRetry={this.handleRetry}
        retryLabel={this.props.retryLabel}
        title={this.props.title}
      />
    );
  }
}

function ScreenErrorFallback(props: {
  message?: string;
  onRetry: () => void;
  retryLabel?: string;
  title?: string;
}): React.JSX.Element {
  const { t } = useTranslation();
  const title = props.title ?? t('common.screenError.title');
  const message = props.message ?? t('common.screenError.message');
  const retryLabel = props.retryLabel ?? t('common.retry');
  return (
    <View accessibilityLabel={title} accessibilityRole="alert" style={styles.panel}>
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      <Button label={retryLabel} onPress={props.onRetry} style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    marginTop: space.sm,
  },
  message: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    textAlign: 'center',
  },
  panel: {
    alignItems: 'center',
    gap: space.sm,
    justifyContent: 'center',
    padding: space.xxl,
  },
  title: {
    color: colors.text,
    fontSize: fontSize.md,
    fontWeight: '700',
    textAlign: 'center',
  },
});
