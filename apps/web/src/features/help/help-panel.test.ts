import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, it, vi } from 'vitest';
import { onboardingSteps, type CoachOnboarding } from '../../data/onboarding';
import { FirstPlanAssistant } from './FirstPlanAssistant';
import { useHelpPanelStore } from './help-panel.store';
import { glossaryEntry } from '@trainerpro/shared';
import { helpTopics } from './help-topics';

const mocks = vi.hoisted(() => ({
  data: { hidden: false, steps: { client: false, routine: false, assignment: false, message: false } } as CoachOnboarding,
  buttons: [] as Array<{ label: string; onPress: () => void }>,
  open: vi.fn(),
}));
vi.mock('../../data/hooks/useOnboarding', () => ({ useOnboarding: () => ({ data: mocks.data }) }));
vi.mock('../../components/useOnboardingNavigation', () => ({ useOnboardingNavigation: () => mocks.open }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@trainerpro/ui', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@trainerpro/ui')>();
  return {
    ...actual,
    Button: (props: { label: string; onPress: () => void }) => {
      mocks.buttons.push(props);
      return React.createElement('button', null, props.label);
    },
  };
});
beforeEach(() => {
  vi.clearAllMocks();
  mocks.buttons.length = 0;
  useHelpPanelStore.getState().reset();
});

it.each([0, 1, 2, 3])('offers the next real action with %s completed steps', (count) => {
  mocks.data = {
    hidden: true,
    steps: Object.fromEntries(onboardingSteps.map((step, index) => [step, index < count])) as CoachOnboarding['steps'],
  };
  const html = renderToStaticMarkup(React.createElement(FirstPlanAssistant));
  const next = onboardingSteps[count]!;
  expect(html).toContain(`help.assistant.${next}`);
  expect(mocks.open).not.toHaveBeenCalled();
  mocks.buttons.find((button) => button.label === `coach.onboarding.steps.${next}`)!.onPress();
  expect(mocks.open).toHaveBeenCalledWith(next);
});

it('shows completion only when all four backend steps are complete', () => {
  mocks.data = { hidden: false, steps: { client: true, routine: true, assignment: true, message: true } };
  expect(renderToStaticMarkup(React.createElement(FirstPlanAssistant))).toContain('coach.onboarding.done');
  expect(mocks.open).not.toHaveBeenCalled();
});

it('opens and closes visual help without changing business progress', () => {
  const before = JSON.stringify(mocks.data);
  const panel = useHelpPanelStore.getState();
  panel.openGuide('routines');
  expect(useHelpPanelStore.getState().visible).toBe(true);
  panel.openTerm('rir');
  expect(useHelpPanelStore.getState().termId).toBe('rir');
  panel.startAssistant();
  panel.close();
  expect(useHelpPanelStore.getState()).toMatchObject({ visible: false, mode: 'assistant' });
  panel.reset();
  expect(JSON.stringify(mocks.data)).toBe(before);
});

it('links only to glossary entries available in both languages', () => {
  for (const topic of helpTopics)
    for (const term of topic.terms ?? []) {
      expect(glossaryEntry('es', term)).toBeDefined();
      expect(glossaryEntry('en', term)).toBeDefined();
    }
});
