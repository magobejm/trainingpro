import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import type { ProgressPose } from './client-measures.helpers';

type Props = { onCapture: (uri: string) => void; pose: ProgressPose };

export function ProgressPhotoCamera(props: Props): React.JSX.Element {
  void props;
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.fill}>
      <Text style={styles.hint}>{t('client.measures.capture.webHint')}</Text>
    </View>
  );
}

const createStyles = (t: MobileTheme) => ({
  fill: { alignItems: 'center' as const, flex: 1, justifyContent: 'center' as const, padding: 24 },
  hint: { color: t.textOnNavy, fontSize: 15, textAlign: 'center' as const },
});
