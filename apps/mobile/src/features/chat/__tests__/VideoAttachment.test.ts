import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { VideoAttachment } from '../VideoAttachment';

jest.mock('react-native', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  return {
    Platform: { OS: 'web' },
    StyleSheet: { create: (styles: unknown) => styles },
    Text: ({ children }: { children?: React.ReactNode }) => react.createElement('span', null, children),
  };
});

jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

jest.mock('../../../theme/theme', () => ({
  useThemedStyles: (create: (theme: { textMuted: string }) => unknown) => create({ textMuted: '#999' }),
}));

jest.mock('expo-video', () => ({
  useVideoPlayer: () => {
    throw new Error('SharedObject');
  },
  VideoView: () => null,
}));

it('shows an unavailable label on web instead of opening the native player', () => {
  const markup = renderToStaticMarkup(React.createElement(VideoAttachment, { uri: 'https://example.com/clip.mp4' }));
  expect(markup).toContain('client.chat.attachment.unavailable');
});
