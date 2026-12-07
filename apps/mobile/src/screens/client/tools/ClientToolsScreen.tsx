import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { OverlayBackHeader } from '../../../shell/client/client-shell.primitives';
import { AppPreferencesSection } from './AppPreferencesSection';
import { FreeTimerModal } from './FreeTimerModal';
import { RestToolsSection } from './RestToolsSection';
import { useToolsStyles } from './tools.styles';

type Props = {
  onClose: () => void;
};

export function ClientToolsScreen({ onClose }: Props): React.JSX.Element {
  const { t } = useTranslation();
  const ts = useToolsStyles();
  const [timerOpen, setTimerOpen] = useState(false);

  return (
    <View style={ts.root}>
      <OverlayBackHeader onClose={onClose} title={t('mobile.client.more.tools')} />
      <ScrollView contentContainerStyle={ts.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={{ gap: 10 }}>
          <Text style={ts.sectionTitle}>{t('mobile.client.tools.utilitiesSection')}</Text>
          <Pressable
            accessibilityLabel={t('mobile.client.tools.freeTimerTitle')}
            accessibilityRole="button"
            onPress={() => setTimerOpen(true)}
            style={ts.utilityBtn}
          >
            <View style={ts.utilityLeft}>
              <View accessible={false} style={ts.utilityIconBox}>
                <Text style={{ fontSize: 22 }}>{'⏱️'}</Text>
              </View>
              <View style={ts.settingMeta}>
                <Text style={ts.settingLabel}>{t('mobile.client.tools.freeTimerTitle')}</Text>
                <Text style={ts.hint}>{t('mobile.client.tools.freeTimerSubtitle')}</Text>
              </View>
            </View>
            <Text accessible={false} style={ts.utilityChevron}>
              {'›'}
            </Text>
          </Pressable>
        </View>
        <RestToolsSection />
        <AppPreferencesSection />
      </ScrollView>
      <FreeTimerModal onClose={() => setTimerOpen(false)} visible={timerOpen} />
    </View>
  );
}
