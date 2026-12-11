import { humanizeRoutineName } from '../routine-name.utils';

describe('humanizeRoutineName', () => {
  it('turns internal slugs into readable names', () => {
    expect(humanizeRoutineName('rutina_1')).toBe('Rutina 1');
    expect(humanizeRoutineName('full-body_a')).toBe('Full body a');
  });

  it('keeps already readable names', () => {
    expect(humanizeRoutineName('Fuerza Base')).toBe('Fuerza Base');
  });
});
