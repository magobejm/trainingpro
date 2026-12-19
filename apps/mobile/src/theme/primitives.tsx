import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { MobileTheme } from './light';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bottomNavPaddingBottom } from './safe-area';
import { useMobileTheme, useThemedStyles } from './theme';

const MODAL_ANIMATION = 'fade' as const;

type IconProps = { size?: number; color?: string };

function IconUser({ size = 20, color }: IconProps) {
  const { theme } = useMobileTheme();
  return <Text style={{ color: color ?? theme.accentText, fontSize: size }}>{'👤'}</Text>;
}
function IconUsers({ size = 22, color }: IconProps) {
  const { theme } = useMobileTheme();
  return <Text style={{ color: color ?? theme.textMuted, fontSize: size }}>{'👥'}</Text>;
}
function IconCalendar({ size = 18, color }: IconProps) {
  const { theme } = useMobileTheme();
  return <Text style={{ color: color ?? theme.textOnNavyMuted, fontSize: size }}>{'📅'}</Text>;
}
function IconChevron({ size = 18, color }: IconProps) {
  const { theme } = useMobileTheme();
  return <Text style={{ color: color ?? theme.accentMuted, fontSize: size, fontWeight: '700' }}>{'›'}</Text>;
}
function IconBack({ size = 20, color }: IconProps) {
  const { theme } = useMobileTheme();
  return <Text style={{ color: color ?? theme.text, fontSize: size, fontWeight: '700' }}>{'←'}</Text>;
}
function IconChat({ size = 22, color }: IconProps) {
  const { theme } = useMobileTheme();
  return <Text style={{ color: color ?? theme.textMuted, fontSize: size }}>{'💬'}</Text>;
}
function IconHome({ size = 24, color }: IconProps) {
  const { theme } = useMobileTheme();
  return <Text style={{ color: color ?? theme.textMuted, fontSize: size }}>{'🏠'}</Text>;
}
function IconRoutine({ size = 22, color }: IconProps) {
  const { theme } = useMobileTheme();
  return <Text style={{ color: color ?? theme.textMuted, fontSize: size }}>{'🏋️'}</Text>;
}
function IconNutrition({ size = 22, color }: IconProps) {
  const { theme } = useMobileTheme();
  return <Text style={{ color: color ?? theme.textMuted, fontSize: size }}>{'🍽️'}</Text>;
}
function IconMenu({ size = 22, color }: IconProps) {
  const { theme } = useMobileTheme();
  return <Text style={{ color: color ?? theme.textMuted, fontSize: size }}>{'☰'}</Text>;
}

export function Card(props: { children: React.ReactNode; style?: StyleProp<ViewStyle> }): React.JSX.Element {
  const ps = useThemedStyles(createPrimitiveStyles);
  return <View style={[ps.card, props.style]}>{props.children}</View>;
}

export function ActionCard(props: {
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
}): React.JSX.Element {
  const { theme } = useMobileTheme();
  const ps = useThemedStyles(createPrimitiveStyles);
  return (
    <Pressable
      disabled={props.disabled}
      onPress={props.onPress}
      style={({ pressed }) => [
        ps.actionCard,
        props.disabled && ps.actionCardDisabled,
        pressed && !props.disabled && ps.actionCardPressed,
      ]}
    >
      <View style={ps.actionIconWrap}>{props.icon}</View>
      <View style={ps.actionTextWrap}>
        <Text style={ps.actionTitle}>{props.title}</Text>
        {props.subtitle ? <Text style={ps.actionSubtitle}>{props.subtitle}</Text> : null}
      </View>
      <View style={ps.actionChevronWrap}>
        <IconChevron color={theme.accentText} />
      </View>
    </Pressable>
  );
}

export function StatSquare(props: { label: string; value: string | number | null }): React.JSX.Element {
  const ps = useThemedStyles(createPrimitiveStyles);
  return (
    <View style={ps.statSquare}>
      <Text style={ps.statValue}>{props.value ?? '–'}</Text>
      <Text style={ps.statLabel}>{props.label}</Text>
    </View>
  );
}

export function InfoButton(props: { label: string; onPress: () => void }): React.JSX.Element {
  const ps = useThemedStyles(createPrimitiveStyles);
  return (
    <Pressable onPress={props.onPress} style={({ pressed }) => [ps.infoButton, pressed && ps.infoButtonPressed]}>
      <Text style={ps.infoButtonText}>{props.label}</Text>
    </Pressable>
  );
}

export function Badge(props: { label: string; variant?: 'default' | 'success' | 'navy' }): React.JSX.Element {
  const ps = useThemedStyles(createPrimitiveStyles);
  const variant = props.variant ?? 'default';
  return (
    <View style={[ps.badge, variant === 'success' && ps.badgeSuccess, variant === 'navy' && ps.badgeNavy]}>
      <Text style={[ps.badgeText, variant === 'success' && ps.badgeTextSuccess, variant === 'navy' && ps.badgeTextNavy]}>
        {props.label}
      </Text>
    </View>
  );
}

export function IconButton(props: {
  onPress: () => void;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}): React.JSX.Element {
  const ps = useThemedStyles(createPrimitiveStyles);
  return (
    <Pressable onPress={props.onPress} style={[ps.iconButton, props.style]}>
      {props.children}
    </Pressable>
  );
}

export function BackHeader(props: { onBack: () => void; title?: string }): React.JSX.Element {
  const ps = useThemedStyles(createPrimitiveStyles);
  return (
    <View style={ps.backHeader}>
      <IconButton onPress={props.onBack}>
        <IconBack />
      </IconButton>
      {props.title ? <Text style={ps.backHeaderTitle}>{props.title}</Text> : null}
    </View>
  );
}

export type TabId = 'chat' | 'home' | 'more' | 'nutrition' | 'routine';

export function BottomNav<T extends string = TabId>(props: {
  active: T;
  onChange: (tab: T) => void;
  onPressIn?: (tab: T) => void;
  labels: Record<T, string>;
  items?: Array<{ id: T; icon: React.ReactNode }>;
}): React.JSX.Element {
  const { theme } = useMobileTheme();
  const ps = useThemedStyles(createPrimitiveStyles);
  const insets = useSafeAreaInsets();
  const activeColor = theme.accentText;
  const idleColor = theme.textMuted;
  return (
    <View
      style={[ps.bottomNavWrap, props.items && ps.coachBottomNav, { paddingBottom: bottomNavPaddingBottom(insets.bottom) }]}
    >
      <View style={ps.bottomNav}>
        {(
          props.items ?? [
            { id: 'home' as T, icon: <IconHome color={props.active === 'home' ? activeColor : idleColor} /> },
            { id: 'routine' as T, icon: <IconRoutine color={props.active === 'routine' ? activeColor : idleColor} /> },
            { id: 'nutrition' as T, icon: <IconNutrition color={props.active === 'nutrition' ? activeColor : idleColor} /> },
            { id: 'chat' as T, icon: <IconChat color={props.active === 'chat' ? activeColor : idleColor} /> },
            { id: 'more' as T, icon: <IconMenu color={props.active === 'more' ? activeColor : idleColor} /> },
          ]
        ).map((item) => (
          <NavItem
            key={item.id}
            active={props.active === item.id}
            icon={item.icon}
            label={props.labels[item.id]}
            onPress={() => props.onChange(item.id)}
            onPressIn={props.onPressIn ? () => props.onPressIn?.(item.id) : undefined}
          />
        ))}
      </View>
    </View>
  );
}

function NavItem(props: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onPress: () => void;
  onPressIn?: () => void;
}): React.JSX.Element {
  const ps = useThemedStyles(createPrimitiveStyles);
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: props.active }}
      onPress={props.onPress}
      onPressIn={props.onPressIn}
      style={ps.navItem}
    >
      {props.icon}
      <Text style={[ps.navLabel, props.active && ps.navLabelActive]}>{props.label}</Text>
    </Pressable>
  );
}

export function AppModal(props: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  confirmLabel?: string;
  onConfirm?: () => void;
}): React.JSX.Element {
  const ps = useThemedStyles(createPrimitiveStyles);
  return (
    <Modal animationType={MODAL_ANIMATION} onRequestClose={props.onClose} transparent visible={props.visible}>
      <View style={ps.modalOverlay}>
        <View style={ps.modalCard}>
          <View style={ps.modalHeader}>
            <Text style={ps.modalTitle}>{props.title}</Text>
            <Pressable onPress={props.onClose} style={ps.modalCloseBtn}>
              <Text style={ps.modalCloseText}>{'✕'}</Text>
            </Pressable>
          </View>
          <ScrollView style={ps.modalBody} contentContainerStyle={ps.modalBodyInner}>
            {props.children}
          </ScrollView>
          {props.onConfirm ? (
            <View style={ps.modalFooter}>
              <Pressable onPress={props.onConfirm} style={ps.modalConfirmBtn}>
                <Text style={ps.modalConfirmText}>{props.confirmLabel ?? 'OK'}</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

export function ScreenRoot(props: { children: React.ReactNode; style?: StyleProp<ViewStyle> }): React.JSX.Element {
  const ps = useThemedStyles(createPrimitiveStyles);
  return <View style={[ps.screenRoot, props.style]}>{props.children}</View>;
}

export function PrimaryButton(props: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'success' | 'danger';
}): React.JSX.Element {
  const ps = useThemedStyles(createPrimitiveStyles);
  const variant = props.variant ?? 'primary';
  return (
    <Pressable
      disabled={props.disabled}
      onPress={props.onPress}
      style={[
        ps.primaryBtn,
        variant === 'success' && ps.primaryBtnSuccess,
        variant === 'danger' && ps.primaryBtnDanger,
        props.disabled && ps.primaryBtnDisabled,
      ]}
    >
      <Text style={ps.primaryBtnText}>{props.label}</Text>
    </Pressable>
  );
}

export { IconUser, IconUsers, IconCalendar, IconChevron, IconBack, IconChat, IconHome, IconMenu };

function createCardStyles(t: MobileTheme) {
  return {
    screenRoot: { backgroundColor: t.bgSoft, flex: 1 },
    card: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      shadowColor: t.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.12,
      shadowRadius: 8,
    },
    actionCard: {
      alignItems: 'center' as const,
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      flexDirection: 'row' as const,
      gap: 16,
      padding: 20,
    },
    actionCardPressed: { backgroundColor: t.bgSoft },
    actionCardDisabled: { opacity: 0.6 },
    actionIconWrap: {
      alignItems: 'center' as const,
      backgroundColor: t.accentSoft,
      borderRadius: t.radiusMd,
      height: 56,
      justifyContent: 'center' as const,
      width: 56,
    },
    actionTextWrap: { flex: 1, gap: 2 },
    actionTitle: { color: t.textStrong, fontSize: 17, fontWeight: '600' as const },
    actionSubtitle: { color: t.textMuted, fontSize: 14, marginTop: 2 },
    actionChevronWrap: {
      alignItems: 'center' as const,
      backgroundColor: t.accentSoft,
      borderRadius: t.radiusFull,
      height: 32,
      justifyContent: 'center' as const,
      width: 32,
    },
    statSquare: {
      alignItems: 'center' as const,
      aspectRatio: 1,
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusLg,
      borderWidth: 1,
      flex: 1,
      justifyContent: 'center' as const,
      padding: 8,
    },
    statValue: { color: t.textStrong, fontSize: 18, fontWeight: '800' as const },
    statLabel: {
      color: t.textMuted,
      fontSize: 9,
      fontWeight: '700' as const,
      letterSpacing: 0.5,
      marginTop: 4,
      textAlign: 'center' as const,
      textTransform: 'uppercase' as const,
    },
    infoButton: {
      alignItems: 'center' as const,
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      justifyContent: 'center' as const,
      minHeight: 80,
      padding: 16,
    },
    infoButtonPressed: { backgroundColor: t.bgSoft },
    infoButtonText: {
      color: t.text,
      fontSize: 14,
      fontWeight: '600' as const,
      lineHeight: 18,
      textAlign: 'center' as const,
    },
  };
}

function createChromeStyles(t: MobileTheme) {
  return {
    badge: {
      alignSelf: 'flex-start' as const,
      backgroundColor: t.accentSoft,
      borderRadius: t.radiusSm,
      paddingHorizontal: 8,
      paddingVertical: 4,
    },
    badgeSuccess: { backgroundColor: t.emeraldSoft },
    badgeNavy: { backgroundColor: t.bgNavy },
    badgeText: { color: t.accentText, fontSize: 11, fontWeight: '700' as const },
    badgeTextSuccess: { color: t.success },
    badgeTextNavy: { color: t.textOnNavy },
    iconButton: {
      alignItems: 'center' as const,
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusFull,
      borderWidth: 1,
      height: 40,
      justifyContent: 'center' as const,
      width: 40,
    },
    backHeader: {
      alignItems: 'center' as const,
      flexDirection: 'row' as const,
      gap: 12,
      paddingHorizontal: 24,
      paddingTop: 24,
      paddingBottom: 8,
    },
    backHeaderTitle: { color: t.textStrong, flex: 1, fontSize: 18, fontWeight: '800' as const },
    bottomNavWrap: {
      backgroundColor: t.bgCard,
      borderTopColor: t.border,
      borderTopWidth: 1,
      bottom: 0,
      left: 0,
      paddingBottom: 16,
      paddingHorizontal: 12,
      paddingTop: 10,
      position: 'absolute' as const,
      right: 0,
    },
    bottomNav: {
      backgroundColor: 'transparent',
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
    },
    coachBottomNav: {
      position: 'relative' as const,
      backgroundColor: t.bgCard,
      borderTopColor: t.border,
      borderTopWidth: 1,
      paddingHorizontal: 8,
      paddingTop: 10,
    },
    navItem: { alignItems: 'center' as const, gap: 4, minWidth: 44, minHeight: 44, padding: 4 },
    navLabel: { color: t.textMuted, fontSize: 10, fontWeight: '600' as const },
    navLabelActive: { color: t.accentText },
  };
}

function createModalAndButtonStyles(t: MobileTheme) {
  return {
    modalOverlay: {
      alignItems: 'center' as const,
      backgroundColor: t.overlay,
      flex: 1,
      justifyContent: 'center' as const,
      padding: 24,
    },
    modalCard: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      maxHeight: '85%' as const,
      overflow: 'hidden' as const,
      width: '100%' as const,
    },
    modalHeader: {
      alignItems: 'center' as const,
      backgroundColor: t.bgSoft,
      borderBottomColor: t.border,
      borderBottomWidth: 1,
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      padding: 16,
    },
    modalTitle: { color: t.textStrong, flex: 1, fontSize: 16, fontWeight: '800' as const },
    modalCloseBtn: { padding: 8 },
    modalCloseText: { color: t.textMuted, fontSize: 18 },
    modalBody: { maxHeight: 360 },
    modalBodyInner: { padding: 16 },
    modalFooter: { borderTopColor: t.border, borderTopWidth: 1, padding: 16 },
    modalConfirmBtn: {
      alignItems: 'center' as const,
      backgroundColor: t.accent,
      borderRadius: t.radiusMd,
      paddingVertical: 14,
    },
    modalConfirmText: { color: t.textOnNavy, fontWeight: '800' as const },
    primaryBtn: {
      alignItems: 'center' as const,
      backgroundColor: t.accent,
      borderRadius: t.radiusMd,
      paddingVertical: 16,
    },
    primaryBtnSuccess: { backgroundColor: t.emeraldBg },
    primaryBtnDanger: { backgroundColor: t.redBg },
    primaryBtnDisabled: { opacity: 0.5 },
    primaryBtnText: { color: t.textOnNavy, fontSize: 16, fontWeight: '800' as const },
  };
}

function createPrimitiveStyles(t: MobileTheme) {
  return StyleSheet.create({
    ...createCardStyles(t),
    ...createChromeStyles(t),
    ...createModalAndButtonStyles(t),
  });
}
