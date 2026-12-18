import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { useMobileTheme } from '../../theme/theme';
import { useClientShellStyles } from './client-shell.styles';

export function AvatarImage(props: { avatarUrl: null | string; size: number }): React.JSX.Element {
  const { theme } = useMobileTheme();
  const s = useClientShellStyles();
  if (props.avatarUrl) {
    return (
      <Image source={{ uri: props.avatarUrl }} style={{ borderRadius: props.size, height: props.size, width: props.size }} />
    );
  }
  return (
    <View style={[s.avatarPlaceholder, { borderRadius: props.size, height: props.size, width: props.size }]}>
      <Text style={{ color: theme.accentText, fontSize: props.size * 0.4 }}>{'👤'}</Text>
    </View>
  );
}

export function OverlayBackHeader(props: {
  onClose: () => void;
  rightAction?: React.ReactNode;
  title?: string;
}): React.JSX.Element {
  const { t } = useTranslation();
  const s = useClientShellStyles();
  return (
    <View style={s.overlayHeader}>
      <Pressable
        accessibilityLabel={t('mobile.a11y.back')}
        accessibilityRole="button"
        onPress={props.onClose}
        style={s.backBtn}
      >
        <Text style={s.backIcon}>{'←'}</Text>
      </Pressable>
      {props.title ? <Text style={s.overlayTitle}>{props.title}</Text> : null}
      {props.rightAction ? <View style={s.overlayRightAction}>{props.rightAction}</View> : null}
    </View>
  );
}
