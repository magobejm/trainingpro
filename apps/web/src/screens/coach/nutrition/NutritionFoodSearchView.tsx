import { QueryResult } from '../../../components/AsyncStatus';
import { HelpTopicLink } from '../../../features/help/HelpLinks';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SearchBar } from '@trainerpro/ui';
import { useLibraryFoodsQuery } from '../../../data/hooks/useLibraryQuery';
import type { Crumb } from '../../../layout/crumbs';
import { NutritionCrumbBar } from './nutrition-crumbs';
import { styles } from './nutrition.styles';

type Props = {
  crumbs: Crumb[];
  onOpenFoodDetail: (foodId: string) => void;
  onQueryChange: (query: string) => void;
  query: string;
};

export function NutritionFoodSearchView(props: Props): React.JSX.Element {
  const { t } = useTranslation();
  const foodsQuery = useLibraryFoodsQuery({ query: props.query });
  const foods = foodsQuery.data ?? [];
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <NutritionCrumbBar crumbs={props.crumbs} label={t('app.breadcrumb')} />
      <View style={styles.searchCard}>
        {!foodsQuery.isLoading && !foodsQuery.isError && foods.length === 0 ? <HelpTopicLink topicId={'nutrition'} /> : null}
        <Text style={styles.sectionTitle}>{t('coach.nutrition.hub.foodSearch')}</Text>
        <SearchBar
          onChangeText={props.onQueryChange}
          placeholder={t('coach.nutrition.hub.foodSearchPlaceholder')}
          value={props.query}
        />
        <QueryResult
          emptyIllustration={'library'}
          emptyTitle={t('coach.nutrition.hub.noFoods')}
          hasActiveFilter={Boolean(props.query.trim())}
          itemCount={foods.length}
          isLoading={foodsQuery.isLoading}
          isError={foodsQuery.isError}
          error={foodsQuery.error}
          onRetry={() => void foodsQuery.refetch()}
          onClearFilters={() => props.onQueryChange('')}
          skeleton={'rows'}
        />
        {foods.slice(0, 12).map((food) => (
          <Pressable key={food.id} onPress={() => props.onOpenFoodDetail(food.id)} style={styles.listItem}>
            <Text style={styles.cardTitle}>{food.name}</Text>
            <Text style={styles.cardMuted}>
              {[
                food.caloriesKcal != null ? `${food.caloriesKcal} kcal` : null,
                food.proteinG != null ? `P ${food.proteinG}g` : null,
                food.carbsG != null ? `C ${food.carbsG}g` : null,
                food.fatG != null ? `F ${food.fatG}g` : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}
