// @vitest-environment jsdom
import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NutritionHubView } from './NutritionHubView';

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

describe('NutritionHubView without a client', () => {
  it('keeps the library actions and the food catalogue visible', () => {
    render(
      <NutritionHubView
        onOpenCreatePlan={vi.fn()}
        onOpenFoodDetail={vi.fn()}
        onOpenMeals={vi.fn()}
        onQueryChange={vi.fn()}
        query={EMPTY}
      />,
    );
    expect(screen.getByText('coach.nutrition.hub.createdMeals')).toBeTruthy();
    expect(screen.getByText('coach.nutrition.hub.createPlan')).toBeTruthy();
    expect(screen.getByText('coach.nutrition.hub.foodSearch')).toBeTruthy();
    expect(screen.getByText('Manzana')).toBeTruthy();
  });
});
