// @vitest-environment jsdom
import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedExerciseItem } from '../../../../data/hooks/useUnifiedLibraryQuery';
import type { DraftBlock } from '../../RoutinePlanner.types';
import { BlockDetailModal } from './BlockDetailModal';
import { matchUnifiedExercise, normalizeBlockLookup } from './BlockDetailModal.logic';

const DETAIL_MODAL_TEST_ID = 'unified-detail-modal';
const mockUseUnifiedExercisesQuery = vi.fn();

vi.mock('react-i18next', () => ({
  initReactI18next: { init: () => undefined, type: '3rdParty' },
  useTranslation: () => ({
    i18n: { language: 'es' },
    t: (key: string) => key,
  }),
}));

vi.mock('../../../../data/hooks/useUnifiedLibraryQuery', () => ({
  useUnifiedExercisesQuery: (...args: unknown[]) => mockUseUnifiedExercisesQuery(...args),
}));

vi.mock('../../UnifiedExerciseDetailModal', () => ({
  UnifiedExerciseDetailModal: ({ item, visible }: { item: UnifiedExerciseItem | null; visible: boolean }) =>
    visible && item ? <div data-testid={DETAIL_MODAL_TEST_ID}>{item.name}</div> : null,
}));

function makeBlock(overrides?: Partial<DraftBlock>): DraftBlock {
  return {
    displayName: 'Push Ups',
    id: 'blk-1',
    libraryId: undefined,
    lockedFields: [],
    notes: 'Mantener core firme',
    sets: [],
    sortOrder: 0,
    type: 'strength',
    ...overrides,
  } as DraftBlock;
}

function makeCatalogItem(overrides?: Partial<UnifiedExerciseItem>): UnifiedExerciseItem {
  return {
    id: 'lib-1',
    kind: 'exercise',
    mediaUrl: null,
    name: 'Flexiones de brazos',
    tags: [],
    ...overrides,
  };
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('BlockDetailModal.logic', () => {
  it('matches by id first, then normalized diacritic/case-insensitive name', () => {
    const items = [
      makeCatalogItem({ id: 'lib-2', name: 'Natación' }),
      makeCatalogItem({ id: 'lib-1', name: 'Flexiones de brazos' }),
    ];
    expect(normalizeBlockLookup('  Natación (Libre)!  ')).toBe('natacion libre');
    expect(matchUnifiedExercise(items, { displayName: 'Push Ups', libraryId: 'lib-1' })?.id).toBe('lib-1');
    expect(matchUnifiedExercise(items, { displayName: 'natacion', libraryId: undefined })?.id).toBe('lib-2');
    expect(matchUnifiedExercise(items, { displayName: 'Inexistente', libraryId: undefined })).toBeNull();
  });
});

describe('BlockDetailModal (#40)', () => {
  it('does not enable library queries when visible is false', () => {
    mockUseUnifiedExercisesQuery.mockReturnValue({ data: undefined, isLoading: false });
    const block = makeBlock({ libraryId: 'lib-1' });
    const onClose = vi.fn();

    render(<BlockDetailModal block={block} onClose={onClose} visible={false} />);

    expect(mockUseUnifiedExercisesQuery).toHaveBeenCalled();
    for (const call of mockUseUnifiedExercisesQuery.mock.calls) {
      expect(call[1]).toEqual({ enabled: false });
    }
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('resolves by libraryId without search even when displayName differs from catalog name', () => {
    const catalog = makeCatalogItem({ id: 'ca93ff6d-927b-496b-9097-bfacccdc2b6a', name: 'Flexiones de brazos' });
    mockUseUnifiedExercisesQuery.mockImplementation((filter: { id?: string }) =>
      filter.id ? { data: [catalog], isLoading: false } : { data: [], isLoading: false },
    );

    const block = makeBlock({ displayName: 'Push Ups', libraryId: 'ca93ff6d-927b-496b-9097-bfacccdc2b6a' });
    render(<BlockDetailModal block={block} onClose={vi.fn()} visible />);

    expect(mockUseUnifiedExercisesQuery).toHaveBeenCalledWith(
      { baseCategory: 'muscleGroups', id: 'ca93ff6d-927b-496b-9097-bfacccdc2b6a' },
      { enabled: true },
    );
    expect(screen.getByTestId('unified-detail-modal').textContent).toBe('Flexiones de brazos');
  });

  it('resolves normalized name when libraryId is missing', () => {
    const catalog = makeCatalogItem({ id: 'lib-nat', kind: 'sport', name: 'Natación' });
    mockUseUnifiedExercisesQuery.mockImplementation((filter: { search?: string }) =>
      filter.search ? { data: [catalog], isLoading: false } : { data: [], isLoading: false },
    );

    const block = makeBlock({ displayName: 'natacion', libraryId: undefined, type: 'sport' });
    render(<BlockDetailModal block={block} onClose={vi.fn()} visible />);

    expect(screen.getByTestId('unified-detail-modal').textContent).toBe('Natación');
  });

  it('shows loading state while query resolves and fallback modal when no catalog item exists', () => {
    mockUseUnifiedExercisesQuery.mockReturnValue({ data: undefined, isLoading: true });
    const block = makeBlock({ displayName: 'Bloque personalizado', libraryId: undefined });
    const { rerender } = render(<BlockDetailModal block={block} onClose={vi.fn()} visible />);

    expect(screen.getByLabelText('common.loading')).toBeTruthy();

    mockUseUnifiedExercisesQuery.mockReturnValue({ data: [], isLoading: false });
    rerender(<BlockDetailModal block={block} onClose={vi.fn()} visible />);

    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Bloque personalizado')).toBeTruthy();
    expect(screen.getByText('coach.routine.block.detailNotLinked')).toBeTruthy();
    expect(screen.getByText('Mantener core firme')).toBeTruthy();
  });
});
