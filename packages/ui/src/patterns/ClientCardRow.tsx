import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useThemeColors } from '../theme/ThemeProvider';
import { fontSize, radius, space, type ColorPalette } from '../theme/tokens';
import { Badge, type BadgeTone } from '../primitives/Badge';
import { StatusDot } from '../primitives/StatusDot';
import { Tooltip } from '../primitives/Tooltip';
import { Button } from '../primitives/Button';
import { Card } from '../primitives/Card';

export type ClientCardItem = {
  id: string;
  subtitle: string;
  title: string;
  avatarUrl?: string | null;
  objective?: string;
  statusDot?: { reason: string; tone: BadgeTone };
  statusSummary?: { text: string; tone: BadgeTone };
  statusLabel?: string;
  statusTone?: BadgeTone;
  detail?: string;
};
type Props = {
  vertical?: boolean;
  palette?: { background: string; text: string; muted: string; border: string; accent: string; soft: string };
  actionLabel?: string;
  items: ClientCardItem[];
  onActionPress?: (clientId: string) => void;
  onItemPress: (clientId: string) => void;
  onToggleSelect?: (clientId: string) => void;
  selectedId?: string;
  selectedIds?: string[];
  selectionMode?: boolean;
};
function ClientAvatar({ item, palette }: { item: ClientCardItem; palette?: Props['palette'] }): React.JSX.Element {
  const themeColors = useThemeColors();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const initials = item.title
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
  return item.avatarUrl && failedUrl !== item.avatarUrl ? (
    <Image
      accessibilityLabel={item.title}
      onError={() => setFailedUrl(item.avatarUrl ?? null)}
      source={{ uri: item.avatarUrl }}
      style={styles.avatar}
    />
  ) : (
    <View style={[styles.initials, { backgroundColor: palette?.soft ?? themeColors.primarySoft }]}>
      <Text style={[styles.initialsText, { color: palette?.accent ?? themeColors.primary }]}>{initials}</Text>
    </View>
  );
}
function summaryColor(tone: BadgeTone, palette: ColorPalette): string {
  if (tone === 'danger') return palette.danger;
  if (tone === 'warning') return palette.warning;
  if (tone === 'success') return palette.success;
  return palette.textMuted;
}
export function ClientCardRow(props: Props): React.JSX.Element {
  const themeColors = useThemeColors();
  return (
    <View {...{ dataSet: { 'density-list': 'true' } }} style={[styles.row, props.vertical && styles.vertical]}>
      {props.items.map((item) => (
        <Card
          interactive
          densityRow
          key={item.id}
          style={[
            styles.card,
            props.vertical && styles.fullCard,
            props.palette && { backgroundColor: props.palette.background, borderColor: props.palette.border },
            (props.selectedId === item.id || props.selectedIds?.includes(item.id)) && { borderColor: themeColors.primary },
          ]}
        >
          <Pressable
            accessibilityRole={props.selectionMode ? 'checkbox' : 'button'}
            accessibilityState={props.selectionMode ? { checked: Boolean(props.selectedIds?.includes(item.id)) } : undefined}
            accessibilityLabel={item.statusDot ? `${item.title}. ${item.statusDot.reason}` : item.title}
            onPress={() => (props.selectionMode ? props.onToggleSelect?.(item.id) : props.onItemPress(item.id))}
            style={styles.content}
          >
            {props.selectionMode ? (
              <Text
                style={[
                  styles.mark,
                  { color: props.selectedIds?.includes(item.id) ? themeColors.primary : themeColors.textMuted },
                ]}
              >
                {props.selectedIds?.includes(item.id) ? '✓' : '○'}
              </Text>
            ) : null}
            <ClientAvatar item={item} palette={props.palette} />
            <View style={styles.titleRow}>
              <Text style={[styles.title, { color: props.palette?.text ?? themeColors.text }]}>{item.title}</Text>
              {item.statusDot ? <StatusDot reason={item.statusDot.reason} tone={item.statusDot.tone} /> : null}
            </View>
            <Text style={[styles.subtitle, { color: props.palette?.muted ?? themeColors.textMuted }]}>
              {item.objective ?? item.subtitle}
            </Text>
            {item.objective ? (
              <Text style={[styles.subtitle, { color: props.palette?.muted ?? themeColors.textMuted }]}>
                {item.subtitle}
              </Text>
            ) : null}
            {item.detail ? (
              <Text style={[styles.subtitle, { color: props.palette?.muted ?? themeColors.textMuted }]}>{item.detail}</Text>
            ) : null}
            {item.statusSummary ? (
              <Tooltip label={item.statusDot?.reason ?? item.statusSummary.text}>
                <Text style={[styles.summary, { color: summaryColor(item.statusSummary.tone, themeColors) }]}>
                  {item.statusSummary.text}
                </Text>
              </Tooltip>
            ) : null}
            {item.statusLabel ? <Badge label={item.statusLabel} tone={item.statusTone ?? 'neutral'} /> : null}
          </Pressable>
          {props.actionLabel && props.onActionPress ? (
            <Button label={props.actionLabel} onPress={() => props.onActionPress?.(item.id)} size="sm" />
          ) : null}
        </Card>
      ))}
    </View>
  );
}
const styles = StyleSheet.create({
  vertical: { flexDirection: 'column', width: '100%' },
  fullCard: { flexBasis: 'auto', flexGrow: 0, maxWidth: '100%', width: '100%' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.lg },
  card: { flexGrow: 1, flexBasis: 240, maxWidth: 360, gap: space.md },
  mark: { fontSize: fontSize.lg, fontWeight: '700' },
  content: { gap: space.sm, alignItems: 'flex-start' },
  avatar: { width: 56, height: 56, borderRadius: radius.pill },
  initials: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: { fontSize: fontSize.lg, fontWeight: '700' },
  titleRow: { alignItems: 'center', flexDirection: 'row', gap: space.sm },
  title: { flexShrink: 1, fontSize: fontSize.md, fontWeight: '700' },
  subtitle: { fontSize: fontSize.sm },
  summary: { fontSize: fontSize.sm, fontWeight: '600' },
});
