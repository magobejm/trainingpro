import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, colors, space } from '@trainerpro/ui';
import { useTranslation } from 'react-i18next';
import { SHELL_PATHS } from '../../layout/shell-routes';
import type { HelpLocale, HelpTopic } from './help-topics';
import { useHelpNavigation } from './useHelpNavigation';
import { GlossaryTermLink } from './HelpLinks';

export function HelpArticle({
  topic,
  locale,
  onNavigate,
}: {
  topic: HelpTopic;
  locale: HelpLocale;
  onNavigate?: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useHelpNavigation(onNavigate);
  const copy = topic.copy[locale];
  return (
    <View style={helpStyles.stack}>
      <Text accessibilityRole="header" style={helpStyles.heading}>
        {copy.title}
      </Text>
      <Text style={helpStyles.text}>{copy.summary}</Text>
      <Text style={helpStyles.label}>{t('help.needs')}</Text>
      <Text style={helpStyles.text}>{copy.needs}</Text>
      <Text style={helpStyles.label}>{t('help.steps')}</Text>
      {copy.steps.map((step, index) => (
        <Text key={step} style={helpStyles.text}>{`${index + 1}. ${step}`}</Text>
      ))}
      <Text style={helpStyles.label}>{t('help.result')}</Text>
      <Text style={helpStyles.text}>{copy.result}</Text>
      <Button label={t('help.openScreen')} onPress={() => navigate(SHELL_PATHS[topic.routes[0]!])} />
      {topic.terms?.map((term) => (
        <GlossaryTermLink key={term} term={term} />
      ))}
      <Button
        label={t('app.nav.coach.glossary')}
        variant="secondary"
        onPress={() => navigate(SHELL_PATHS['coach.glossary'])}
      />
    </View>
  );
}

export const helpStyles = StyleSheet.create({
  stack: { gap: space.md },
  heading: { color: colors.text, fontSize: 22, fontWeight: '700' },
  label: { color: colors.text, fontSize: 16, fontWeight: '600' },
  text: { color: colors.text, fontSize: 15, lineHeight: 23 },
});
