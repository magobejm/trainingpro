import React, { useState } from 'react';

import { Pressable, Text, View } from 'react-native';
import { Button, Modal, TextField } from '@trainerpro/ui';
import { QueryResult } from '../../components/AsyncStatus';
import '../../i18n';
import { type CreateCoachResult } from '../../data/hooks/useCoachMutations';
import { type CoachView } from '../../data/hooks/useCoachesQuery';

import { styles } from './CoachesScreen.styles';
import { MONO_FONT_PROPS } from '../../layout/font-props';
import { coachDisplayName } from './coach-display-name';

export type Translate = (key: string, options?: Record<string, unknown>) => string;

export function CreateCoachModal(props: {
  isLoading: boolean;
  onClose: () => void;
  onSubmit: (email: string) => void;
  t: (key: string) => string;
  visible: boolean;
}): React.JSX.Element {
  const [email, setEmail] = useState('');

  const handleSubmit = () => {
    const trimmed = email.trim();
    if (!trimmed) return;
    props.onSubmit(trimmed);
    setEmail('');
  };

  const handleClose = () => {
    setEmail('');
    props.onClose();
  };

  const canSubmit = email.trim().length > 0;
  return (
    <Modal
      closeLabel={props.t('common.close')}
      footer={
        <>
          <Button label={props.t('admin.coaches.createModal.cancel')} onPress={handleClose} variant="secondary" />
          <Button
            disabled={!canSubmit}
            label={
              props.isLoading ? props.t('admin.coaches.createModal.loading') : props.t('admin.coaches.createModal.submit')
            }
            loading={props.isLoading}
            onPress={handleSubmit}
          />
        </>
      }
      onClose={handleClose}
      size="sm"
      title={props.t('admin.coaches.createModal.title')}
      visible={props.visible}
    >
      <TextField
        autoCapitalize={'none'}
        autoComplete={'email'}
        keyboardType={'email-address'}
        label={props.t('admin.coaches.createModal.emailPlaceholder')}
        onChangeText={setEmail}
        value={email}
      />
    </Modal>
  );
}

export function ResultBanner(props: {
  onClose: () => void;
  onCopyPassword: (password: string) => void;
  passwordCopied: boolean;
  result: CreateCoachResult;
  t: (key: string) => string;
}): React.JSX.Element {
  const { temporaryPassword, userCreated } = props.result.credentials;
  return (
    <View style={styles.resultBanner}>
      <View style={styles.resultContent}>
        {userCreated && temporaryPassword ? (
          <>
            <Text style={styles.resultText}>{props.t('admin.coaches.createModal.successWithPassword')}</Text>
            <Text {...MONO_FONT_PROPS} style={styles.resultPassword}>
              {temporaryPassword}
            </Text>
            <Button
              label={
                props.passwordCopied
                  ? props.t('admin.coaches.createModal.passwordCopied')
                  : props.t('admin.coaches.createModal.copyPassword')
              }
              onPress={() => props.onCopyPassword(temporaryPassword)}
              size="sm"
              style={styles.copyButton}
              variant="secondary"
            />
          </>
        ) : (
          <Text style={styles.resultText}>{props.t('admin.coaches.createModal.success')}</Text>
        )}
      </View>
      <Button
        label={props.t('admin.coaches.createModal.dismiss')}
        onPress={props.onClose}
        size="sm"
        style={styles.resultClose}
        variant="ghost"
      />
    </View>
  );
}

export function readInitials(label: string): string {
  const words = label.split(/\s+/).filter((word) => word.length > 0);
  const first = words[0]?.[0];
  const second = words[1]?.[0];
  if (first && second) {
    return `${first}${second}`.toUpperCase();
  }
  const token = (words[0] ?? label).split('@')[0] ?? '';
  const [a, b] = token.replace(/[^a-zA-Z]/g, '').toUpperCase();
  return `${a ?? 'C'}${b ?? 'O'}`;
}

export function CoachActions(props: {
  coach: CoachView;
  onArchive: (coach: CoachView) => void;
  onClientEmails: (coach: CoachView) => void;
  onOpenChange: (open: boolean) => void;
  onReset: (coach: CoachView) => void;
  onToggle: (coach: CoachView) => void;
  t: Translate;
}): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const close = (): void => {
    setOpen(false);
    props.onOpenChange(false);
  };
  return (
    <View style={styles.actions}>
      <Button
        label={props.t('admin.coaches.actions')}
        onPress={() => {
          const next = !open;
          setOpen(next);
          props.onOpenChange(next);
        }}
        size="sm"
        variant="secondary"
      />
      {open ? (
        <View style={styles.menu}>
          <Pressable
            onPress={() => {
              close();
              props.onToggle(props.coach);
            }}
            style={styles.menuItem}
          >
            <Text style={styles.menuLabel}>{readToggleLabel(props.coach.isActive, props.t)}</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              close();
              props.onClientEmails(props.coach);
            }}
            style={styles.menuItem}
          >
            <Text style={styles.menuLabel}>{props.t('admin.coaches.clientEmails')}</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              close();
              props.onReset(props.coach);
            }}
            style={styles.menuItem}
          >
            <Text style={styles.menuLabel}>{props.t('admin.coaches.resetPassword')}</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              close();
              props.onArchive(props.coach);
            }}
            style={styles.menuItem}
          >
            <Text style={styles.menuDanger}>{props.t('admin.coaches.archive')}</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

export function ArchiveCoachModal(props: {
  coach: CoachView | null;
  isLoading: boolean;
  onClose: () => void;
  onConfirm: () => void;
  t: Translate;
}): React.JSX.Element {
  const name = props.coach ? coachDisplayName(props.coach.email) : '';
  return (
    <Modal
      closeLabel={props.t('common.close')}
      footer={
        <>
          <Button label={props.t('admin.coaches.createModal.cancel')} onPress={props.onClose} variant="secondary" />
          <Button
            label={props.t('admin.coaches.archiveModal.confirm')}
            loading={props.isLoading}
            onPress={props.onConfirm}
            variant="danger"
          />
        </>
      }
      onClose={props.onClose}
      size="sm"
      title={props.t('admin.coaches.archiveModal.title', { name })}
      visible={props.coach !== null}
    >
      <Text style={styles.subtitle}>{props.t('admin.coaches.archiveModal.body', { name })}</Text>
    </Modal>
  );
}

export function ResetCoachPasswordModal(props: {
  coach: CoachView | null;
  isLoading: boolean;
  onClose: () => void;
  onConfirm: () => void;
  t: Translate;
}): React.JSX.Element {
  const name = props.coach ? coachDisplayName(props.coach.email) : '';
  return (
    <Modal
      closeLabel={props.t('common.close')}
      footer={
        <>
          <Button label={props.t('admin.coaches.createModal.cancel')} onPress={props.onClose} variant="secondary" />
          <Button label={props.t('admin.coaches.resetModal.confirm')} loading={props.isLoading} onPress={props.onConfirm} />
        </>
      }
      onClose={props.onClose}
      size="sm"
      title={props.t('admin.coaches.resetModal.title', { name })}
      visible={props.coach !== null}
    >
      <Text style={styles.subtitle}>{props.t('admin.coaches.resetModal.body', { name })}</Text>
    </Modal>
  );
}

export function ResetPasswordBanner(props: {
  onClose: () => void;
  onCopyPassword: (password: string) => void;
  password: string;
  passwordCopied: boolean;
  t: Translate;
}): React.JSX.Element {
  return (
    <View style={styles.resultBanner}>
      <View style={styles.resultContent}>
        <Text style={styles.resultText}>{props.t('admin.coaches.resetModal.success')}</Text>
        <Text {...MONO_FONT_PROPS} style={styles.resultPassword}>
          {props.password}
        </Text>
        <Button
          label={
            props.passwordCopied
              ? props.t('admin.coaches.createModal.passwordCopied')
              : props.t('admin.coaches.createModal.copyPassword')
          }
          onPress={() => props.onCopyPassword(props.password)}
          size="sm"
          style={styles.copyButton}
          variant="secondary"
        />
      </View>
      <Button
        label={props.t('admin.coaches.createModal.dismiss')}
        onPress={props.onClose}
        size="sm"
        style={styles.resultClose}
        variant="ghost"
      />
    </View>
  );
}

export function ArchivedCoachActions(props: {
  coach: CoachView;
  onClientEmails: (coach: CoachView) => void;
  onReset: (coach: CoachView) => void;
  onRestore: (coachMembershipId: string) => void;
  t: Translate;
}): React.JSX.Element {
  return (
    <View style={styles.rowActions}>
      <Button
        label={props.t('admin.coaches.clientEmails')}
        onPress={() => props.onClientEmails(props.coach)}
        size="sm"
        variant="secondary"
      />
      <Button
        label={props.t('admin.coaches.resetPassword')}
        onPress={() => props.onReset(props.coach)}
        size="sm"
        variant="secondary"
      />
      <Button
        label={props.t('admin.coaches.restore')}
        onPress={() => props.onRestore(props.coach.coachMembershipId)}
        size="sm"
        variant="secondary"
      />
    </View>
  );
}

export function CoachClientEmailsModal(props: {
  coach: CoachView | null;
  emails: string[];
  error: unknown;
  isError: boolean;
  isLoading: boolean;
  onClose: () => void;
  onRetry: () => void;
  t: Translate;
}): React.JSX.Element {
  const name = props.coach ? coachDisplayName(props.coach.email) : '';
  return (
    <Modal
      closeLabel={props.t('common.close')}
      footer={<Button label={props.t('common.close')} onPress={props.onClose} variant="secondary" />}
      onClose={props.onClose}
      size="sm"
      title={props.t('admin.coaches.clientEmailsModal.title', { name })}
      visible={props.coach !== null}
    >
      <QueryResult
        emptyIllustration={'generic'}
        emptyTitle={props.t('admin.coaches.clientEmailsModal.empty')}
        error={props.error}
        isError={props.isError}
        isLoading={props.isLoading}
        itemCount={props.emails.length}
        onRetry={props.onRetry}
        skeleton={'rows'}
      >
        <View style={styles.list}>
          {props.emails.map((email) => (
            <Text key={email} style={styles.rowTitle}>
              {email}
            </Text>
          ))}
        </View>
      </QueryResult>
    </Modal>
  );
}

export function readStatusLabel(isActive: boolean, t: (key: string) => string): string {
  return isActive ? t('admin.coaches.status.active') : t('admin.coaches.status.inactive');
}

export function readToggleLabel(isActive: boolean, t: (key: string) => string): string {
  return isActive ? t('admin.coaches.deactivate') : t('admin.coaches.activate');
}
