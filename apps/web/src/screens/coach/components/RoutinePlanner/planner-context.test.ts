import { describe, expect, it } from 'vitest';
import { resolvePlannerContextBanner } from './planner-context';

const dict: Record<string, string> = {
  'coach.routine.context.clientBadge': 'Plan de cliente',
  'coach.routine.context.clientHint': 'Estás preparando el plan asignado a este cliente.',
  'coach.routine.context.clientNew': 'Plan de {{client}}',
  'coach.routine.context.clientReadOnlyHint': 'Vista del plan asignado a este cliente (solo lectura).',
  'coach.routine.context.clientWithName': 'Plan de {{client}} · {{name}}',
  'coach.routine.context.globalBadge': 'Plantilla de biblioteca',
  'coach.routine.context.globalHint': 'Plantilla base de solo lectura.',
  'coach.routine.context.newTemplateBadge': 'Nueva plantilla',
  'coach.routine.context.newTemplateTitle': 'Plantilla sin guardar',
  'coach.routine.context.templateBadge': 'Plantilla',
  'coach.routine.context.templateHint': 'Plantilla reutilizable de tu biblioteca.',
};

const t = (key: string, options?: Record<string, string | number>): string => {
  let value = dict[key] ?? key;
  if (options) {
    for (const [k, v] of Object.entries(options)) value = value.replaceAll(`{{${k}}}`, String(v));
  }
  return value;
};

describe('resolvePlannerContextBanner', () => {
  it('shows unsaved new template context by default', () => {
    const res = resolvePlannerContextBanner(
      { clientName: null, editingId: null, isClientPlan: false, isGlobal: false, isReadOnly: false, routineName: '' },
      t,
    );
    expect(res).toEqual({
      badge: 'Nueva plantilla',
      kind: 'template',
      subtitle: 'Plantilla reutilizable de tu biblioteca.',
      title: 'Plantilla sin guardar',
    });
  });

  it('shows existing template context with humanized routine name', () => {
    const res = resolvePlannerContextBanner(
      {
        clientName: null,
        editingId: 'tpl-1',
        isClientPlan: false,
        isGlobal: false,
        isReadOnly: false,
        routineName: 'rutina_1',
      },
      t,
    );
    expect(res.kind).toBe('template');
    expect(res.badge).toBe('Plantilla');
    expect(res.title).toBe('Rutina 1');
  });

  it('shows global template context when scope is GLOBAL', () => {
    const res = resolvePlannerContextBanner(
      {
        clientName: null,
        editingId: 'tpl-g',
        isClientPlan: false,
        isGlobal: true,
        isReadOnly: true,
        routineName: 'Fuerza base',
      },
      t,
    );
    expect(res).toEqual({
      badge: 'Plantilla de biblioteca',
      kind: 'template',
      subtitle: 'Plantilla base de solo lectura.',
      title: 'Fuerza base',
    });
  });

  it('shows client plan with client name, routine name, and read-only subtitle', () => {
    const res = resolvePlannerContextBanner(
      {
        clientName: 'Ana Pérez',
        editingId: 'tpl-1',
        isClientPlan: true,
        isGlobal: false,
        isReadOnly: true,
        routineName: 'rutina_fuerza',
      },
      t,
    );
    expect(res).toEqual({
      badge: 'Plan de cliente',
      kind: 'client',
      subtitle: 'Vista del plan asignado a este cliente (solo lectura).',
      title: 'Plan de Ana Pérez · Rutina fuerza',
    });
  });

  it('shows client plan without routine name yet', () => {
    const res = resolvePlannerContextBanner(
      {
        clientName: 'Carlos Ruiz',
        editingId: null,
        isClientPlan: true,
        isGlobal: false,
        isReadOnly: false,
        routineName: '',
      },
      t,
    );
    expect(res.title).toBe('Plan de Carlos Ruiz');
    expect(res.subtitle).toBe('Estás preparando el plan asignado a este cliente.');
  });
});
