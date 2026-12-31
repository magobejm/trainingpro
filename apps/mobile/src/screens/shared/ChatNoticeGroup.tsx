import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { formatChatMessageTime, type ChatMessage } from '@trainerpro/shared';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';

export function ChatNoticeGroup(props: { messages: ChatMessage[] }): React.JSX.Element {
  const { i18n, t } = useTranslation();
  const styles = useThemedStyles(createStyles);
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

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    item: {
      borderTopColor: t.border,
      borderTopWidth: 1,
      gap: 4,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    itemText: { color: t.textMuted, fontSize: 13 },
    summary: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: 8,
      justifyContent: 'space-between',
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    summaryText: { color: t.textMuted, flex: 1, fontSize: 13, fontWeight: '700' },
    time: { color: t.textMuted, fontSize: 11 },
    toggle: { color: t.accentText, fontSize: 12, fontWeight: '700' },
    wrap: {
      alignSelf: 'center',
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: 12,
      borderWidth: 1,
      maxWidth: '92%',
      width: '92%',
    },
  });
}
