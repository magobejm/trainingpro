// @vitest-environment jsdom
import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CalendarAgenda } from './CalendarScreen.agenda';
import type { CalendarEventData } from './calendar-screen.types';

const labels: Record<string, string> = {
  'coach.calendar.agenda.allDay': 'Todo el día',
  'coach.calendar.workout.done': 'Entrenamiento hecho',
  'coach.calendar.workout.early': 'Adelantado del {{day}}',
  'coach.calendar.workout.incomplete': 'Incompleto',
  'coach.calendar.workout.late': 'Atrasado del {{day}}',
  'training.outcome.pending': 'Pendiente',
  'training.overdue': 'Vencido',
};

const t = (key: string, options?: Record<string, unknown>) => {
  const template = labels[key] ?? key;
  return options?.day ? template.replace('{{day}}', String(options.day)) : template;
};
const language = 'es';

function workout(row: Partial<CalendarEventData>): CalendarEventData {
  return {
    clientId: 'c1',
    clientName: 'Cliente Cinco',
    color: null,
    content: null,
    coachMembershipId: 'm',
    createdAt: new Date('2026-12-18'),
    date: new Date('2026-12-18T00:00:00Z'),
    id: 'w1',
    planDayId: 'p1',
    planDayTitle: 'Pata',
    time: null,
    title: 'Pata',
    type: 'workout',
    updatedAt: new Date('2026-12-18'),
    outcome: 'pending',
    ...row,
  };
}

afterEach(() => {
  cleanup();
});

describe('CalendarAgenda workout status', () => {
  it('keeps client, day and workout and adds the overdue status', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-21T12:00:00'));
    render(<CalendarAgenda events={[workout({})]} language={language} onDayClick={vi.fn()} t={t} />);
    expect(screen.getByText('Cliente Cinco')).toBeTruthy();
    expect(screen.getByText('Pata')).toBeTruthy();
    expect(screen.getByText(/18 de diciembre/i)).toBeTruthy();
    expect(screen.getByText('Pendiente')).toBeTruthy();
    expect(screen.getByText('Vencido')).toBeTruthy();
    vi.useRealTimers();
  });

  it('shows incomplete, late and early as different lines', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-21T12:00:00'));
    render(
      <CalendarAgenda
        events={[
          workout({ id: 'late', date: new Date('2026-12-17T00:00:00Z'), outcome: 'done', originDate: '2026-12-15' }),
          workout({
            id: 'early',
            date: new Date('2026-12-16T00:00:00Z'),
            outcome: 'incomplete',
            originDate: '2026-12-17',
            title: 'Día 2',
            planDayTitle: 'Día 2',
          }),
        ]}
        language={language}
        onDayClick={vi.fn()}
        t={t}
      />,
    );
    expect(screen.getByText('Atrasado del martes')).toBeTruthy();
    expect(screen.getByText('Incompleto')).toBeTruthy();
    expect(screen.getByText('Adelantado del jueves')).toBeTruthy();
    expect(screen.queryByText('Vencido')).toBeNull();
    vi.useRealTimers();
  });

  it('does not mark today pending workout as overdue', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-21T12:00:00'));
    render(
      <CalendarAgenda
        events={[workout({ date: new Date('2026-12-21T00:00:00Z'), title: 'Día 1', planDayTitle: 'Día 1' })]}
        language={language}
        onDayClick={vi.fn()}
        t={t}
      />,
    );
    expect(screen.getByText('Pendiente')).toBeTruthy();
    expect(screen.queryByText('Vencido')).toBeNull();
    vi.useRealTimers();
  });
});
