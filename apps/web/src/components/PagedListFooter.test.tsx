import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PagedListFooter } from './PagedListFooter';

const mocks = vi.hoisted(() => ({
  buttons: [] as Array<{ label: string; onPress: () => void; size?: string; variant?: string }>,
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock('@trainerpro/ui', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@trainerpro/ui')>();
  return {
    ...actual,
    Button: (props: { label: string; onPress: () => void; size?: string; variant?: string }) => {
      mocks.buttons.push(props);
      return React.createElement('button', { type: 'button' }, props.label);
    },
  };
});

beforeEach(() => {
  mocks.buttons.length = 0;
});

describe('PagedListFooter', () => {
  it('renders nothing when there are no more pages and nothing is loading or errored', () => {
    const html = renderToStaticMarkup(
      <PagedListFooter hasNextPage={false} isFetchingNextPage={false} isFetchNextPageError={false} onLoadMore={vi.fn()} />,
    );
    expect(html).toBe('');
    expect(mocks.buttons).toHaveLength(0);
  });

  it('renders loading indicator text while fetching next page', () => {
    const html = renderToStaticMarkup(
      <PagedListFooter hasNextPage isFetchingNextPage isFetchNextPageError={false} onLoadMore={vi.fn()} />,
    );
    expect(html).toContain('common.loadingMore');
    expect(mocks.buttons).toHaveLength(0);
  });

  it('renders a retry button when fetching next page fails', () => {
    const onLoadMore = vi.fn();
    const html = renderToStaticMarkup(
      <PagedListFooter hasNextPage isFetchingNextPage={false} isFetchNextPageError onLoadMore={onLoadMore} />,
    );
    expect(html).toContain('common.retry');
    expect(mocks.buttons).toHaveLength(1);
    expect(mocks.buttons[0]).toMatchObject({ label: 'common.retry', size: 'sm', variant: 'secondary' });
    mocks.buttons[0]!.onPress();
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('renders a secondary Load more button when more pages are available', () => {
    const onLoadMore = vi.fn();
    const html = renderToStaticMarkup(
      <PagedListFooter hasNextPage isFetchingNextPage={false} isFetchNextPageError={false} onLoadMore={onLoadMore} />,
    );
    expect(html).toContain('common.loadMore');
    expect(mocks.buttons).toHaveLength(1);
    expect(mocks.buttons[0]).toMatchObject({ label: 'common.loadMore', size: 'sm', variant: 'secondary' });
    mocks.buttons[0]!.onPress();
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });
});
