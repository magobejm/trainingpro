import React, { useCallback, useEffect, useState } from 'react';
import { TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';

type Props = {
  onChange: (value: string) => void;
  value: string;
};

export function LibrarySearchBar({ value, onChange }: Props): React.JSX.Element {
  const { t } = useTranslation();
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const [local, setLocal] = useState(value);

  const stableOnChange = useCallback((v: string) => onChange(v), [onChange]);

  useEffect(() => {
    const timer = setTimeout(() => stableOnChange(local), 350);
    return () => clearTimeout(timer);
  }, [local, stableOnChange]);

  return (
    <View style={styles.wrapper}>
      <TextInput
        onChangeText={setLocal}
        placeholder={t('client.library.searchPlaceholder')}
        placeholderTextColor={theme.textMuted}
        style={styles.input}
        value={local}
      />
    </View>
  );
}

const createStyles = (t: MobileTheme) => ({
  input: {
    backgroundColor: t.bgCard,
    borderRadius: 12,
    color: t.textStrong,
    flex: 1,
    fontSize: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  wrapper: {
    backgroundColor: t.bgCard,
    borderColor: t.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row' as const,
    marginBottom: 12,
    marginHorizontal: 16,
  },
});
