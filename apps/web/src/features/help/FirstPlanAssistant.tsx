import React from 'react';
import { Text, View } from 'react-native';
import { Button } from '@trainerpro/ui';
import { useTranslation } from 'react-i18next';
import { useOnboarding } from '../../data/hooks/useOnboarding';
import { onboardingProgress, onboardingSteps } from '../../data/onboarding';
import { useOnboardingNavigation } from '../../components/useOnboardingNavigation';
import { useHelpPanelStore } from './help-panel.store';
import { helpStyles } from './HelpArticle';

export function FirstPlanAssistant() {
  const { t } = useTranslation();
  const query = useOnboarding();
  const openStep = useOnboardingNavigation(useHelpPanelStore.getState().close);
  const data = query.data;
  const next = data ? onboardingSteps.find((step) => !data.steps[step]) : undefined;
  return (
    <View style={helpStyles.stack}>
      <Text style={helpStyles.heading}>{t('help.firstPlan')}</Text>
      {query.isLoading ? <Text>{t('common.loading')}</Text> : null}
      {query.isError ? <Button label={t('common.retry')} onPress={() => void query.refetch()} /> : null}
      {data ? (
        <>
          <Text style={helpStyles.text}>{t('coach.onboarding.progress', onboardingProgress(data.steps))}</Text>
          {onboardingSteps.map((step) => (
            <Text key={step} style={helpStyles.text}>
              {`${data.steps[step] ? '✓' : '○'} ${t(`coach.onboarding.steps.${step}`)}`}
            </Text>
          ))}
          {next ? (
            <>
              <Text style={helpStyles.text}>{t(`help.assistant.${next}`)}</Text>
              <Button label={t(`coach.onboarding.steps.${next}`)} onPress={() => openStep(next)} />
            </>
          ) : (
            <Text style={helpStyles.text}>{t('coach.onboarding.done')}</Text>
          )}
        </>
      ) : null}
      <Button label={t('help.endAssistant')} variant="secondary" onPress={useHelpPanelStore.getState().reset} />
    </View>
  );
}
