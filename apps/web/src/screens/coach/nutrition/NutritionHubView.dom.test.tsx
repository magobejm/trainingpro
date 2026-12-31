// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NutritionHubView } from './NutritionHubView';

const navigate = vi.fn();

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('react-router', () => ({ useNavigate: () => navigate }));
vi.mock('../../../data/hooks/useLibraryQuery', () => ({
  useLibraryFoodsQuery: () => ({
    data: [{ caloriesKcal: 52, carbsG: 14, fatG: 0, id: 'f-1', name: 'Manzana', proteinG: 0 }],
    error: null,
    isError: false,
    isLoading: false,
    refetch: vi.fn(),
  }),
}));
vi.mock('../../../data/hooks/useClientsQuery', () => ({
  useClientsQuery: () => ({
    data: [
      { firstName: 'Cliente', id: 'c-cinco', lastName: 'Cinco' },
      { firstName: 'Cliente', id: 'c-uno', lastName: 'Uno' },
    ],
    error: null,
    isError: false,
    isLoading: false,
    refetch: vi.fn(),
  }),
}));
const nutritionMocks = {
  clientPlans: {
    data: { 'c-cinco': 'Menú semanal 2000 kcal' } as Record<string, string>,
    isError: false,
    isLoading: false,
    pendingClientIds: new Set<string>(),
  },
  plans: {
    data: [
      {
        assignedClients: [] as Array<{ id: string }>,
        id: 'plan-1',
        name: 'Menú semanal 2000 kcal',
        type: 'ESTRUCTURADO',
      },
    ],
    error: null,
    isError: false,
    isLoading: false,
    refetch: vi.fn(),
  },
};

vi.mock('../../../data/hooks/useNutrition', () => ({
  useClientsNutritionPlansQuery: () => nutritionMocks.clientPlans,
  useNutritionPlansQuery: () => nutritionMocks.plans,
}));
vi.mock('./AssignNutritionPlanModal', () => ({
  AssignNutritionPlanModal: () => null,
}));

afterEach(() => {
  cleanup();
  navigate.mockReset();
  nutritionMocks.clientPlans = {
    data: { 'c-cinco': 'Menú semanal 2000 kcal' },
    isError: false,
    isLoading: false,
    pendingClientIds: new Set<string>(),
  };
  nutritionMocks.plans = {
    data: [
      {
        assignedClients: [],
        id: 'plan-1',
        name: 'Menú semanal 2000 kcal',
        type: 'ESTRUCTURADO',
      },
    ],
    error: null,
    isError: false,
    isLoading: false,
    refetch: vi.fn(),
  };
});

describe('NutritionHubView without a client', () => {
  it('shows client plans and saved plans before the food catalogue', () => {
    const onOpenFoodSearch = vi.fn();
    render(<NutritionHubView onOpenCreatePlan={vi.fn()} onOpenFoodSearch={onOpenFoodSearch} onOpenMeals={vi.fn()} />);
    expect(screen.getByText('coach.nutrition.hub.createdMeals')).toBeTruthy();
    expect(screen.getByText('coach.nutrition.hub.createPlan')).toBeTruthy();
    expect(screen.getByText('coach.nutrition.hub.foodSearch')).toBeTruthy();
    expect(screen.getByText('Cliente Cinco')).toBeTruthy();
    expect(screen.getAllByText('Menú semanal 2000 kcal').length).toBe(2);
    expect(screen.getByText('Cliente Uno')).toBeTruthy();
    expect(screen.getByText('coach.nutrition.hub.noPlan')).toBeTruthy();
    expect(screen.queryByText('Manzana')).toBeNull();
    fireEvent.click(screen.getByText('coach.nutrition.hub.foodSearch'));
    expect(onOpenFoodSearch).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText('Cliente Cinco'));
    expect(navigate).toHaveBeenCalledWith('/coach/clients/c-cinco/nutrition');
  });

  it('shows client names immediately and library assigned plans while client-plan queries load (#272)', () => {
    nutritionMocks.clientPlans = {
      data: {},
      isError: false,
      isLoading: true,
      pendingClientIds: new Set(['c-cinco', 'c-uno']),
    };
    nutritionMocks.plans = {
      data: [
        {
          assignedClients: [{ id: 'c-cinco' }],
          id: 'plan-1',
          name: 'Menú semanal 2000 kcal',
          type: 'ESTRUCTURADO',
        },
      ],
      error: null,
      isError: false,
      isLoading: false,
      refetch: vi.fn(),
    };

    render(<NutritionHubView onOpenCreatePlan={vi.fn()} onOpenFoodSearch={vi.fn()} onOpenMeals={vi.fn()} />);

    expect(screen.getByText('Cliente Cinco')).toBeTruthy();
    expect(screen.getByText('Cliente Uno')).toBeTruthy();
    expect(screen.getAllByText('Menú semanal 2000 kcal').length).toBe(2);
    expect(screen.getByText('coach.nutrition.hub.loadingPlan')).toBeTruthy();
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  it('shows compact loading text for ready-to-assign plans while plansQuery loads (#272)', () => {
    nutritionMocks.plans = {
      data: [],
      error: null,
      isError: false,
      isLoading: true,
      refetch: vi.fn(),
    };

    render(<NutritionHubView onOpenCreatePlan={vi.fn()} onOpenFoodSearch={vi.fn()} onOpenMeals={vi.fn()} />);

    expect(screen.getByText('coach.nutrition.hub.loadingPlans')).toBeTruthy();
    expect(screen.queryByText('coach.nutrition.plans.empty')).toBeNull();
  });
});
