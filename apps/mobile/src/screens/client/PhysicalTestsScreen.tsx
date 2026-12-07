/* eslint-disable max-lines */
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import {
  useClientPhysicalTestsQuery,
  type ClientPhysicalTestAssignment,
  type PhysicalTestResultView,
  type RecordPhysicalTestInput,
} from '../../data/hooks/usePhysicalTests';
import { OverlayBackHeader } from '../../shell/client/client-shell.primitives';
import { PhysicalTestResultForm } from './physical-test-result-form';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';
import { useScreenStyles, useSessionStyles } from '../../theme/sessionStyles';

type Props = { onClose: () => void };
type Tab = 'catalog' | 'history';

const SPINNER_SIZE = 'large' as const;
const MODAL_ANIMATION = 'slide' as const;

type CategoryGroup = {
  category: string;
  tests: ClientPhysicalTestAssignment[];
};

export function PhysicalTestsScreen({ onClose }: Props): React.JSX.Element {
  const { t } = useTranslation();
  const { theme } = useMobileTheme();
  const screen = useScreenStyles();
  const styles = useThemedStyles(createStyles);
  const query = useClientPhysicalTestsQuery();
  const [tab, setTab] = useState<Tab>('catalog');
  const [selected, setSelected] = useState<ClientPhysicalTestAssignment | null>(null);
  const [historyItem, setHistoryItem] = useState<{
    assignment: ClientPhysicalTestAssignment;
    result: PhysicalTestResultView;
  } | null>(null);
  const [recording, setRecording] = useState<ClientPhysicalTestAssignment | null>(null);

  const grouped = useMemo(() => groupByCategory(query.data ?? []), [query.data]);
  const history = useMemo(() => flattenHistory(query.data ?? []), [query.data]);

  return (
    <View style={screen.root}>
      <OverlayBackHeader onClose={onClose} title={t('client.physicalTests.title')} />
      <TabBar active={tab} onChange={setTab} t={t} />
      {query.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={theme.accentText} size={SPINNER_SIZE} />
        </View>
      ) : query.isError ? (
        <View style={styles.center}>
          <Text style={styles.error}>{t('client.physicalTests.error')}</Text>
        </View>
      ) : tab === 'catalog' ? (
        <CatalogTab groups={grouped} onSelect={setSelected} t={t} />
      ) : (
        <HistoryTab items={history} onSelect={setHistoryItem} t={t} />
      )}
      <DetailModal
        assignment={selected}
        onClose={() => setSelected(null)}
        onRecord={() => {
          if (selected) {
            setRecording(selected);
            setSelected(null);
          }
        }}
        t={t}
      />
      <RecordModal assignment={recording} onClose={() => setRecording(null)} t={t} />
      <HistoryDetail item={historyItem} onClose={() => setHistoryItem(null)} t={t} />
    </View>
  );
}

function TabBar({
  active,
  onChange,
  t,
}: {
  active: Tab;
  onChange: (tab: Tab) => void;
  t: (key: string) => string;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.tabBar}>
      <Pressable onPress={() => onChange('catalog')} style={[styles.tab, active === 'catalog' && styles.tabActive]}>
        <Text style={[styles.tabText, active === 'catalog' && styles.tabTextActive]}>
          {t('client.physicalTests.tabCatalog')}
        </Text>
      </Pressable>
      <Pressable onPress={() => onChange('history')} style={[styles.tab, active === 'history' && styles.tabActive]}>
        <Text style={[styles.tabText, active === 'history' && styles.tabTextActive]}>
          {t('client.physicalTests.tabHistory')}
        </Text>
      </Pressable>
    </View>
  );
}

function CatalogTab({
  groups,
  onSelect,
  t,
}: {
  groups: CategoryGroup[];
  onSelect: (item: ClientPhysicalTestAssignment) => void;
  t: (key: string) => string;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  if (groups.length === 0) {
    return (
      <View style={styles.center}>
        <Text style={styles.empty}>{t('client.physicalTests.empty')}</Text>
      </View>
    );
  }
  return (
    <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
      {groups.map((group) => (
        <View key={group.category} style={styles.categorySection}>
          <Text style={styles.categoryLabel}>{group.category}</Text>
          {group.tests.map((assignment) => (
            <Pressable
              key={assignment.id}
              onPress={() => onSelect(assignment)}
              style={({ pressed }) => [styles.testCard, pressed && { opacity: 0.92 }]}
            >
              <View style={styles.testCardTop}>
                <Text style={styles.testName}>{assignment.physicalTest.name}</Text>
                <View style={styles.levelBadge}>
                  <Text style={styles.levelBadgeText}>{assignment.physicalTest.level}</Text>
                </View>
              </View>
              {assignment.latestResult ? (
                <View style={styles.resultRow}>
                  <Text style={styles.resultScore}>{assignment.latestResult.rawScore}</Text>
                </View>
              ) : (
                <Text style={styles.noResult}>{t('client.physicalTests.noResult')}</Text>
              )}
            </Pressable>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

function HistoryTab({
  items,
  onSelect,
  t,
}: {
  items: Array<{ assignment: ClientPhysicalTestAssignment; result: PhysicalTestResultView }>;
  onSelect: (item: { assignment: ClientPhysicalTestAssignment; result: PhysicalTestResultView }) => void;
  t: (key: string) => string;
}): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  if (items.length === 0) {
    return (
      <View style={styles.center}>
        <Text style={styles.empty}>{t('client.physicalTests.historyEmpty')}</Text>
      </View>
    );
  }
  return (
    <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
      {items.map(({ assignment, result }) => (
        <Pressable key={result.id} onPress={() => onSelect({ assignment, result })} style={styles.historyCard}>
          <View style={styles.historyTop}>
            <Text style={styles.historyName}>{assignment.physicalTest.name}</Text>
            <Text style={styles.historyDate}>{formatDate(result.measuredAt)}</Text>
          </View>
          <View style={styles.resultRow}>
            <Text style={styles.resultScore}>{result.rawScore}</Text>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}

function DetailModal({
  assignment,
  onClose,
  onRecord,
  t,
}: {
  assignment: ClientPhysicalTestAssignment | null;
  onClose: () => void;
  onRecord: () => void;
  t: (key: string) => string;
}): React.JSX.Element {
  const session = useSessionStyles();
  const styles = useThemedStyles(createStyles);
  if (!assignment) return <></>;
  const test = assignment.physicalTest;
  return (
    <Modal visible animationType={MODAL_ANIMATION} onRequestClose={onClose}>
      <View style={styles.modalRoot}>
        <View style={styles.modalHeader}>
          <Pressable onPress={onClose} style={session.backBtn}>
            <Text style={session.backArrow}>{'←'}</Text>
          </Pressable>
          <Text style={styles.modalTitle}>{test.name}</Text>
        </View>
        <ScrollView contentContainerStyle={styles.modalContent}>
          <InfoBlock label={t('client.physicalTests.objective')} text={test.objective} />
          <InfoBlock label={t('client.physicalTests.whatToDo')} text={test.whatToDo} />
          <InfoBlock label={t('client.physicalTests.whatToMeasure')} text={test.whatToMeasure} />
          {assignment.latestResult ? (
            <View style={styles.latestCard}>
              <Text style={styles.latestTitle}>{t('client.physicalTests.latestResult')}</Text>
              <Text style={styles.resultScore}>{assignment.latestResult.rawScore}</Text>
              <Text style={styles.infoText}>{formatRecordedInputs(assignment.latestResult.inputsJson)}</Text>
            </View>
          ) : null}
          <Pressable onPress={onRecord} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>{t('client.physicalTests.recordResult')}</Text>
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}

function HistoryDetail(props: {
  item: { assignment: ClientPhysicalTestAssignment; result: PhysicalTestResultView } | null;
  onClose: () => void;
  t: (key: string) => string;
}): React.JSX.Element {
  const session = useSessionStyles();
  const styles = useThemedStyles(createStyles);
  if (!props.item) return <></>;
  const test = props.item.assignment.physicalTest;
  return (
    <Modal visible animationType={MODAL_ANIMATION} onRequestClose={props.onClose}>
      <View style={styles.modalRoot}>
        <View style={styles.modalHeader}>
          <Pressable onPress={props.onClose} style={session.backBtn}>
            <Text style={session.backArrow}>{'←'}</Text>
          </Pressable>
          <Text style={styles.modalTitle}>{test.name}</Text>
        </View>
        <ScrollView contentContainerStyle={styles.modalContent}>
          <InfoBlock label={props.t('client.physicalTests.objective')} text={test.objective} />
          <InfoBlock label={props.t('client.physicalTests.whatToDo')} text={test.whatToDo} />
          <InfoBlock label={props.t('client.physicalTests.whatToMeasure')} text={test.whatToMeasure} />
          <View style={styles.latestCard}>
            <Text style={styles.latestTitle}>{props.t('client.physicalTests.recordedData')}</Text>
            <Text style={styles.resultScore}>{props.item.result.rawScore}</Text>
            <Text style={styles.infoText}>{formatRecordedInputs(props.item.result.inputsJson)}</Text>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

function InfoBlock({ label, text }: { label: string; text: string }): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.infoBlock}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoText}>{text}</Text>
    </View>
  );
}

function RecordModal({
  assignment,
  onClose,
  t,
}: {
  assignment: ClientPhysicalTestAssignment | null;
  onClose: () => void;
  t: (key: string) => string;
}): React.JSX.Element {
  const session = useSessionStyles();
  const styles = useThemedStyles(createStyles);
  if (!assignment) return <></>;
  return (
    <Modal visible animationType={MODAL_ANIMATION} onRequestClose={onClose}>
      <View style={styles.modalRoot}>
        <View style={styles.modalHeader}>
          <Pressable onPress={onClose} style={session.backBtn}>
            <Text style={session.backArrow}>{'←'}</Text>
          </Pressable>
          <Text style={styles.modalTitle}>{t('client.physicalTests.recordTitle')}</Text>
        </View>
        <ScrollView contentContainerStyle={styles.modalContent}>
          <Text style={styles.formHint}>{assignment.physicalTest.whatToMeasure}</Text>
          <PhysicalTestResultForm
            onSaved={() => onClose()}
            showTitle={false}
            testId={assignment.physicalTestId}
            testName={assignment.physicalTest.name}
          />
        </ScrollView>
      </View>
    </Modal>
  );
}

function groupByCategory(assignments: ClientPhysicalTestAssignment[]): CategoryGroup[] {
  const map = new Map<string, ClientPhysicalTestAssignment[]>();
  for (const assignment of assignments) {
    const category = assignment.physicalTest.category;
    const list = map.get(category) ?? [];
    list.push(assignment);
    map.set(category, list);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([category, tests]) => ({
      category,
      tests: tests.sort((a, b) => a.physicalTest.sortOrder - b.physicalTest.sortOrder),
    }));
}

function flattenHistory(
  assignments: ClientPhysicalTestAssignment[],
): Array<{ assignment: ClientPhysicalTestAssignment; result: PhysicalTestResultView }> {
  const items: Array<{ assignment: ClientPhysicalTestAssignment; result: PhysicalTestResultView }> = [];
  for (const assignment of assignments) {
    for (const result of assignment.results) {
      items.push({ assignment, result });
    }
  }
  return items.sort((a, b) => new Date(b.result.measuredAt).getTime() - new Date(a.result.measuredAt).getTime());
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString();
}

function formatRecordedInputs(inputs: RecordPhysicalTestInput): string {
  return Object.entries(inputs)
    .map(([key, value]) => `${key}: ${String(value)}`)
    .join(' · ');
}

function createCardStyles(t: MobileTheme) {
  return {
    categoryLabel: {
      color: t.accentText,
      fontSize: 12,
      fontWeight: '800' as const,
      letterSpacing: 0.5,
      marginBottom: 8,
      textTransform: 'uppercase' as const,
    },
    categorySection: { gap: 8, marginBottom: 16 },
    historyCard: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      gap: 8,
      padding: 14,
    },
    historyDate: { color: t.textMuted, fontSize: 12 },
    historyName: { color: t.textStrong, flex: 1, fontSize: 14, fontWeight: '700' as const },
    historyTop: { alignItems: 'center' as const, flexDirection: 'row' as const, gap: 8 },
    infoBlock: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      gap: 6,
      marginBottom: 12,
      padding: 14,
    },
    infoLabel: { color: t.accentText, fontSize: 12, fontWeight: '800' as const, textTransform: 'uppercase' as const },
    infoText: { color: t.textStrong, fontSize: 14, lineHeight: 20 },
    latestCard: {
      backgroundColor: t.accentSoft,
      borderColor: t.borderStrong,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      gap: 4,
      marginBottom: 16,
      padding: 14,
    },
    latestTitle: { color: t.accentText, fontSize: 12, fontWeight: '800' as const },
    levelBadge: {
      backgroundColor: t.indigoSoft,
      borderRadius: t.radiusFull,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    levelBadgeText: { color: t.indigo, fontSize: 11, fontWeight: '700' as const },
    testCard: {
      backgroundColor: t.bgCard,
      borderColor: t.border,
      borderRadius: t.radiusXl,
      borderWidth: 1,
      gap: 8,
      padding: 14,
    },
    testCardTop: { alignItems: 'center' as const, flexDirection: 'row' as const, gap: 8 },
    testName: { color: t.textStrong, flex: 1, fontSize: 15, fontWeight: '700' as const },
  };
}

function createLayoutStyles(t: MobileTheme) {
  return {
    center: { alignItems: 'center' as const, flex: 1, justifyContent: 'center' as const, padding: 24 },
    empty: { color: t.textMuted, fontSize: 14, textAlign: 'center' as const },
    error: { color: t.error, fontSize: 13, marginBottom: 8, textAlign: 'center' as const },
    formHint: { color: t.textMuted, fontSize: 13, lineHeight: 18, marginBottom: 16 },
    list: { padding: 16, paddingBottom: 32 },
    modalContent: { padding: 16, paddingBottom: 40 },
    modalHeader: {
      alignItems: 'center' as const,
      backgroundColor: t.bgCard,
      borderBottomColor: t.border,
      borderBottomWidth: 1,
      flexDirection: 'row' as const,
      gap: 12,
      paddingHorizontal: 16,
      paddingTop: 48,
      paddingBottom: 14,
    },
    modalRoot: { backgroundColor: t.bgSoft, flex: 1 },
    modalTitle: { color: t.textStrong, flex: 1, fontSize: 17, fontWeight: '800' as const },
    noResult: { color: t.textMuted, fontSize: 12 },
    primaryBtn: {
      alignItems: 'center' as const,
      backgroundColor: t.accent,
      borderRadius: t.radiusMd,
      marginTop: 8,
      paddingVertical: 14,
    },
    primaryBtnText: { color: t.textOnNavy, fontSize: 15, fontWeight: '800' as const },
    resultClass: { color: t.accentText, fontSize: 12, fontWeight: '700' as const },
    resultRow: { alignItems: 'center' as const, flexDirection: 'row' as const, gap: 10 },
    resultScore: { color: t.textStrong, fontSize: 15, fontWeight: '800' as const },
    tab: {
      borderBottomColor: 'transparent',
      borderBottomWidth: 2,
      flex: 1,
      paddingVertical: 10,
    },
    tabActive: { borderBottomColor: t.accent },
    tabBar: {
      borderBottomColor: t.border,
      borderBottomWidth: 1,
      flexDirection: 'row' as const,
      paddingHorizontal: 16,
    },
    tabText: { color: t.textMuted, fontSize: 13, fontWeight: '600' as const, textAlign: 'center' as const },
    tabTextActive: { color: t.textStrong },
  };
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    ...createCardStyles(t),
    ...createLayoutStyles(t),
  });
}
