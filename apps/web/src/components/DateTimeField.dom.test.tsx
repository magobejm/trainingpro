// @vitest-environment jsdom
import React, { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DateTimeField } from '@trainerpro/ui';

afterEach(() => {
  cleanup();
});

const DATE = { type: 'date', label: 'Desde', pickerLabel: 'Abrir calendario', placeholder: 'dd/mm/aaaa' } as const;
const TIME = { type: 'time', label: 'Hora', value: '09:00' } as const;
const BUTTON = 'button' as const;
const ISO = '2026-12-22';
const NARROW = { min: '2026-12-10', max: '2026-12-20' };
const YEAR = { min: '2026-01-01', max: '2026-12-31' };
const RESET = 'reset';

type HarnessProps = { initial?: string; min?: string; max?: string; onChange: (value: string) => void };

function Harness({ initial = '', min, max, onChange }: HarnessProps): React.JSX.Element {
  const [value, setValue] = useState(initial);
  return (
    <>
      <DateTimeField
        {...DATE}
        min={min}
        max={max}
        value={value}
        onChange={(next) => {
          setValue(next);
          onChange(next);
        }}
      />
      <button type={BUTTON} onClick={() => setValue('')}>
        {RESET}
      </button>
    </>
  );
}

const field = (): HTMLInputElement => screen.getByLabelText('Desde') as HTMLInputElement;
const native = (root: HTMLElement): HTMLInputElement => root.querySelector('input[type="date"]') as HTMLInputElement;
const type = (text: string): void => {
  fireEvent.change(field(), { target: { value: text } });
};

describe('DateTimeField date in dd/mm/aaaa (#283)', () => {
  it('shows the ISO value as dd/mm/aaaa with a placeholder', () => {
    render(<Harness initial={ISO} onChange={vi.fn()} />);
    expect(field().type).toBe('text');
    expect(field().value).toBe('22/12/2026');
    expect(field().placeholder).toBe('dd/mm/aaaa');
  });

  it('emits YYYY-MM-DD when a complete date is typed', () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    type('2/1/2026');
    expect(onChange).toHaveBeenLastCalledWith('2026-01-02');
    expect(field().value).toBe('2/1/2026');
    fireEvent.blur(field());
    expect(field().value).toBe('02/01/2026');
  });

  it('accepts eight digits without separators', () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    type('22122026');
    expect(onChange).toHaveBeenLastCalledWith('2026-12-22');
  });

  it('never emits partial or impossible dates and restores the value on blur', () => {
    const onChange = vi.fn();
    render(<Harness initial={ISO} onChange={onChange} />);
    for (const text of ['2', '22/1', '22/12/202', '31/02/2026', '12/22/2026', '22/12/20261', 'abc']) type(text);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.blur(field());
    expect(field().value).toBe('22/12/2026');
  });

  it('flags a complete but invalid date', () => {
    render(<Harness onChange={vi.fn()} />);
    type('31/02/2026');
    expect(field().getAttribute('aria-invalid')).toBe('true');
  });

  it('does not emit dates outside min and max', () => {
    const onChange = vi.fn();
    render(<Harness {...NARROW} onChange={onChange} />);
    type('09/12/2026');
    type('21/12/2026');
    expect(onChange).not.toHaveBeenCalled();
    type('20/12/2026');
    expect(onChange).toHaveBeenLastCalledWith('2026-12-20');
  });

  it('emits an empty value when cleared', () => {
    const onChange = vi.fn();
    render(<Harness initial={ISO} onChange={onChange} />);
    type('');
    expect(onChange).toHaveBeenLastCalledWith('');
    expect(field().value).toBe('');
  });

  it('follows external value changes', () => {
    render(<Harness initial={ISO} onChange={vi.fn()} />);
    fireEvent.click(screen.getByText('reset'));
    expect(field().value).toBe('');
  });

  it('keeps the native picker and forwards its selection', () => {
    const onChange = vi.fn();
    const { container } = render(<Harness {...YEAR} onChange={onChange} />);
    const picker = native(container);
    expect(picker.min).toBe('2026-01-01');
    expect(picker.max).toBe('2026-12-31');
    picker.showPicker = vi.fn();
    fireEvent.click(screen.getByRole('button', { name: 'Abrir calendario: Desde' }));
    expect(picker.showPicker).toHaveBeenCalledTimes(1);
    fireEvent.change(picker, { target: { value: '2026-03-05' } });
    expect(onChange).toHaveBeenLastCalledWith('2026-03-05');
    expect(field().value).toBe('05/03/2026');
  });

  it('leaves time fields native', () => {
    render(<DateTimeField {...TIME} onChange={vi.fn()} />);
    expect((screen.getByLabelText('Hora') as HTMLInputElement).type).toBe('time');
  });
});
