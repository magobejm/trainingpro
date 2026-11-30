import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Button, Card, TextField, space } from '@trainerpro/ui';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { useHelpPanelStore } from '../../features/help/help-panel.store';
import { findHelpTopic, helpLocale, searchHelpTopics } from '../../features/help/help-topics';
import { HelpArticle, helpStyles } from '../../features/help/HelpArticle';

export function HelpCenterScreen() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const locale = helpLocale(i18n.language);
  const topic = findHelpTopic(params.get('topic'));
  const select = (id?: string) =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (id) next.set('topic', id);
      else next.delete('topic');
      return next;
    });
  const matches = searchHelpTopics(search, locale);
  return (
    <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg }}>
      <Text accessibilityRole="header" style={helpStyles.heading}>
        {t('app.nav.coach.help')}
      </Text>
      <Button label={t('help.firstPlan')} onPress={useHelpPanelStore.getState().startAssistant} />
      {topic ? (
        <>
          <Button variant="secondary" label={t('help.allGuides')} onPress={() => select()} />
          <Card>
            <HelpArticle topic={topic} locale={locale} />
          </Card>
        </>
      ) : (
        <>
          <TextField label={t('help.search')} value={search} onChangeText={setSearch} />
          {matches.length === 0 ? <Text style={helpStyles.text}>{t('help.noResults')}</Text> : null}
          {matches.map((entry) => (
            <Card key={entry.id}>
              <View style={helpStyles.stack}>
                <Text style={helpStyles.label}>{entry.copy[locale].title}</Text>
                <Text style={helpStyles.text}>{entry.copy[locale].summary}</Text>
                <Button variant="secondary" label={t('help.readGuide')} onPress={() => select(entry.id)} />
              </View>
            </Card>
          ))}
        </>
      )}
    </ScrollView>
  );
}
