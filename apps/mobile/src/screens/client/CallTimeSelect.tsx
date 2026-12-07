import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';
import { callTimeOptions, getCalendarFixedColors } from './calendar-fixed-colors';

type Props = {
  onChange: (time: string) => void;
  value: string;
};

export function CallTimeSelect(props: Props): React.JSX.Element {
  const { isDark } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const fixed = getCalendarFixedColors(isDark);
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Pressable
        accessibilityRole={'button'}
        onPress={() => setOpen((current) => !current)}
        style={[styles.trigger, { backgroundColor: fixed.onCardOverlay }]}
      >
        <Text style={styles.triggerText}>{props.value}</Text>
      </Pressable>
      {open ? <TimeOptions onChange={props.onChange} onClose={() => setOpen(false)} value={props.value} /> : null}
    </View>
  );
}

function TimeOptions(props: Props & { onClose: () => void }): React.JSX.Element {
  const { isDark } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const fixed = getCalendarFixedColors(isDark);
  return (
    <ScrollView nestedScrollEnabled style={styles.list}>
      {callTimeOptions().map((option) => (
        <Pressable
          accessibilityRole={'button'}
          key={option}
          onPress={() => {
            props.onChange(option);
            props.onClose();
          }}
          style={option === props.value ? [styles.option, { backgroundColor: fixed.onCardOverlay }] : styles.option}
        >
          <Text style={styles.optionText}>{option}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const createStyles = (t: MobileTheme) => ({
  list: { maxHeight: 160, marginTop: 6 },
  option: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 6 },
  optionText: { color: t.textOnNavy, fontSize: 14 },
  trigger: { borderRadius: 8, marginTop: 8, paddingHorizontal: 10, paddingVertical: 8 },
  triggerText: { color: t.textOnNavy, fontSize: 14, fontWeight: '700' as const },
});
