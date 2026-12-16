// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AssignNutritionPlanPicker } from './AssignNutritionPlanPicker';

const t = (key: string) => key;
const EMPTY = '';
const SEARCH = 'luis';
const clients = [
  { email: 'ana@example.com', firstName: 'Ana', id: 'c-1', lastName: 'López' },
  { email: 'luis@example.com', firstName: 'Luis', id: 'c-2', lastName: 'Pérez' },
];

afterEach(() => cleanup());

describe('AssignNutritionPlanPicker', () => {
  it('toggles selectable clients and blocks already assigned ones', () => {
    const onToggle = vi.fn();
    render(
      <AssignNutritionPlanPicker
        assignedIds={['c-2']}
        clients={clients}
        onSearchChange={vi.fn()}
        onToggle={onToggle}
        search={EMPTY}
        selectedIds={[]}
        t={t}
      />,
    );

    fireEvent.click(screen.getByText('Ana López'));
    fireEvent.click(screen.getByText('Luis Pérez'));

    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(onToggle).toHaveBeenCalledWith('c-1');
    expect(screen.getByText('coach.nutrition.plans.assign.alreadyAssigned')).toBeTruthy();
  });

  it('filters by search text', () => {
    render(
      <AssignNutritionPlanPicker
        assignedIds={[]}
        clients={clients}
        onSearchChange={vi.fn()}
        onToggle={vi.fn()}
        search={SEARCH}
        selectedIds={[]}
        t={t}
      />,
    );

    expect(screen.queryByText('Ana López')).toBeNull();
    expect(screen.getByText('Luis Pérez')).toBeTruthy();
  });
});
