import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useFormatDate } from '../../i18n/useFormatDate';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Button, useToast } from '@trainerpro/ui';
import type { CreateCoachPayload } from '@trainerpro/shared';
import { QueryResult } from '../../components/AsyncStatus';
import '../../i18n';
import {
  useArchiveCoachMutation,
  useCreateCoachMutation,
  useResetCoachPasswordMutation,
  useRestoreCoachMutation,
  useToggleCoachMutation,
  type CreateCoachResult,
} from '../../data/hooks/useCoachMutations';
import { useArchivedCoachesQuery, useCoachesQuery, type CoachView } from '../../data/hooks/useCoachesQuery';
import { styles } from './CoachesScreen.styles';

import { CoachMetricsCard } from './AdminInsights';
import { coachName } from './coach-display-name';
import {
  ArchiveCoachModal,
  ArchivedCoachActions,
  CoachActions,
  CoachClientEmailsModal,
  CreateCoachModal,
  readInitials,
  readStatusLabel,
  ResetCoachPasswordModal,
  ResetPasswordBanner,
  ResultBanner,
  type Translate,
} from './CoachesScreen.modal';
import { useCoachClientEmails } from './useCoachClientEmails';

type Tab = 'active' | 'archived';

export function CoachesScreen(): React.JSX.Element {
  const vm = useCoachesViewModel();
  return <CoachesView {...vm} />;
}

function useCoachesViewModel() {
  const { t } = useTranslation();
  const coachesQuery = useCoachesQuery();
  const archivedQuery = useArchivedCoachesQuery();
  const toggleMutation = useToggleCoachMutation();
  const archiveMutation = useArchiveCoachMutation();
  const restoreMutation = useRestoreCoachMutation();
  const createMutation = useCreateCoachMutation();
  const [activeTab, setActiveTab] = useState<Tab>('active');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createResult, setCreateResult] = useState<CreateCoachResult | null>(null);
  const [passwordCopied, setPasswordCopied] = useState(false);
  const [pendingArchive, setPendingArchive] = useState<CoachView | null>(null);
  const toast = useToast();
  const reset = useCoachPasswordReset(() => toast.error(t('common.mutationError')));
  const clientEmails = useCoachClientEmails();

  const refetchArchived = archivedQuery.refetch;
  useEffect(() => {
    if (activeTab === 'archived') {
      void refetchArchived();
    }
  }, [activeTab, refetchArchived]);

  const activeItems = coachesQuery.data ?? [];
  const archivedItems = archivedQuery.data ?? [];

  const feedback = {
    onSuccess: () => {
      toast.success(t('common.mutationSuccess'));
    },
    onError: () => {
      toast.error(t('common.mutationError'));
    },
  };
  const onArchive = (coachMembershipId: string) => archiveMutation.mutate(coachMembershipId, feedback);
  const onConfirmArchive = () => {
    if (!pendingArchive) {
      return;
    }
    onArchive(pendingArchive.coachMembershipId);
    setPendingArchive(null);
  };
  const onToggle = (coach: CoachView) =>
    toggleMutation.mutate({ coachMembershipId: coach.coachMembershipId, isActive: coach.isActive }, feedback);
  const onRestore = (coachMembershipId: string) => restoreMutation.mutate(coachMembershipId, feedback);

  const onSubmitCreate = (input: CreateCoachPayload) => {
    createMutation.mutate(input, {
      onError: feedback.onError,
      onSuccess: (result) => {
        setCreateResult(result);
        toast.success(t('admin.coaches.createModal.success'));
        setShowCreateModal(false);
      },
    });
  };

  const onCopyPassword = (password: string) => {
    const scope = globalThis as { navigator?: { clipboard?: { writeText?: (t: string) => Promise<void> } } };
    void scope.navigator?.clipboard?.writeText?.(password);
    setPasswordCopied(true);
    setTimeout(() => setPasswordCopied(false), 2000);
  };

  const onDismissResult = () => setCreateResult(null);

  return {
    activeItems,
    activeTab,
    archivedItems,
    archivedQuery,
    coachesQuery,
    createMutation,
    createResult,
    archivePending: archiveMutation.isPending,
    onArchive,
    onConfirmArchive,
    onCopyPassword,
    pendingArchive,
    setPendingArchive,
    onDismissResult,
    onRestore,
    onSubmitCreate,
    onToggle,
    passwordCopied,
    ...clientEmails,
    ...reset,
    setActiveTab,
    setShowCreateModal,
    showCreateModal,
    t,
    totalCount: activeItems.length + archivedItems.length,
  };
}

function useCoachPasswordReset(onError: () => void) {
  const resetMutation = useResetCoachPasswordMutation();
  const [pendingReset, setPendingReset] = useState<CoachView | null>(null);
  const [resetPassword, setResetPassword] = useState<null | string>(null);
  const onConfirmReset = () => {
    if (!pendingReset) {
      return;
    }
    resetMutation.mutate(pendingReset.coachMembershipId, {
      onError,
      onSuccess: (result) => {
        setResetPassword(result.temporaryPassword);
        setPendingReset(null);
      },
    });
  };
  return {
    onConfirmReset,
    onDismissReset: () => setResetPassword(null),
    pendingReset,
    resetPassword,
    resetPending: resetMutation.isPending,
    setPendingReset,
  };
}

type ViewProps = ReturnType<typeof useCoachesViewModel>;

function CoachesView(props: ViewProps): React.JSX.Element {
  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps={'handled'}>
      <View style={styles.container}>
        <Header
          activeCount={props.coachesQuery.isLoading ? undefined : props.activeItems.filter((c) => c.isActive).length}
          onCreatePress={() => props.setShowCreateModal(true)}
          t={props.t}
          totalCount={props.coachesQuery.isLoading || props.archivedQuery.isLoading ? undefined : props.totalCount}
        />
        <CoachMetricsCard t={props.t} />
        <TabBar activeTab={props.activeTab} onSelect={props.setActiveTab} t={props.t} />
        {props.activeTab === 'active' ? (
          <ActiveList
            error={props.coachesQuery.error}
            isError={props.coachesQuery.isError}
            isLoading={props.coachesQuery.isLoading}
            items={props.activeItems}
            onArchive={props.setPendingArchive}
            onClientEmails={props.setPendingEmails}
            onCreate={() => props.setShowCreateModal(true)}
            onReset={props.setPendingReset}
            onRetry={() => void props.coachesQuery.refetch()}
            onToggle={props.onToggle}
            t={props.t}
          />
        ) : (
          <ArchivedList
            error={props.archivedQuery.error}
            isError={props.archivedQuery.isError}
            isLoading={props.archivedQuery.isLoading}
            items={props.archivedItems}
            onClientEmails={props.setPendingEmails}
            onReset={props.setPendingReset}
            onRestore={props.onRestore}
            onRetry={() => void props.archivedQuery.refetch()}
            t={props.t}
          />
        )}
      </View>
      <CreateCoachModal
        isLoading={props.createMutation.isPending}
        onClose={() => props.setShowCreateModal(false)}
        onSubmit={props.onSubmitCreate}
        t={props.t}
        visible={props.showCreateModal}
      />
      <ArchiveCoachModal
        coach={props.pendingArchive}
        isLoading={props.archivePending}
        onClose={() => props.setPendingArchive(null)}
        onConfirm={props.onConfirmArchive}
        t={props.t}
      />
      <ResetCoachPasswordModal
        coach={props.pendingReset}
        isLoading={props.resetPending}
        onClose={() => props.setPendingReset(null)}
        onConfirm={props.onConfirmReset}
        t={props.t}
      />
      <CoachClientEmailsModal
        coach={props.pendingEmails}
        emails={props.clientEmails}
        error={props.clientEmailsError}
        isError={props.clientEmailsIsError}
        isLoading={props.clientEmailsLoading}
        onClose={() => props.setPendingEmails(null)}
        onRetry={props.onRetryClientEmails}
        t={props.t}
      />
      {props.createResult && (
        <ResultBanner
          onClose={props.onDismissResult}
          onCopyPassword={props.onCopyPassword}
          passwordCopied={props.passwordCopied}
          result={props.createResult}
          t={props.t}
        />
      )}
      {props.resetPassword ? (
        <ResetPasswordBanner
          onClose={props.onDismissReset}
          onCopyPassword={props.onCopyPassword}
          password={props.resetPassword}
          passwordCopied={props.passwordCopied}
          t={props.t}
        />
      ) : null}
    </ScrollView>
  );
}

function Header(props: {
  activeCount?: number;
  onCreatePress: () => void;
  t: Translate;
  totalCount?: number;
}): React.JSX.Element {
  const formatCount = (value: number | undefined) => (value === undefined ? '—' : String(value));
  return (
    <View style={styles.hero}>
      <View style={styles.heroTop}>
        <View style={styles.heroTitles}>
          <Text style={styles.title}>{props.t('admin.coaches.title')}</Text>
          <Text style={styles.subtitle}>{props.t('admin.coaches.subtitle')}</Text>
        </View>
        <Button label={props.t('admin.coaches.create')} onPress={props.onCreatePress} />
      </View>
      <View style={styles.pillsRow}>
        <Pill label={props.t('admin.coaches.total')} value={formatCount(props.totalCount)} />
        <Pill label={props.t('admin.coaches.status.active')} value={formatCount(props.activeCount)} />
      </View>
    </View>
  );
}

function Pill(props: { label: string; value: string }): React.JSX.Element {
  return (
    <View style={styles.pill}>
      <Text style={styles.pillLabel}>{props.label}</Text>
      <Text style={styles.pillValue}>{props.value}</Text>
    </View>
  );
}

function TabBar(props: { activeTab: Tab; onSelect: (tab: Tab) => void; t: Translate }): React.JSX.Element {
  return (
    <View style={styles.tabBar}>
      <TabButton
        active={props.activeTab === 'active'}
        label={props.t('admin.coaches.tabs.active')}
        onPress={() => props.onSelect('active')}
      />
      <TabButton
        active={props.activeTab === 'archived'}
        label={props.t('admin.coaches.tabs.archived')}
        onPress={() => props.onSelect('archived')}
      />
    </View>
  );
}

function TabButton(props: { active: boolean; label: string; onPress: () => void }): React.JSX.Element {
  return (
    <Pressable onPress={props.onPress} style={[styles.tabButton, props.active && styles.tabButtonActive]}>
      <Text style={[styles.tabButtonLabel, props.active && styles.tabButtonLabelActive]}>{props.label}</Text>
    </Pressable>
  );
}

function ActiveList(props: {
  error: unknown;
  isError: boolean;
  isLoading: boolean;
  items: CoachView[];
  onArchive: (coach: CoachView) => void;
  onClientEmails: (coach: CoachView) => void;
  onCreate: () => void;
  onReset: (coach: CoachView) => void;
  onRetry: () => void;
  onToggle: (coach: CoachView) => void;
  t: Translate;
}): React.JSX.Element {
  return (
    <QueryResult
      emptyActionLabel={props.t('admin.coaches.create')}
      emptyIllustration={'generic'}
      emptyTitle={props.t('admin.coaches.empty')}
      error={props.error}
      isError={props.isError}
      isLoading={props.isLoading}
      itemCount={props.items.length}
      onEmptyAction={props.onCreate}
      onRetry={props.onRetry}
      skeleton={'rows'}
    >
      <View style={styles.list}>
        {props.items.map((coach, index) => (
          <CoachRow
            coach={coach}
            isNearListEnd={props.items.length > 1 && index >= props.items.length - 2}
            key={coach.coachMembershipId}
            onArchive={props.onArchive}
            onClientEmails={props.onClientEmails}
            onReset={props.onReset}
            onToggle={props.onToggle}
            t={props.t}
          />
        ))}
      </View>
    </QueryResult>
  );
}

function ArchivedList(props: {
  error: unknown;
  isError: boolean;
  isLoading: boolean;
  items: CoachView[];
  onClientEmails: (coach: CoachView) => void;
  onReset: (coach: CoachView) => void;
  onRestore: (id: string) => void;
  onRetry: () => void;
  t: Translate;
}): React.JSX.Element {
  return (
    <QueryResult
      emptyIllustration={'generic'}
      emptyTitle={props.t('admin.coaches.archivedEmpty')}
      error={props.error}
      isError={props.isError}
      isLoading={props.isLoading}
      itemCount={props.items.length}
      onRetry={props.onRetry}
      skeleton={'rows'}
    >
      <View style={styles.list}>
        {props.items.map((coach) => (
          <ArchivedCoachRow
            coach={coach}
            key={coach.coachMembershipId}
            onClientEmails={props.onClientEmails}
            onReset={props.onReset}
            onRestore={props.onRestore}
            t={props.t}
          />
        ))}
      </View>
    </QueryResult>
  );
}

function CoachRow(props: {
  coach: CoachView;
  isNearListEnd?: boolean;
  onArchive: (coach: CoachView) => void;
  onClientEmails: (coach: CoachView) => void;
  onReset: (coach: CoachView) => void;
  onToggle: (coach: CoachView) => void;
  t: Translate;
}): React.JSX.Element {
  const [menuOpen, setMenuOpen] = useState(false);
  const name = coachName(props.coach);
  return (
    <View style={[styles.row, menuOpen && styles.rowRaised]}>
      <View style={styles.rowIdentity}>
        <AvatarBadge label={name} />
        <View style={styles.rowCopy}>
          <Text style={styles.rowTitle}>{name}</Text>
          <Text style={styles.rowStatus}>{props.coach.email}</Text>
          <Text style={styles.rowStatus}>
            {props.t('admin.coaches.activeClients', { count: props.coach.activeClientCount ?? 0 })}
            {' · '}
            {readStatusLabel(props.coach.isActive, props.t)}
          </Text>
        </View>
      </View>
      <CoachActions
        coach={props.coach}
        isNearListEnd={props.isNearListEnd}
        onArchive={props.onArchive}
        onClientEmails={props.onClientEmails}
        onOpenChange={setMenuOpen}
        onReset={props.onReset}
        onToggle={props.onToggle}
        t={props.t}
      />
    </View>
  );
}

function ArchivedCoachRow(props: {
  coach: CoachView;
  onClientEmails: (coach: CoachView) => void;
  onReset: (coach: CoachView) => void;
  onRestore: (coachMembershipId: string) => void;
  t: Translate;
}): React.JSX.Element {
  const format = useFormatDate();
  const archivedDate = props.coach.archivedAt ? format(props.coach.archivedAt) : '';
  const name = coachName(props.coach);
  return (
    <View style={[styles.row, styles.rowArchived]}>
      <View style={styles.rowIdentity}>
        <AvatarBadge label={name} muted />
        <View style={styles.rowCopy}>
          <Text style={[styles.rowTitle, styles.rowTitleMuted]}>{name}</Text>
          <Text style={styles.rowStatus}>{props.coach.email}</Text>
          {archivedDate ? (
            <Text style={styles.rowStatus}>
              {props.t('admin.coaches.archivedAt')} {archivedDate}
            </Text>
          ) : null}
        </View>
      </View>
      <ArchivedCoachActions
        coach={props.coach}
        onClientEmails={props.onClientEmails}
        onReset={props.onReset}
        onRestore={props.onRestore}
        t={props.t}
      />
    </View>
  );
}

function AvatarBadge(props: { label: string; muted?: boolean }): React.JSX.Element {
  return (
    <View style={[styles.avatar, props.muted && styles.avatarMuted]}>
      <Text style={[styles.avatarLabel, props.muted && styles.avatarLabelMuted]}>{readInitials(props.label)}</Text>
    </View>
  );
}
