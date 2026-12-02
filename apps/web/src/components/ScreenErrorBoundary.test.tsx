import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ScreenErrorBoundary } from './ScreenErrorBoundary';

const mocks = vi.hoisted(() => ({
  buttons: [] as Array<{ label: string; onPress: () => void }>,
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock('@trainerpro/ui', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@trainerpro/ui')>();
  return {
    ...actual,
    Button: (props: { label: string; onPress: () => void }) => {
      mocks.buttons.push({ label: props.label, onPress: props.onPress });
      return React.createElement('button', { type: 'button' }, props.label);
    },
  };
});

beforeEach(() => {
  mocks.buttons.length = 0;
});

describe('ScreenErrorBoundary', () => {
  it('renders children when no error has occurred', () => {
    const html = renderToStaticMarkup(
      <ScreenErrorBoundary resetKey={'route-a'}>{React.createElement('div', null, 'Screen content')}</ScreenErrorBoundary>,
    );
    expect(html).toContain('Screen content');
    expect(mocks.buttons).toHaveLength(0);
  });

  it('derives error state and notifies onError via componentDidCatch', () => {
    expect(ScreenErrorBoundary.getDerivedStateFromError()).toEqual({ hasError: true });

    const onError = vi.fn();
    const boundary = new ScreenErrorBoundary({
      children: React.createElement('div', null, 'Child'),
      onError,
      resetKey: 'route-a',
    });
    const error = new Error('boom');
    const info = { componentStack: '\n  at BrokenScreen' };
    boundary.componentDidCatch(error, info);
    expect(onError).toHaveBeenCalledWith(error, info);
  });

  it('renders accessible alert fallback and recovers when Retry is pressed', () => {
    const boundary = new ScreenErrorBoundary({
      children: React.createElement('div', null, 'Recovered screen'),
      message: 'Something failed',
      resetKey: 'route-a',
      retryLabel: 'Retry now',
      title: 'Error title',
    });
    boundary.state = { hasError: true };
    boundary.setState = vi.fn((update) => {
      const next = typeof update === 'function' ? update(boundary.state, boundary.props) : update;
      boundary.state = { ...boundary.state, ...next };
    }) as never;

    const fallbackHtml = renderToStaticMarkup(boundary.render() as React.ReactElement);
    expect(fallbackHtml).toContain('role="alert"');
    expect(fallbackHtml).toContain('Error title');
    expect(fallbackHtml).toContain('Something failed');
    expect(fallbackHtml).toContain('Retry now');
    expect(mocks.buttons).toHaveLength(1);

    mocks.buttons[0]!.onPress();
    expect(boundary.setState).toHaveBeenCalledWith({ hasError: false });
    expect(boundary.state.hasError).toBe(false);

    const recoveredHtml = renderToStaticMarkup(boundary.render() as React.ReactElement);
    expect(recoveredHtml).toContain('Recovered screen');
  });

  it('resets error state only when resetKey changes', () => {
    const boundary = new ScreenErrorBoundary({
      children: React.createElement('div', null, 'Screen'),
      resetKey: 'route-b',
    });
    boundary.state = { hasError: true };
    const setState = vi.fn();
    boundary.setState = setState as never;

    boundary.componentDidUpdate({ children: React.createElement('div', null, 'Screen'), resetKey: 'route-b' });
    expect(setState).not.toHaveBeenCalled();

    boundary.componentDidUpdate({ children: React.createElement('div', null, 'Screen'), resetKey: 'route-a' });
    expect(setState).toHaveBeenCalledWith({ hasError: false });
  });
});
