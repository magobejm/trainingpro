import { formatAdherenceValue, resolveAdherenceStatus } from '../client-mood.helpers';

const labels = { calculating: 'Calculando...', notAssigned: 'No asignado' };

describe('adherencia en Ánimo', () => {
  it('muestra "Calculando..." mientras no hay datos', () => {
    const status = resolveAdherenceStatus({ data: undefined, isLoading: true });
    expect(status).toBe('calculating');
    expect(formatAdherenceValue(status, null, labels)).toBe('Calculando...');
  });

  it('muestra el porcentaje cuando está asignado', () => {
    const status = resolveAdherenceStatus({ data: { assigned: true } });
    expect(formatAdherenceValue(status, 72.4, labels)).toBe('72%');
  });

  it('muestra "–" si está asignado pero sin datos', () => {
    const status = resolveAdherenceStatus({ data: { assigned: true } });
    expect(formatAdherenceValue(status, null, labels)).toBe('–');
  });

  it('muestra "No asignado" solo cuando la respuesta lo indica', () => {
    const status = resolveAdherenceStatus({ data: { assigned: false } });
    expect(formatAdherenceValue(status, null, labels)).toBe('No asignado');
  });

  it('no muestra "No asignado" ante un error', () => {
    const status = resolveAdherenceStatus({ data: undefined, isError: true });
    expect(status).toBe('error');
    expect(formatAdherenceValue(status, null, labels)).toBe('–');
  });
});
