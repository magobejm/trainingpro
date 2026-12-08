import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge, Button, colors, fontSize, radius, space, type BadgeTone } from '@trainerpro/ui';
import type { ClientView } from '../../../../data/hooks/useClientsQuery';
import type { ClientAssignmentStatus } from './save-routine-modal.logic';

const CHECK_ICON = '✓';

type Translate = (k: string, opts?: Record<string, unknown>) => string;

export type SaveRoutineClientRowProps = {
  client: ClientView;
  status: ClientAssignmentStatus;
  isSelected: boolean;
  isConfirmingUnassign: boolean;
  isUnassigning: boolean;
  isBusy: boolean;
  onSelect: () => void;
  onRequestUnassign: () => void;
  onCancelUnassign: () => void;
  onConfirmUnassign: () => void;
  t: Translate;
};

function statusBadgeProps(status: ClientAssignmentStatus, t: Translate): { label: string; tone: BadgeTone } {
  if (status.relation === 'none') {
    return { label: t('coach.routine.saveModal.noActiveRoutine'), tone: 'neutral' };
  }
  if (status.relation === 'same') {
    return { label: t('coach.routine.saveModal.sameRoutineBadge'), tone: 'primary' };
  }
  const label = status.currentRoutineName
    ? t('coach.routine.saveModal.activeRoutine', { routine: status.currentRoutineName })
    : t('coach.routine.saveModal.activeRoutineUnknown');
  return { label, tone: 'warning' };
}

export function SaveRoutineClientRow(props: SaveRoutineClientRowProps): React.JSX.Element {
  const {
    client,
    status,
    isSelected,
    isConfirmingUnassign,
    isUnassigning,
    isBusy,
    onSelect,
    onRequestUnassign,
    onCancelUnassign,
    onConfirmUnassign,
    t,
  } = props;

  const fullName = `${client.firstName} ${client.lastName}`.trim();
  const initials = `${client.firstName[0] ?? ''}${client.lastName[0] ?? ''}`.toUpperCase();
  const badge = statusBadgeProps(status, t);
  const confirmMessage = status.currentRoutineName
    ? t('coach.routine.saveModal.unassignConfirm', { client: fullName, routine: status.currentRoutineName })
    : t('coach.routine.saveModal.unassignConfirmUnknown', { client: fullName });

  return (
    <View style={[styles.clientRowWrap, isSelected && styles.clientRowSelected]}>
      <View style={styles.clientRowTop}>
        <Pressable accessibilityRole="button" disabled={isBusy} onPress={onSelect} style={styles.clientRowMain}>
          <View style={[styles.avatar, isSelected && styles.avatarSelected]}>
            {client.avatarUrl ? (
              <Image source={{ uri: client.avatarUrl }} style={styles.avatarImage} />
            ) : (
              <Text style={[styles.avatarText, isSelected && styles.avatarTextSelected]}>{initials}</Text>
            )}
          </View>
          <View style={styles.clientInfo}>
            <Text numberOfLines={1} style={[styles.clientName, isSelected && styles.clientNameSelected]}>
              {fullName}
            </Text>
            <Badge label={badge.label} tone={badge.tone} />
          </View>
          {isSelected ? <Text style={styles.checkIcon}>{CHECK_ICON}</Text> : null}
        </Pressable>
        {status.relation !== 'none' ? (
          <Button
            disabled={isBusy}
            label={t('coach.routine.saveModal.unassign')}
            onPress={onRequestUnassign}
            size="sm"
            variant="secondary"
          />
        ) : null}
      </View>
      {isConfirmingUnassign ? (
        <View style={styles.confirmBar}>
          <Text style={styles.confirmText}>{confirmMessage}</Text>
          <View style={styles.confirmActions}>
            <Button
              disabled={isUnassigning}
              label={t('common.cancel')}
              onPress={onCancelUnassign}
              size="sm"
              variant="secondary"
            />
            <Button
              label={t('coach.routine.saveModal.unassignConfirmAction')}
              loading={isUnassigning}
              onPress={onConfirmUnassign}
              size="sm"
              variant="danger"
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  clientRowWrap: {
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: space.sm,
    paddingHorizontal: space.sm,
    paddingVertical: space.sm,
  },
  clientRowSelected: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryBorder,
  },
  clientRowTop: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: space.sm,
  },
  clientRowMain: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: space.md,
    minWidth: 0,
    paddingVertical: space.xs,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: colors.border,
    borderRadius: 18,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  avatarSelected: { backgroundColor: colors.primary },
  avatarImage: { borderRadius: 18, height: 36, width: 36 },
  avatarText: { color: colors.textMuted, fontSize: fontSize.sm, fontWeight: '600' },
  avatarTextSelected: { color: colors.onPrimary },
  clientInfo: { flex: 1, gap: space.xs, minWidth: 0 },
  clientName: { color: colors.text, fontSize: fontSize.sm, fontWeight: '500' },
  clientNameSelected: { color: colors.primaryHover, fontWeight: '600' },
  checkIcon: { color: colors.primaryHover, fontSize: fontSize.md, fontWeight: '700' },
  confirmBar: {
    backgroundColor: colors.warningSoft,
    borderColor: colors.warning,
    borderRadius: radius.sm,
    borderWidth: 1,
    gap: space.sm,
    padding: space.sm,
  },
  confirmText: {
    color: colors.text,
    fontSize: fontSize.xs,
    fontWeight: '600',
    lineHeight: 16,
  },
  confirmActions: {
    flexDirection: 'row',
    gap: space.sm,
    justifyContent: 'flex-end',
  },
});
