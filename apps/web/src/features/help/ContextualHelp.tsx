import React, { useEffect, useRef } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, colors, space, useBreakpoint, useDialogFocus, focusFirstField } from '@trainerpro/ui';
import { glossaryEntry, glossaryLocale } from '@trainerpro/shared';
import { useTranslation } from 'react-i18next';
import type { ShellRoute } from '../../layout/usePersistentShellRoute';
import { helpLocale, findHelpTopic, helpTopicForRoute } from './help-topics';
import { HelpArticle, helpStyles } from './HelpArticle';
import { FirstPlanAssistant } from './FirstPlanAssistant';
import { useHelpPanelStore } from './help-panel.store';
import { useHelpNavigation } from './useHelpNavigation';

const ANIMATION = 'none' as const;
const DIALOG = 'dialog' as const;

export function ContextualHelp({ route }: { route: ShellRoute }) {
  const { t, i18n } = useTranslation();
  const panel = useHelpPanelStore();
  const currentTopic = helpTopicForRoute(route);
  const topic = findHelpTopic(panel.topicId) ?? currentTopic;
  const compact = useBreakpoint() === 'sm';
  const ref = useRef<View>(null);
  const navigate = useHelpNavigation(panel.close);
  useDialogFocus(panel.visible, ref);
  useEffect(() => {
    if (!panel.visible) return;
    const frame = requestAnimationFrame(() => {
      const node = ref.current as unknown as HTMLElement | null;
      if (node) focusFirstField(node);
    });
    return () => cancelAnimationFrame(frame);
  }, [panel.visible, panel.mode, panel.topicId, panel.termId]);
  useEffect(() => () => useHelpPanelStore.getState().reset(), []);
  const term = panel.termId ? glossaryEntry(glossaryLocale(i18n.language), panel.termId) : null;
  return (
    <>
      {currentTopic || panel.mode === 'assistant' ? (
        <Button
          variant="secondary"
          size="sm"
          label={t(panel.mode === 'assistant' ? 'help.continuePlan' : compact ? 'app.nav.coach.help' : 'help.context')}
          onPress={() => (panel.mode === 'assistant' ? panel.startAssistant() : panel.openGuide(currentTopic!.id))}
        />
      ) : null}
      <Modal transparent visible={panel.visible} animationType={ANIMATION} onRequestClose={panel.close}>
        <View style={styles.overlay}>
          {!compact ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              onPress={panel.close}
              style={styles.backdrop}
              tabIndex={-1}
            />
          ) : null}
          <View ref={ref} role={DIALOG} aria-modal accessibilityViewIsModal style={[styles.panel, compact && styles.full]}>
            <View style={styles.header}>
              <Text style={helpStyles.label}>{t('help.context')}</Text>
              <Button variant="ghost" label={t('common.close')} onPress={panel.close} />
            </View>
            <ScrollView contentContainerStyle={styles.body}>
              {panel.mode === 'assistant' ? (
                <FirstPlanAssistant />
              ) : panel.mode === 'term' && term ? (
                <View style={helpStyles.stack}>
                  <Text style={helpStyles.heading}>{term.term}</Text>
                  <Text style={helpStyles.text}>{term.short}</Text>
                  <Text style={helpStyles.text}>{term.body}</Text>
                  <Button
                    label={t('help.inGlossary')}
                    onPress={() => navigate(`/coach/glossary?term=${encodeURIComponent(term.id)}`)}
                  />
                </View>
              ) : topic ? (
                <>
                  <HelpArticle topic={topic} locale={helpLocale(i18n.language)} onNavigate={panel.close} />
                  <Button
                    variant="secondary"
                    label={t('help.fullGuide')}
                    onPress={() => navigate(`/coach/help?topic=${topic.id}`)}
                  />
                  <Button variant="secondary" label={t('help.firstPlan')} onPress={panel.startAssistant} />
                </>
              ) : null}
              {panel.mode === 'assistant' && currentTopic ? (
                <Button variant="ghost" label={t('help.context')} onPress={() => panel.openGuide(currentTopic.id)} />
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, flexDirection: 'row', backgroundColor: colors.overlay },
  backdrop: { flex: 1 },
  panel: { width: 440, maxWidth: '100%', height: '100%', backgroundColor: colors.surface },
  full: { width: '100%', flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: space.md,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  body: { padding: space.lg, gap: space.lg },
});
