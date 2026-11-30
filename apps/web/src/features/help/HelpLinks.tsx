import React from 'react';
import { Pressable, Text } from 'react-native';
import { Button, colors } from '@trainerpro/ui';
import { useTranslation } from 'react-i18next';
import { glossaryEntry, glossaryLocale } from '@trainerpro/shared';
import { useHelpPanelStore } from './help-panel.store';

export function HelpTopicLink({ topicId }: { topicId: string }) {
  const { t } = useTranslation();
  return (
    <Button variant="ghost" label={t('help.readGuide')} onPress={() => useHelpPanelStore.getState().openGuide(topicId)} />
  );
}

export function GlossaryTermLink({ term, children }: { term: string; children?: React.ReactNode }) {
  const { t, i18n } = useTranslation();
  const entry = glossaryEntry(glossaryLocale(i18n.language), term);
  if (!entry) return <>{children}</>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('help.term')}: ${entry.term}`}
      onPress={() => useHelpPanelStore.getState().openTerm(term)}
    >
      {children ?? <Text style={{ color: colors.primary, textDecorationLine: 'underline' }}>{entry.term}</Text>}
    </Pressable>
  );
}
