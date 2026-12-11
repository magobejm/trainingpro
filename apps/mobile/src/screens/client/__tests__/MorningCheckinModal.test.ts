import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MorningCheckinModal } from '../MorningCheckinModal';

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('../../../theme/theme', () => ({
  useThemedStyles: (factory: (theme: Record<string, string>) => unknown) => factory({}),
}));
jest.mock('../../../health', () => ({ readSleepHours: jest.fn(async () => 4.5) }));
jest.mock('react-native', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  const element = ({ children }: { children?: React.ReactNode }) => react.createElement('div', null, children);
  return {
    Modal: element,
    Pressable: element,
    ScrollView: element,
    StyleSheet: { create: (styles: unknown) => styles },
    Text: element,
    View: element,
  };
});

it('asks one sentence per topic and starts with no face selected', () => {
  const html = renderToStaticMarkup(
    React.createElement(MorningCheckinModal, {
      isSubmitting: false,
      onSkip: jest.fn(),
      onSubmit: jest.fn(),
      visible: true,
    }),
  );
  expect(html).toContain('mobile.client.checkin.sleepQuestion');
  expect(html).toContain('mobile.client.checkin.motivationQuestion');
  expect(html).toContain('mobile.client.checkin.recoveryQuestion');
  expect(html).toContain('mobile.client.checkin.skip');
  expect(html).not.toContain('/5:');
});
