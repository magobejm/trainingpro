import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DayMealsList, MacroTargetBars } from '../../../../../../packages/ui/src/client-plan/nutrition-day-view';

const ES_NUTRITION: Record<string, string> = {
  'client.nutrition.carbs': 'Carbohidratos',
  'client.nutrition.excessBadge': 'Exceso (+{{delta}} {{unit}})',
  'client.nutrition.fat': 'Grasa',
  'client.nutrition.grams': '{{value}} g',
  'client.nutrition.gramsUnit': 'g',
  'client.nutrition.kcalUnit': 'kcal',
  'client.nutrition.mealKcal': '{{value}} kcal',
  'client.nutrition.ml': '{{value}} ml',
  'client.nutrition.ofTarget': '{{value}} / {{target}} {{unit}} ({{percent}}%)',
  'client.nutrition.overTarget': 'Por encima del objetivo',
  'client.nutrition.protein': 'Proteína',
  'client.nutrition.target': 'Objetivo',
  'client.nutrition.unit': '{{value}} ud',
  'client.nutrition.units': '{{value}} uds',
};

function t(key: string, options?: Record<string, unknown>): string {
  const template = ES_NUTRITION[key];
  if (!template) return key;
  return template.replace(/\{\{(\w+)\}\}/g, (_match, name: string) => String(options?.[name] ?? ''));
}

jest.mock('react-native', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  const el =
    (tag: string) =>
    ({ children, testID }: { children?: React.ReactNode; testID?: string }) =>
      react.createElement(tag, { 'data-testid': testID }, children);
  return {
    Pressable: el('button'),
    StyleSheet: { create: (styles: unknown) => styles },
    Text: el('span'),
    View: el('div'),
  };
});

jest.mock('../../../../../../packages/ui/src/client-plan/light', () => ({
  useClientPlanStyles: (factory: (theme: { colors: Record<string, unknown> }) => unknown) =>
    factory({
      colors: {
        accent: '#2563eb',
        accentDark: '#1d4ed8',
        bgCard: '#ffffff',
        bgSoft: '#f8fafc',
        border: '#dbeafe',
        orange: '#f97316',
        radiusFull: 999,
        radiusXl: 16,
        red: '#dc2626',
        redSoft: '#fee2e2',
        textMuted: '#64748b',
        textStrong: '#0f172a',
      },
    }),
}));

describe('nutrition display formatting (#288)', () => {
  it('renders singular 1 ud and accented food names in DayMealsList', () => {
    const html = renderToStaticMarkup(
      React.createElement(DayMealsList, {
        meals: [
          {
            items: [
              {
                amountGrams: 1,
                name: 'Platano mediano',
                servingUnit: 'porcion',
                totals: { caloriesKcal: 105, carbsG: 27, fatG: 0, proteinG: 1 },
              },
              {
                amountGrams: 150,
                name: 'Calabacin',
                servingUnit: '100g',
                totals: { caloriesKcal: 26, carbsG: 4.5, fatG: 0, proteinG: 1.5 },
              },
              {
                amountGrams: 1,
                name: 'Manzana mediana',
                servingUnit: 'porcion',
                totals: { caloriesKcal: 78, carbsG: 21, fatG: 0, proteinG: 0 },
              },
            ],
            key: 'meal-1',
            name: 'Merienda',
            totals: { caloriesKcal: 209, carbsG: 52.5, fatG: 0, proteinG: 2.5 },
          },
        ],
        t,
      }),
    );

    expect(html).toContain('Plátano mediano · 1 ud · 105 kcal');
    expect(html).toContain('Calabacín · 150 g · 26 kcal');
    expect(html).toContain('Manzana mediana · 1 ud · 78 kcal');
    expect(html).not.toContain('1 uds');
  });

  it('renders a visible excess badge when fat exceeds target (76 / 65 g)', () => {
    const html = renderToStaticMarkup(
      React.createElement(MacroTargetBars, {
        comparison: [
          { key: 'caloriesKcal', percent: 98, target: 2000, value: 1960 },
          { key: 'proteinG', percent: 100, target: 150, value: 150 },
          { key: 'carbsG', percent: 95, target: 200, value: 190 },
          { key: 'fatG', percent: 117, target: 65, value: 76 },
        ],
        t,
      }),
    );

    expect(html).toContain('data-testid="macro-excess-fatG"');
    expect(html).toContain('Exceso (+11 g)');
    expect(html).toContain('76 / 65 g (117%)');
    expect(html).not.toContain('data-testid="macro-excess-proteinG"');
  });
});
