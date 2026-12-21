import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { formatChatMessageTime, type ChatMessage } from '@trainerpro/shared';
import { colors, fontSize, radius, space } from '@trainerpro/ui';

export function ChatNoticeGroup(props: { messages: ChatMessage[] }): React.JSX.Element {
  const { i18n, t } = useTranslation();
  const [open, setOpen] = useState(false);
  const count = props.messages.length;
  return (
    <View style={styles.wrap}>
      <Pressable accessibilityRole="button" onPress={() => setOpen((value) => !value)} style={styles.summary}>
        <Text style={styles.summaryText}>{t('chat.notices.count', { count })}</Text>
        <Text style={styles.toggle}>{t(open ? 'chat.notices.hide' : 'chat.notices.show')}</Text>
      </Pressable>
      {open
        ? props.messages.map((message) => (
            <View key={message.id} style={styles.item}>
              {message.text ? <Text style={styles.itemText}>{message.text}</Text> : null}
              <Text style={styles.time}>{formatChatMessageTime(message.createdAt, i18n.language)}</Text>
            </View>
          ))
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    borderTopColor: colors.border,
    borderTopWidth: 1,
    gap: 4,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  itemText: { color: colors.textMuted, fontSize: fontSize.sm },
  summary: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: space.sm,
    justifyContent: 'space-between',
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  summaryText: { color: colors.textMuted, flex: 1, fontSize: fontSize.sm, fontWeight: '700' },
  time: { color: colors.textMuted, fontSize: 11 },
  toggle: { color: colors.primary, fontSize: fontSize.xs, fontWeight: '700' },
  wrap: {
    alignSelf: 'center',
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    maxWidth: '92%',
    width: '92%',
  },
});
