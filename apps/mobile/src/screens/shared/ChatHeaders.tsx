import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Banner } from '@trainerpro/ui';
import type { ChatPresenceDisplayModel } from '../../data/hooks/useChatPresence';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';

export function EmbeddedChatHeader(props: { name: string; presence: ChatPresenceDisplayModel | null }): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.embeddedHeader}>
      <View style={styles.embeddedAvatar}>
        <Text style={{ fontSize: 24 }}>{'👤'}</Text>
      </View>
      <View>
        <Text style={styles.embeddedCoachName}>{props.name}</Text>
        {props.presence ? (
          <View style={styles.presenceRow}>
            {props.presence.isOnline ? <View style={styles.presenceDotOnNavy} /> : null}
            <Text style={styles.embeddedOnline}>{props.presence.label}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

export function ChatHeader(props: {
  presence: ChatPresenceDisplayModel | null;
  retentionTitle: string;
  subtitle: string;
  title: string;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <>
      <View style={styles.titleBlock}>
        <Text style={styles.title}>{props.title}</Text>
        {props.presence ? (
          <View style={styles.presenceRow}>
            {props.presence.isOnline ? <View style={styles.presenceDotLight} /> : null}
            <Text style={styles.headerPresence}>{props.presence.label}</Text>
          </View>
        ) : null}
      </View>
      <Banner subtitle={props.subtitle} title={props.retentionTitle} />
    </>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    embeddedAvatar: {
      alignItems: 'center',
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
      borderRadius: t.radiusFull,
      height: 40,
      justifyContent: 'center',
      overflow: 'hidden',
      width: 40,
    },
    embeddedCoachName: { color: t.textOnNavy, fontSize: 16, fontWeight: '800' },
    embeddedHeader: {
      alignItems: 'center',
      backgroundColor: t.emeraldBg,
      flexDirection: 'row',
      gap: 12,
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    embeddedOnline: { color: t.textOnNavy, fontSize: 12, fontWeight: '500' },
    headerPresence: { color: t.textMuted, fontSize: 13, fontWeight: '600' },
    presenceDotLight: {
      backgroundColor: t.success,
      borderRadius: t.radiusFull,
      height: 8,
      width: 8,
    },
    presenceDotOnNavy: {
      backgroundColor: t.success,
      borderColor: t.textOnNavy,
      borderRadius: t.radiusFull,
      borderWidth: 1,
      height: 8,
      width: 8,
    },
    presenceRow: { alignItems: 'center', flexDirection: 'row', gap: 6 },
    title: { color: t.textStrong, fontSize: 24, fontWeight: '800' },
    titleBlock: { gap: 4 },
  });
}
