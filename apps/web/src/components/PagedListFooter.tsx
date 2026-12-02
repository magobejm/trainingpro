import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { Button, colors, fontSize, space } from '@trainerpro/ui';

export type PagedListFooterProps = {
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  isFetchNextPageError?: boolean;
  onLoadMore: () => void;
};

export function PagedListFooter(props: PagedListFooterProps): React.JSX.Element | null {
  const { t } = useTranslation();
  if (props.isFetchingNextPage) {
    return (
      <View style={styles.footer}>
        <Text style={styles.loadingText}>{t('common.loadingMore')}</Text>
      </View>
    );
  }
  if (props.isFetchNextPageError) {
    return (
      <View style={styles.footer}>
        <Button label={t('common.retry')} onPress={props.onLoadMore} size="sm" variant="secondary" />
      </View>
    );
  }
  if (props.hasNextPage) {
    return (
      <View style={styles.footer}>
        <Button label={t('common.loadMore')} onPress={props.onLoadMore} size="sm" variant="secondary" />
      </View>
    );
  }
  return null;
}

const styles = StyleSheet.create({
  footer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: space.lg,
  },
  loadingText: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    fontWeight: '600',
  },
});
