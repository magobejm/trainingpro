import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ExerciseCardMedia, hasPlayableVideo } from '../ExerciseCardMedia';

const pressables: Array<{ children?: React.ReactNode; onPress?: () => void; testID?: string }> = [];
const modalProps: Array<{ title?: string; visible: boolean; youtubeUrl: null | string }> = [];
const imageProps: Array<{ imageUri: string }> = [];

jest.mock('react-native', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  const element = ({ children }: { children?: React.ReactNode }) => react.createElement('div', null, children);
  return {
    Pressable: (props: { children?: React.ReactNode; onPress?: () => void; testID?: string }) => {
      pressables.push(props);
      return react.createElement('button', { 'data-testid': props.testID }, props.children);
    },
    StyleSheet: { create: (styles: unknown) => styles },
    Text: element,
    View: ({ children, testID }: { children?: React.ReactNode; testID?: string }) =>
      react.createElement('div', { 'data-testid': testID }, children),
  };
});
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('../../../../theme/theme', () => ({
  useThemedStyles: (factory: (theme: Record<string, unknown>) => unknown) =>
    factory({ accentDark: '#1d4ed8', bgNavy: '#1e3a8a', radiusFull: 999, radiusXl: 24, textOnNavy: '#ffffff' }),
}));
jest.mock('../../../../components/BlurredImageFrame', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  return {
    BlurredImageFrame: (props: { imageUri: string }) => {
      imageProps.push(props);
      return react.createElement('img', { src: props.imageUri });
    },
  };
});
jest.mock('../../../../components/YouTubeVideoModal', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  return {
    YouTubeVideoModal: (props: { title?: string; visible: boolean; youtubeUrl: null | string }) => {
      modalProps.push(props);
      return react.createElement('div', { 'data-visible': String(props.visible) });
    },
  };
});

beforeEach(() => {
  pressables.length = 0;
  modalProps.length = 0;
  imageProps.length = 0;
});

describe('ExerciseCardMedia', () => {
  it('validates playable youtube URLs cleanly', () => {
    expect(hasPlayableVideo('https://youtu.be/abc123')).toBe(true);
    expect(hasPlayableVideo('https://example.com/not-youtube')).toBe(false);
    expect(hasPlayableVideo(null)).toBe(false);
  });

  it('shows image and watch-video trigger when youtubeUrl is valid', () => {
    const html = renderToStaticMarkup(
      React.createElement(ExerciseCardMedia, {
        category: 'strength',
        mediaUrl: '/files/squat.png',
        title: 'Sentadilla',
        youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      }),
    );

    expect(imageProps[0]?.imageUri).toContain('/files/squat.png');
    expect(html).toContain('exercise-card-media-trigger');
    expect(html).toContain('mobile.client.cardView.watchVideo');
    expect(html).not.toContain('mobile.client.cardView.noVideo');
    expect(modalProps[0]).toMatchObject({ title: 'Sentadilla', visible: false });
    expect(pressables).toHaveLength(1);
  });

  it('renders category placeholder and static no-video notice without modal when youtubeUrl is absent', () => {
    const html = renderToStaticMarkup(
      React.createElement(ExerciseCardMedia, {
        category: 'mobility',
        mediaUrl: null,
        title: 'Movilidad',
        youtubeUrl: null,
      }),
    );

    expect(imageProps[0]?.imageUri).toContain('/assets/placeholders/warmup-placeholder.png');
    expect(html).toContain('exercise-card-media-static');
    expect(html).toContain('mobile.client.cardView.noVideo');
    expect(pressables).toHaveLength(0);
    expect(modalProps).toHaveLength(0);
  });
});
