import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge, colors, fontSize, radius, space } from '@trainerpro/ui';
import type { ChatInboxRow } from './chat-inbox-rows';

type Props = {
  onSelect: (clientId: string) => void;
  rows: ChatInboxRow[];
  selectedId: string;
};

export function ChatInboxList(props: Props): React.JSX.Element {
  return (
    <View style={styles.list}>
      {props.rows.map((row) => (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: props.selectedId === row.clientId }}
          key={row.clientId}
          onPress={() => props.onSelect(row.clientId)}
          style={[styles.row, props.selectedId === row.clientId ? styles.selected : null]}
        >
          <ChatClientAvatar avatarUrl={row.avatarUrl} name={row.name} />
          <View style={styles.body}>
            <View style={styles.top}>
              <Text numberOfLines={1} style={[styles.name, row.unread ? styles.unreadName : null]}>
                {row.name}
              </Text>
              {row.timeLabel ? <Text style={styles.time}>{row.timeLabel}</Text> : null}
            </View>
            {row.distinction ? (
              <Text numberOfLines={1} style={styles.distinction}>
                {row.distinction}
              </Text>
            ) : null}
            <Text numberOfLines={1} style={[styles.preview, row.unread ? styles.unreadPreview : null]}>
              {row.lastMessage}
            </Text>
          </View>
          {row.unread ? <Badge label={row.unreadLabel} tone="danger" /> : null}
        </Pressable>
      ))}
    </View>
  );
}

export function ChatClientAvatar(props: { avatarUrl: null | string; name: string }): React.JSX.Element {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (props.avatarUrl && failedUrl !== props.avatarUrl) {
    return (
      <Image
        accessibilityLabel={props.name}
        onError={() => setFailedUrl(props.avatarUrl)}
        source={{ uri: props.avatarUrl }}
        style={styles.photo}
      />
    );
  }
  return (
    <View style={styles.avatar}>
      <Text style={styles.initials}>{initialsOf(props.name)}</Text>
    </View>
  );
}

function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    backgroundColor: colors.chartTealSoft,
    borderRadius: radius.pill,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  body: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  distinction: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
  },
  initials: {
    color: colors.chartTeal,
    fontSize: fontSize.xs,
    fontWeight: '800',
  },
  list: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    width: '100%',
  },
  name: {
    color: colors.text,
    flex: 1,
    fontSize: fontSize.sm,
    fontWeight: '600',
  },
  photo: {
    borderRadius: radius.pill,
    height: 40,
    width: 40,
  },
  preview: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },
  row: {
    alignItems: 'center',
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  selected: {
    backgroundColor: colors.chartTealSoft,
  },
  time: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
  },
  top: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: space.sm,
  },
  unreadName: {
    fontWeight: '800',
  },
  unreadPreview: {
    color: colors.text,
    fontWeight: '700',
  },
});
