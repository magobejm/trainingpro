import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';

export function CoachSectionLabel({ children }: { children: string }): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return <Text style={styles.section}>{children}</Text>;
}

export function CoachNavRow(props: {
  badge?: string;
  onPress: () => void;
  subtitle?: string;
  subtitleNumberOfLines?: number;
  title: string;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={props.onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.info}>
        <Text style={styles.title}>{props.title}</Text>
        {props.subtitle ? (
          <Text ellipsizeMode={'tail'} numberOfLines={props.subtitleNumberOfLines} style={styles.subtitle}>
            {props.subtitle}
          </Text>
        ) : null}
      </View>
      {props.badge ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{props.badge}</Text>
        </View>
      ) : null}
      <Text style={styles.chevron}>{'›'}</Text>
    </Pressable>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    badge: { backgroundColor: t.accentSoft, borderRadius: t.radiusFull, paddingHorizontal: 8, paddingVertical: 4 },
    badgeText: { color: t.accentText, fontSize: 11, fontWeight: '800' },
    chevron: { color: t.accentText, fontSize: 22, fontWeight: '300' },
    info: { flex: 1, gap: 2 },
    pressed: { opacity: 0.85 },
    row: {
      alignItems: 'center',
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      flexDirection: 'row',
      gap: 12,
      paddingHorizontal: 16,
      paddingVertical: 14,
    },
    section: {
      color: t.textMuted,
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 1,
      marginTop: 8,
      textTransform: 'uppercase',
    },
    subtitle: { color: t.textMuted, fontSize: 13, lineHeight: 18 },
    title: { color: t.textStrong, fontSize: 16, fontWeight: '700' },
  });
}
