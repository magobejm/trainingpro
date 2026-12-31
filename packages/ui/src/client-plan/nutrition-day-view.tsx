import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  formatFoodAmount,
  formatFoodDisplayName,
  isMacroExcess,
  macroExcessDelta,
  type DayMealMacros,
  type MacroComparison,
} from '@trainerpro/shared';
import { useClientPlanStyles, type ClientPlanTheme } from './light';

const MACRO_LABEL: Record<MacroComparison['key'], string> = {
  caloriesKcal: 'client.nutrition.target',
  carbsG: 'client.nutrition.carbs',
  fatG: 'client.nutrition.fat',
  proteinG: 'client.nutrition.protein',
};

export function MacroTargetBars({
  comparison,
  t,
}: {
  comparison: MacroComparison[];
  t: (key: string, options?: Record<string, unknown>) => string;
}): React.JSX.Element {
  const styles = useClientPlanStyles(createStyles);
  return (
    <View style={styles.card}>
      {comparison.map((item) => (
        <MacroBar item={item} key={item.key} styles={styles} t={t} />
      ))}
    </View>
  );
}

export function DayMealsList({
  meals,
  onPressItem,
  renderExtra,
  showTitle = true,
  t,
}: {
  meals: DayMealMacros[];
  onPressItem?: (item: DayMealMacros['items'][number]) => void;
  renderExtra?: (meal: DayMealMacros) => React.ReactNode;
  showTitle?: boolean;
  t: (key: string, options?: Record<string, unknown>) => string;
}): React.JSX.Element {
  const styles = useClientPlanStyles(createStyles);
  return (
    <View style={styles.list}>
      {meals.map((meal) => (
        <MealBlock
          extra={renderExtra?.(meal)}
          key={meal.key}
          meal={meal}
          onPressItem={onPressItem}
          showTitle={showTitle}
          styles={styles}
          t={t}
        />
      ))}
    </View>
  );
}

function MacroBar({
  item,
  styles,
  t,
}: {
  item: MacroComparison;
  styles: ReturnType<typeof createStyles>;
  t: (key: string, options?: Record<string, unknown>) => string;
}): React.JSX.Element {
  const width = Math.min(item.percent ?? 0, 100);
  const over = isMacroExcess(item);
  const delta = macroExcessDelta(item);
  const unit = item.key === 'caloriesKcal' ? t('client.nutrition.kcalUnit') : t('client.nutrition.gramsUnit');
  const excessLabel = t('client.nutrition.excessBadge', { delta, unit });
  const badgeText = excessLabel !== 'client.nutrition.excessBadge' ? excessLabel : t('client.nutrition.overTarget');
  return (
    <View style={styles.barBlock}>
      <View style={styles.barHeader}>
        <View style={styles.barLabelRow}>
          <Text style={styles.barLabel}>{t(MACRO_LABEL[item.key])}</Text>
          {over ? (
            <View style={styles.excessBadge} testID={`macro-excess-${item.key}`}>
              <Text style={styles.excessBadgeText}>{badgeText}</Text>
            </View>
          ) : null}
        </View>
        <Text style={[styles.barValue, over ? styles.barValueOver : null]}>{formatMacro(item, t)}</Text>
      </View>
      <View style={styles.track}>
        <View
          accessibilityLabel={over ? t('client.nutrition.overTarget') : undefined}
          style={[styles.fill, over ? styles.fillOver : null, { width: `${width}%` }]}
        />
      </View>
    </View>
  );
}

function MealBlock({
  extra,
  meal,
  onPressItem,
  showTitle,
  styles,
  t,
}: {
  extra?: React.ReactNode;
  meal: DayMealMacros;
  onPressItem?: (item: DayMealMacros['items'][number]) => void;
  showTitle: boolean;
  styles: ReturnType<typeof createStyles>;
  t: (key: string, options?: Record<string, unknown>) => string;
}): React.JSX.Element {
  return (
    <View style={styles.meal}>
      {showTitle ? <Text style={styles.mealTitle}>{mealTitle(meal, t)}</Text> : null}
      {meal.items.map((item, index) => (
        <Pressable key={`${meal.key}-${index}`} onPress={onPressItem ? () => onPressItem(item) : undefined}>
          <Text style={styles.item}>{itemLine(item, t)}</Text>
        </Pressable>
      ))}
      <Text style={styles.mealTotal}>{t('client.nutrition.mealKcal', { value: Math.round(meal.totals.caloriesKcal) })}</Text>
      {extra}
    </View>
  );
}

function mealTitle(meal: DayMealMacros, t: (key: string) => string): string {
  const category = meal.category ? t(`client.nutrition.category.${meal.category}`) : meal.name;
  const translated = meal.category && category === `client.nutrition.category.${meal.category}` ? meal.name : category;
  return meal.time ? `${translated} · ${meal.time}` : translated;
}

function itemLine(
  item: DayMealMacros['items'][number],
  t: (key: string, options?: Record<string, unknown>) => string,
): string {
  const amount = formatFoodAmount(item.amountGrams, item.servingUnit, t);
  const kcal = t('client.nutrition.mealKcal', { value: Math.round(item.totals.caloriesKcal) });
  return [formatFoodDisplayName(item.name), amount, kcal].filter(Boolean).join(' · ');
}

function formatMacro(item: MacroComparison, t: (key: string, options?: Record<string, unknown>) => string): string {
  const value = Math.round(item.value);
  const unit = item.key === 'caloriesKcal' ? t('client.nutrition.kcalUnit') : t('client.nutrition.gramsUnit');
  if (item.target == null || item.percent == null) return `${value} ${unit}`;
  return t('client.nutrition.ofTarget', { percent: item.percent, target: Math.round(item.target), unit, value });
}

function createStyles(planTheme: ClientPlanTheme) {
  const { colors: c } = planTheme;
  return StyleSheet.create({
    barBlock: { gap: 4 },
    barHeader: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'space-between' },
    barLabel: { color: c.textStrong, fontSize: 13, fontWeight: '700' },
    barLabelRow: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    barValue: { color: c.textMuted, fontSize: 12 },
    barValueOver: { color: c.orange, fontWeight: '700' },
    excessBadge: { backgroundColor: c.redSoft, borderRadius: c.radiusFull, paddingHorizontal: 8, paddingVertical: 2 },
    excessBadgeText: { color: c.red, fontSize: 11, fontWeight: '700' },
    card: {
      backgroundColor: c.bgCard,
      borderColor: c.border,
      borderRadius: c.radiusXl,
      borderWidth: 1,
      gap: 12,
      marginBottom: 16,
      marginHorizontal: 16,
      padding: 16,
    },
    fill: { backgroundColor: c.accent, borderRadius: c.radiusFull, height: 8 },
    fillOver: { backgroundColor: c.orange },
    item: { color: c.textMuted, fontSize: 13 },
    list: { gap: 12, paddingHorizontal: 16 },
    meal: {
      backgroundColor: c.bgCard,
      borderColor: c.border,
      borderRadius: c.radiusXl,
      borderWidth: 1,
      gap: 6,
      padding: 14,
    },
    mealTitle: { color: c.textStrong, fontSize: 15, fontWeight: '800' },
    mealTotal: { color: c.accentDark, fontSize: 12, fontWeight: '700' },
    track: { backgroundColor: c.bgSoft, borderRadius: c.radiusFull, height: 8, overflow: 'hidden' },
  });
}
