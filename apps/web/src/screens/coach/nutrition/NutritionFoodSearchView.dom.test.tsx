// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NutritionFoodSearchView } from './NutritionFoodSearchView';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('../../../data/hooks/useLibraryQuery', () => ({
  useLibraryFoodsQuery: () => ({
    data: [{ caloriesKcal: 52, carbsG: 14, fatG: 0, id: 'f-1', name: 'Manzana', proteinG: 0 }],
    error: null,
    isError: false,
    isLoading: false,
    refetch: vi.fn(),
  }),
}));

const EMPTY = '';

afterEach(() => cleanup());

describe('NutritionFoodSearchView', () => {
  it('keeps the food catalogue searchable behind the nutrition hub', () => {
    const onOpenFoodDetail = vi.fn();
    render(
      <NutritionFoodSearchView crumbs={[]} onOpenFoodDetail={onOpenFoodDetail} onQueryChange={vi.fn()} query={EMPTY} />,
    );
    expect(screen.getByText('coach.nutrition.hub.foodSearch')).toBeTruthy();
    expect(screen.getByText('Manzana')).toBeTruthy();
    fireEvent.click(screen.getByText('Manzana'));
    expect(onOpenFoodDetail).toHaveBeenCalledWith('f-1');
  });
});
