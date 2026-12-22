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
function ClientCardEntry({
  actionLabel,
  item,
  onActionPress,
  onItemPress,
  onToggleSelect,
  palette,
  selected,
  selectedIds,
  selectionMode,
  vertical,
}: {
  actionLabel?: string;
  item: ClientCardItem;
  onActionPress?: (clientId: string) => void;
  onItemPress: (clientId: string) => void;
  onToggleSelect?: (clientId: string) => void;
  palette?: Props['palette'];
  selected: boolean;
  selectedIds?: string[];
  selectionMode?: boolean;
  vertical?: boolean;
}): React.JSX.Element {
  const themeColors = useThemeColors();
  const objectiveText = item.objective?.trim() ?? '';
  const subtitleText = item.subtitle?.trim() ?? '';
  const primaryMeta = objectiveText || subtitleText;
  const secondaryMeta = objectiveText && subtitleText && subtitleText !== objectiveText ? subtitleText : '';
  const mutedColor = palette?.muted ?? themeColors.textMuted;
  return (
    <Card
      interactive
      densityRow
      style={[
        styles.card,
        vertical && styles.fullCard,
        selected && { borderColor: themeColors.primary },
        palette && { backgroundColor: palette.background, borderColor: palette.border },
      ]}
    >
      <Pressable
        accessibilityRole={selectionMode ? 'checkbox' : 'button'}
        accessibilityState={selectionMode ? { checked: Boolean(selectedIds?.includes(item.id)) } : undefined}
        accessibilityLabel={item.statusDot ? `${item.title}. ${item.statusDot.reason}` : item.title}
        onPress={() => (selectionMode ? onToggleSelect?.(item.id) : onItemPress(item.id))}
        style={styles.content}
      >
        {selectionMode ? (
          <Text style={[styles.mark, { color: selectedIds?.includes(item.id) ? themeColors.primary : mutedColor }]}>
            {selectedIds?.includes(item.id) ? '✓' : '○'}
          </Text>
        ) : null}
        <ClientAvatar item={item} palette={palette} />
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: palette?.text ?? themeColors.text }]}>{item.title}</Text>
          {item.statusDot ? <StatusDot reason={item.statusDot.reason} tone={item.statusDot.tone} /> : null}
        </View>
        {primaryMeta ? <Text style={[styles.subtitle, { color: mutedColor }]}>{primaryMeta}</Text> : null}
        {secondaryMeta ? <Text style={[styles.subtitle, { color: mutedColor }]}>{secondaryMeta}</Text> : null}
        {item.detail ? <Text style={[styles.subtitle, { color: mutedColor }]}>{item.detail}</Text> : null}
        {item.statusSummary ? (
          <Tooltip label={item.statusDot?.reason ?? item.statusSummary.text}>
            <Text style={[styles.summary, { color: summaryColor(item.statusSummary.tone, themeColors) }]}>
              {item.statusSummary.text}
            </Text>
          </Tooltip>
        ) : null}
        {item.statusLabel ? <Badge label={item.statusLabel} tone={item.statusTone ?? 'neutral'} /> : null}
      </Pressable>
      {actionLabel && onActionPress ? <Button label={actionLabel} onPress={() => onActionPress(item.id)} size="sm" /> : null}
    </Card>
  );
}
export function ClientCardRow(props: Props): React.JSX.Element {
  return (
    <View {...{ dataSet: { 'density-list': 'true' } }} style={[styles.row, props.vertical && styles.vertical]}>
      {props.items.map((item) => (
        <ClientCardEntry
          actionLabel={props.actionLabel}
          item={item}
          key={item.id}
          onActionPress={props.onActionPress}
          onItemPress={props.onItemPress}
          onToggleSelect={props.onToggleSelect}
          palette={props.palette}
          selected={props.selectedId === item.id || Boolean(props.selectedIds?.includes(item.id))}
          selectedIds={props.selectedIds}
          selectionMode={props.selectionMode}
          vertical={props.vertical}
        />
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
