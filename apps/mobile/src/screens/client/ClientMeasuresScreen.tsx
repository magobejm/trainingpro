import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import { useClientMeQuery } from '../../data/hooks/useClientMeQuery';
import { OverlayBackHeader } from '../../shell/client/client-shell.primitives';
import { filterActivePhotos, hasAnyMeasure } from './client-measures.helpers';
import { useScreenStyles } from '../../theme/sessionStyles';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';
import { MeasuresGrid } from './ClientMeasuresGrid';
import { ClientMeasuresForm } from './ClientMeasuresForm';
import { ClientMeasuresHistory } from './ClientMeasuresHistory';
import { MeasuresPhotos } from './ClientMeasuresPhotos';
import { loadProgressCapture } from './load-progress-capture';

type Props = { onClose: () => void };
type CaptureScreen = React.ComponentType<Props>;
const SPINNER_SIZE = 'large' as const;

export function ClientMeasuresScreen({ onClose }: Props): React.JSX.Element {
  const { t } = useTranslation();
  const screen = useScreenStyles();
  const styles = useThemedStyles(createStyles);
  const query = useClientMeQuery();
  const [capture, setCapture] = useState(false);
  const [form, setForm] = useState(false);
  const [Capture, setCaptureScreen] = useState<CaptureScreen | null>(null);
  return (
    <View style={screen.root}>
      <OverlayBackHeader onClose={onClose} title={t('client.measures.title')} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.subtitle}>{t('client.measures.subtitle')}</Text>
        <View style={styles.actions}>
          <Pressable onPress={() => void openCapture(setCapture, setCaptureScreen)} style={styles.action}>
            <Text style={styles.actionText}>{t('client.measures.addPhotos')}</Text>
          </Pressable>
          <Pressable onPress={() => setForm(true)} style={styles.actionSecondary}>
            <Text style={styles.actionSecondaryText}>{t('client.measures.record')}</Text>
          </Pressable>
        </View>
        <MeasuresBody
          onAddHeight={() => setForm(true)}
          onUpload={() => void openCapture(setCapture, setCaptureScreen)}
          query={query}
          t={t}
        />
        <ClientMeasuresHistory />
      </ScrollView>
      {capture && Capture ? <Capture onClose={() => setCapture(false)} /> : null}
      {form ? <ClientMeasuresForm onClose={() => setForm(false)} /> : null}
    </View>
  );
}

async function openCapture(
  setOpen: (open: boolean) => void,
  setScreen: React.Dispatch<React.SetStateAction<CaptureScreen | null>>,
): Promise<void> {
  const module = await loadProgressCapture();
  setScreen(() => module.ProgressPhotoCapture);
  setOpen(true);
}

function MeasuresBody(props: {
  onAddHeight: () => void;
  onUpload: () => void;
  query: ReturnType<typeof useClientMeQuery>;
  t: (key: string) => string;
}): React.JSX.Element {
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  if (props.query.isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={theme.accentText} size={SPINNER_SIZE} />
      </View>
    );
  }
  if (props.query.isError || !props.query.data) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{props.t('client.measures.error')}</Text>
      </View>
    );
  }
  const photos = filterActivePhotos(props.query.data.progressPhotos ?? []);
  const empty = !hasAnyMeasure(props.query.data) && photos.length === 0;
  return (
    <>
      {empty ? <Text style={styles.empty}>{props.t('client.measures.empty')}</Text> : null}
      <MeasuresGrid client={props.query.data} onAddHeight={props.onAddHeight} />
      <MeasuresPhotos onUpload={props.onUpload} photos={photos} />
    </>
  );
}

const createStyles = (t: MobileTheme) => ({
  action: {
    alignItems: 'center' as const,
    backgroundColor: t.accent,
    borderRadius: t.radiusFull,
    flex: 1,
    paddingVertical: 12,
  },
  actionSecondary: {
    alignItems: 'center' as const,
    borderColor: t.accentText,
    borderRadius: t.radiusFull,
    borderWidth: 1,
    flex: 1,
    paddingVertical: 12,
  },
  actionSecondaryText: { color: t.accentText, fontWeight: '700' as const },
  actionText: { color: t.textOnNavy, fontWeight: '700' as const },
  actions: { flexDirection: 'row' as const, gap: 10, marginBottom: 16, paddingHorizontal: 16 },
  center: { alignItems: 'center' as const, justifyContent: 'center' as const, minHeight: 120, padding: 24 },
  content: { paddingBottom: 32 },
  empty: { color: t.textMuted, fontSize: 14, paddingHorizontal: 16, textAlign: 'center' as const },
  error: { color: t.error, fontSize: 14, textAlign: 'center' as const },
  subtitle: { color: t.textMuted, fontSize: 13, marginBottom: 12, paddingHorizontal: 16 },
});
