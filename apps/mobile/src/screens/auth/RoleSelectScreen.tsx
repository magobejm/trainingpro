import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import '../../i18n';
import { defaultRole } from '@trainerpro/shared';
import type { ActiveRole } from '../../data/api-client';
import { useMeQuery } from '../../data/hooks/useMeQuery';
import { useAuthStore } from '../../store/auth.store';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';

export function RoleSelectScreen(): React.JSX.Element {
  const vm = useRoleSelectViewModel();
  return <RoleSelectCard {...vm} />;
}

function useRoleSelectViewModel() {
  const { t } = useTranslation();
  const meQuery = useMeQuery();
  const availableRoles = useAuthStore((state) => state.availableRoles);
  const setActiveRole = useAuthStore((state) => state.setActiveRole);
  const hasRoles = availableRoles.length > 0;
  const [picked, setPicked] = React.useState<ActiveRole | null>(null);
  // The role with the least privilege is marked until the person picks another one.
  const activeRole = picked && availableRoles.includes(picked) ? picked : defaultRole(availableRoles, 'mobile');
  const onContinue = (): void => {
    if (activeRole) setActiveRole(activeRole);
  };
  const isLoading = meQuery.isPending && !hasRoles;
  return { activeRole, availableRoles, hasRoles, isLoading, onContinue, onSelectRole: setPicked, t };
}

type RoleSelectCardProps = ReturnType<typeof useRoleSelectViewModel>;

function RoleSelectCard(props: RoleSelectCardProps): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.page}>
      <View style={styles.hero}>
        <View style={styles.logoWrap}>
          <Text style={styles.logoEmoji}>{'👤'}</Text>
        </View>
        <Text style={styles.appName}>{props.t('app.title')}</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.title}>{props.t('auth.roleSelect.title')}</Text>
        <Text style={styles.subtitle}>{props.t('auth.roleSelect.subtitle')}</Text>
        <RoleOptions {...props} />
      </View>
    </View>
  );
}

function RoleOptions(props: RoleSelectCardProps): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  if (props.isLoading) {
    return <Text style={styles.empty}>{props.t('auth.roleSelect.loading')}</Text>;
  }
  if (!props.hasRoles) {
    return <Text style={styles.empty}>{props.t('auth.roleSelect.empty')}</Text>;
  }
  return (
    <View style={styles.list}>
      {props.availableRoles.map((role) => (
        <RoleOption
          isActive={role === props.activeRole}
          key={role}
          label={props.t(`auth.role.${role}`)}
          onPress={() => props.onSelectRole(role)}
        />
      ))}
      <Pressable accessibilityRole={'button'} onPress={props.onContinue} style={styles.continueButton}>
        <Text style={styles.continueLabel}>{props.t('auth.roleSelect.continue')}</Text>
      </Pressable>
    </View>
  );
}

type RoleOptionProps = {
  isActive: boolean;
  label: string;
  onPress: () => void;
};

function RoleOption(props: RoleOptionProps): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable onPress={props.onPress} style={[styles.roleButton, props.isActive ? styles.roleButtonActive : null]}>
      <Text style={[styles.roleLabel, props.isActive ? styles.roleLabelActive : null]}>{props.label}</Text>
    </Pressable>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    page: {
      alignItems: 'center',
      backgroundColor: t.bgSoft,
      flex: 1,
      justifyContent: 'center',
      padding: 24,
    },
    hero: {
      alignItems: 'center',
      marginBottom: 28,
    },
    logoWrap: {
      alignItems: 'center',
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      height: 72,
      justifyContent: 'center',
      marginBottom: 12,
      width: 72,
    },
    logoEmoji: {
      fontSize: 36,
    },
    appName: {
      color: t.textStrong,
      fontSize: 24,
      fontWeight: '800',
    },
    card: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      maxWidth: 420,
      padding: 24,
      shadowColor: t.shadow,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
      width: '100%',
    },
    continueButton: {
      alignItems: 'center',
      backgroundColor: t.accent,
      borderRadius: t.radiusMd,
      marginTop: 6,
      paddingVertical: 14,
    },
    continueLabel: {
      color: t.textOnNavy,
      fontSize: 15,
      fontWeight: '800',
    },
    empty: {
      color: t.textMuted,
      fontSize: 14,
    },
    list: {
      gap: 10,
    },
    roleButton: {
      backgroundColor: t.bgSoft,
      borderColor: t.border,
      borderRadius: t.radiusMd,
      borderWidth: 1,
      paddingHorizontal: 16,
      paddingVertical: 14,
    },
    roleButtonActive: {
      backgroundColor: t.accent,
      borderColor: t.accent,
    },
    roleLabel: {
      color: t.textStrong,
      fontSize: 15,
      fontWeight: '700',
      textAlign: 'center',
    },
    roleLabelActive: {
      color: t.textOnNavy,
    },
    subtitle: {
      color: t.textMuted,
      fontSize: 14,
      lineHeight: 20,
      marginBottom: 16,
    },
    title: {
      color: t.textStrong,
      fontSize: 22,
      fontWeight: '800',
      marginBottom: 8,
    },
  });
}
