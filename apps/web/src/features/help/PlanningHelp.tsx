import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, space } from '@trainerpro/ui';
import { HelpTopicLink } from './HelpLinks';

export function PlanningHelp({ inline = false, kind }: { inline?: boolean; kind: 'save' | 'assign' | 'replace' }) {
  const { t } = useTranslation();
  const topicId = kind === 'save' ? 'routines' : 'assignment';
  if (inline) {
    return (
      <View style={styles.inlineBox}>
        <Text style={styles.inlineTitle}>{t(`help.planning.${kind}`)}</Text>
        <Text style={styles.inlineBody}>{t(`help.planning.${kind}Body`)}</Text>
        <View style={styles.inlineLinkWrap}>
          <HelpTopicLink topicId={topicId} />
        </View>
      </View>
    );
  }
  return (
    <details style={{ color: colors.textMuted, padding: space.sm }}>
      <summary style={{ cursor: 'pointer' }}>{t(`help.planning.${kind}`)}</summary>
      <p>{t(`help.planning.${kind}Body`)}</p>
      <HelpTopicLink topicId={topicId} />
    </details>
  );
}

const styles = StyleSheet.create({
  inlineBody: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    lineHeight: 18,
  },
  inlineBox: {
    flex: 1,
    gap: space.xs,
    minWidth: 220,
  },
  inlineLinkWrap: {
    alignSelf: 'flex-start',
    marginLeft: -space.sm,
  },
  inlineTitle: {
    color: colors.text,
    fontSize: fontSize.sm,
    fontWeight: '700',
  },
});
