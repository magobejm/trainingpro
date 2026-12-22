import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Banner } from '@trainerpro/ui';
import type { ChatPresenceDisplayModel } from '../../data/hooks/useChatPresence';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';

export function resolveChatInterlocutorName(
  interlocutorName: string | undefined,
  peerName: string | null | undefined,
  fallback: string,
): string {
  return interlocutorName?.trim() || peerName?.trim() || fallback;
}

export function EmbeddedChatHeader(props: { name: string; presence: ChatPresenceDisplayModel | null }): React.JSX.Element {
  const styles = useThemedStyles(createChatHeaderStyles);
  return (
    <View style={styles.embeddedHeader}>
      <View style={styles.embeddedAvatar}>
        <Text style={styles.embeddedAvatarIcon}>{'👤'}</Text>
      </View>
      <View style={styles.embeddedCopy}>
        <Text numberOfLines={1} style={styles.embeddedCoachName}>
          {props.name}
        </Text>
        {props.presence ? (
          <View style={styles.presenceRow}>
            {props.presence.isOnline ? <View style={styles.presenceDotLight} /> : null}
            <Text numberOfLines={1} style={styles.embeddedOnline}>
              {props.presence.label}
            </Text>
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
  const styles = useThemedStyles(createChatHeaderStyles);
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

export function createChatHeaderStyles(t: MobileTheme) {
  return StyleSheet.create({
    embeddedAvatar: {
      alignItems: 'center',
      backgroundColor: t.accentSoft,
      borderRadius: t.radiusFull,
      height: 40,
      justifyContent: 'center',
      overflow: 'hidden',
      width: 40,
    },
    embeddedAvatarIcon: { color: t.accentText, fontSize: 20 },
    embeddedCoachName: { color: t.textStrong, fontSize: 16, fontWeight: '800' },
    embeddedCopy: { flex: 1, gap: 2, minWidth: 0 },
    embeddedHeader: {
      alignItems: 'center',
      backgroundColor: t.bgCard,
      borderBottomColor: t.border,
      borderBottomWidth: 1,
      flexDirection: 'row',
      gap: 12,
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    embeddedOnline: { color: t.textMuted, fontSize: 12, fontWeight: '600' },
    headerPresence: { color: t.textMuted, fontSize: 13, fontWeight: '600' },
    presenceDotLight: {
      backgroundColor: t.success,
      borderRadius: t.radiusFull,
      height: 8,
      width: 8,
    },
    presenceRow: { alignItems: 'center', flexDirection: 'row', gap: 6 },
    title: { color: t.textStrong, fontSize: 24, fontWeight: '800' },
    titleBlock: { gap: 4 },
  });
}
