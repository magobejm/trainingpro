import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, radius, space } from '@trainerpro/ui';
import { ChatClientAvatar } from './ChatInboxList';

const WARNING_MARK = '⚠';

export type IncidentClientRow = {
  avatarUrl: null | string;
  hasOpen: boolean;
  id: string;
  name: string;
};

type Props = {
  allLabel: string;
  onSelect: (clientId: string) => void;
  openLabel: string;
  rows: IncidentClientRow[];
  selectedId: string;
  stacked: boolean;
};

export function IncidentClientPanel(props: Props): React.JSX.Element {
  return (
    <ScrollView style={[styles.list, props.stacked ? styles.stacked : null]}>
      <PanelRow onPress={() => props.onSelect('')} selected={props.selectedId === ''}>
        <Text style={styles.name}>{props.allLabel}</Text>
      </PanelRow>
      {props.rows.map((row) => (
        <PanelRow key={row.id} onPress={() => props.onSelect(row.id)} selected={props.selectedId === row.id}>
          <ChatClientAvatar avatarUrl={row.avatarUrl} name={row.name} />
          <Text numberOfLines={1} style={styles.name}>
            {row.name}
          </Text>
          {row.hasOpen ? (
            <View accessibilityLabel={props.openLabel}>
              <Text style={styles.warning}>{WARNING_MARK}</Text>
            </View>
          ) : null}
        </PanelRow>
      ))}
    </ScrollView>
  );
}

function PanelRow(props: { children: React.ReactNode; onPress: () => void; selected: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: props.selected }}
      onPress={props.onPress}
      style={[styles.row, props.selected ? styles.selected : null]}
    >
      {props.children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    width: '100%',
  },
  name: {
    color: colors.text,
    flex: 1,
    fontSize: fontSize.sm,
    fontWeight: '600',
  },
  row: {
    alignItems: 'center',
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: space.sm,
    minHeight: 56,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  selected: {
    backgroundColor: colors.chartTealSoft,
  },
  stacked: {
    maxHeight: 260,
  },
  warning: {
    color: colors.danger,
    fontSize: fontSize.md,
  },
});
