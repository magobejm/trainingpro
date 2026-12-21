// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CalendarDayCell } from './CalendarScreen.grid';
import { getLayoutStyle13 } from './CalendarScreen.grid.layout-styles';

const t = (key: string) => key;

afterEach(() => {
  cleanup();
});

describe('CalendarDayCell accessibility and copy/paste actions', () => {
  it('activates onDayClick with Enter and Space only when cell itself is targeted', () => {
    const onDayClick = vi.fn();
    render(
      <CalendarDayCell
        cell={{ day: 15, dateStr: '2026-04-15', isCurrentMonth: true }}
        clipboard={null}
        dayEvents={[]}
        isToday={false}
        onCopyDay={vi.fn()}
        onDayClick={onDayClick}
        onPasteDay={vi.fn()}
        t={t}
      />,
    );

    const cell = screen.getByRole('button', { name: '2026-04-15' });
    expect(cell.getAttribute('tabindex')).toBe('0');

    fireEvent.keyDown(cell, { key: 'Enter' });
    fireEvent.keyDown(cell, { key: ' ' });
    expect(onDayClick).toHaveBeenCalledTimes(2);
  });

  it('reveals Copy and Paste buttons on focus and triggers them via click and keyboard without onDayClick', () => {
    const onDayClick = vi.fn();
    const onCopyDay = vi.fn();
    const onPasteDay = vi.fn();
    render(
      <CalendarDayCell
        cell={{ day: 15, dateStr: '2026-04-15', isCurrentMonth: true }}
        clipboard={{ type: 'day', sourceDate: '2026-04-14', events: [] }}
        dayEvents={[]}
        isToday={false}
        onCopyDay={onCopyDay}
        onDayClick={onDayClick}
        onPasteDay={onPasteDay}
        t={t}
      />,
    );

    const cell = screen.getByRole('button', { name: '2026-04-15' });
    fireEvent.focus(cell);

    const copyBtn = screen.getByRole('button', { name: 'coach.calendar.clipboard.copyDay' });
    const pasteBtn = screen.getByRole('button', { name: 'coach.calendar.clipboard.pasteDay' });
    expect(copyBtn.getAttribute('tabindex')).toBe('0');
    expect(pasteBtn.getAttribute('tabindex')).toBe('0');

    fireEvent.keyDown(copyBtn, { key: 'Enter' });
    fireEvent.click(copyBtn);
    expect(onCopyDay).toHaveBeenNthCalledWith(1, '2026-04-15');
    expect(onCopyDay).toHaveBeenNthCalledWith(2, '2026-04-15');

    fireEvent.keyDown(pasteBtn, { key: ' ' });
    fireEvent.click(pasteBtn);
    expect(onPasteDay).toHaveBeenNthCalledWith(1, '2026-04-15');
    expect(onPasteDay).toHaveBeenNthCalledWith(2, '2026-04-15');
    expect(onDayClick).not.toHaveBeenCalled();
  });

  it('lets the month status line wrap instead of cutting the label', () => {
    expect(getLayoutStyle13.whiteSpace).not.toBe('nowrap');
    expect(getLayoutStyle13.textOverflow).not.toBe('ellipsis');
  });
});
