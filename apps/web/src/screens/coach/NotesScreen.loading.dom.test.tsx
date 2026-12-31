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

const baseProps = {
  dateFrom: '',
  dateTo: '',
  historyFilter: 'all' as const,
  onClearClient: vi.fn(),
  onCreateNote: vi.fn(),
  onDeleteNote: vi.fn(),
  onEditNote: vi.fn(),
  selectedClient: null,
  setDateFrom: vi.fn(),
  setDateTo: vi.fn(),
  setHistoryFilter: vi.fn(),
  setShowAllHistory: vi.fn(),
  showAllHistory: false,
  t: (key: string) => key,
};

const noteFixture: NoteData = {
  clientId: null,
  content: 'Revisar técnica de sentadilla',
  createdAt: new Date('2026-12-22T10:00:00.000Z'),
  id: 'note-1',
  type: 'general',
  updatedAt: new Date('2026-12-22T10:00:00.000Z'),
};

describe('HistorySidebar loading states (#272)', () => {
  it('shows compact loading indicator instead of multi-row skeleton when initially empty', () => {
    render(
      <HistorySidebar
        {...baseProps}
        displayedNotes={[]}
        notesQuery={{
          error: null,
          fetchNextPage: vi.fn(),
          hasNextPage: false,
          isError: false,
          isFetchNextPageError: false,
          isFetching: true,
          isFetchingNextPage: false,
          isLoading: true,
          refetch: vi.fn(),
        }}
      />,
    );

    expect(screen.getByText('coach.notes.history.loading')).toBeTruthy();
    expect(screen.queryByText('coach.notes.history.empty')).toBeNull();
  });

  it('keeps existing notes visible with compact updating notice while refetching', () => {
    render(
      <HistorySidebar
        {...baseProps}
        displayedNotes={[noteFixture]}
        notesQuery={{
          error: null,
          fetchNextPage: vi.fn(),
          hasNextPage: false,
          isError: false,
          isFetchNextPageError: false,
          isFetching: true,
          isFetchingNextPage: false,
          isLoading: false,
          isPlaceholderData: true,
          refetch: vi.fn(),
        }}
      />,
    );

    expect(screen.getAllByText('Revisar técnica de sentadilla').length).toBeGreaterThan(0);
    expect(screen.getByText('coach.notes.history.updating')).toBeTruthy();
    expect(screen.queryByText('coach.notes.history.loading')).toBeNull();
  });
});
