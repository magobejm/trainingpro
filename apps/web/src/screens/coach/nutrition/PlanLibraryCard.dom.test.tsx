// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PlanLibraryCard } from './PlanLibraryCard';
import type { NutritionPlan } from './nutrition.types';

const t = (key: string, opts?: Record<string, unknown>) => (opts?.names ? `${key}:${String(opts.names)}` : key);

function plan(overrides: Partial<NutritionPlan> = {}): NutritionPlan {
  return {
    checkpoints: [],
    clientId: null,
    content: null,
    description: null,
    id: 'plan-1',
    name: 'Menú semanal 2000 kcal',
    setupData: null,
    sourcePlanId: null,
    strategy: null,
    type: 'ESTRUCTURADO',
    ...overrides,
  } as NutritionPlan;
}

function props(overrides: Partial<React.ComponentProps<typeof PlanLibraryCard>> = {}) {
  return {
    foods: [],
    meals: [],
    onAssign: vi.fn(),
    onCopy: vi.fn(),
    onDelete: vi.fn(),
    onOpen: vi.fn(),
    onTogglePreview: vi.fn(),
    plan: plan(),
    previewOpen: false,
    t,
    ...overrides,
  };
}

afterEach(() => cleanup());

describe('PlanLibraryCard', () => {
  it('shows which clients have the plan', () => {
    render(
      <PlanLibraryCard
        {...props({
          plan: plan({
            assignedClients: [
              { firstName: 'Ana', id: 'c-1', lastName: 'López' },
              { firstName: 'Luis', id: 'c-2', lastName: 'Pérez' },
            ],
          }),
        })}
      />,
    );
    expect(screen.getByText('coach.nutrition.plans.assignedTo:Ana López, Luis Pérez')).toBeTruthy();
  });

  it('shows an empty assignment line when nobody has the plan', () => {
    render(<PlanLibraryCard {...props()} />);
    expect(screen.getByText('coach.nutrition.plans.assignedNone')).toBeTruthy();
  });

  it('opens the assign action like routine cards', () => {
    const onAssign = vi.fn();
    render(<PlanLibraryCard {...props({ onAssign })} />);
    fireEvent.click(screen.getByLabelText('common.assign'));
    expect(onAssign).toHaveBeenCalledTimes(1);
  });
});
