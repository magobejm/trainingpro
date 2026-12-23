// @vitest-environment jsdom
import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { NoteData } from './notes-screen.types';
import { HistorySidebar } from './NotesScreen.parts';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ i18n: { language: 'es' }, t: (key: string) => key }),
}));

afterEach(() => {
  cleanup();
});

const BODY = 'Línea dos\nLínea tres\nLínea cuatro';

const NO_FILTERS = { dateFrom: '', dateTo: '', historyFilter: 'all' as const };

function note(id: string, content: string): NoteData {
  const date = new Date('2026-12-22T10:00:00.000Z');
  return { clientId: null, content, createdAt: date, id, type: 'general', updatedAt: date };
}

function renderSidebar(stacked: boolean, notes: NoteData[]) {
  const view = render(
    <HistorySidebar
      {...NO_FILTERS}
      displayedNotes={notes}
      notesQuery={{
        error: null,
        fetchNextPage: vi.fn(),
        hasNextPage: false,
        isError: false,
        isFetchNextPageError: false,
        isFetchingNextPage: false,
        isLoading: false,
        refetch: vi.fn(),
      }}
      onClearClient={vi.fn()}
      onCreateNote={vi.fn()}
      onDeleteNote={vi.fn()}
      onEditNote={vi.fn()}
      selectedClient={null}
      setDateFrom={vi.fn()}
      setDateTo={vi.fn()}
      setHistoryFilter={vi.fn()}
      setShowAllHistory={vi.fn()}
      showAllHistory={false}
      stacked={stacked}
      t={(key: string) => key}
    />,
  );
  const list = view.container.querySelector('[data-density-list]') as HTMLElement;
  return { list, sidebar: list.parentElement as HTMLElement };
}

describe('Notes history scroll (#283)', () => {
  it('shows each note whole, without line clamping', () => {
    renderSidebar(false, [note('a', `Título de la nota\n${BODY}`)]);
    for (const element of [screen.getByText('Título de la nota'), screen.getByText(/Línea cuatro/)]) {
      const style = window.getComputedStyle(element);
      expect(style.textOverflow).not.toBe('ellipsis');
      expect(element.textContent).not.toBe('');
    }
  });

  it('does not repeat a single-line note', () => {
    renderSidebar(false, [note('a', 'Una sola línea')]);
    expect(screen.getAllByText('Una sola línea')).toHaveLength(1);
  });

  it('keeps a usable list and lets the desktop column scroll on short windows', () => {
    const { list, sidebar } = renderSidebar(false, [note('a', 'Nota')]);
    expect(list.style.overflowY).toBe('auto');
    expect(list.style.minHeight).toBe('240px');
    expect(window.getComputedStyle(sidebar).overflowY).toBe('auto');
  });

  it('grows with the page on narrow widths instead of a fixed 560px box', () => {
    const { list, sidebar } = renderSidebar(true, [note('a', 'Nota')]);
    expect(window.getComputedStyle(sidebar).height).not.toBe('560px');
    expect(list.style.overflowY).toBe('auto');
    expect(list.style.maxHeight).toBe('70vh');
    expect(list.style.flexBasis).not.toBe('0px');
  });
});
