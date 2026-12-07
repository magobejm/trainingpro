import React from 'react';
import { Text, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';

type Props = {
  label: string;
  value: number;
  onChange: (value: number) => void;
};

export function WellnessScoreRow({ label, onChange, value }: Props): React.JSX.Element {
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.row}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{String(value)}</Text>
      </View>
      <Slider
        maximumTrackTintColor={theme.borderStrong}
        maximumValue={10}
        minimumTrackTintColor={theme.accent}
        minimumValue={1}
        onValueChange={onChange}
        step={1}
        thumbTintColor={theme.accent}
        value={value}
      />
    </View>
  );
}

const createStyles = (t: MobileTheme) => ({
  header: { alignItems: 'center' as const, flexDirection: 'row' as const, justifyContent: 'space-between' as const },
  label: { color: t.textMuted, flex: 1, fontSize: 13, fontWeight: '600' as const, paddingRight: 8 },
  row: { gap: 4 },
  value: { color: t.textStrong, fontSize: 18, fontWeight: '800' as const },
});
