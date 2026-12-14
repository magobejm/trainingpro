import React, { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { useToast } from '@trainerpro/ui';
import { useTranslation } from 'react-i18next';
import type { ClientRoutine } from '../../data/hooks/useClientRoutineQuery';
import { printHtmlDocument } from '../../features/pdf/print-html';
import { humanizeRoutineName } from './routine-name.utils';
import { clientRoutinePdfHtml } from './client-routine-pdf';

export function ClientRoutinePdfButton(props: {
  routine: ClientRoutine;
  style?: object;
  labelStyle?: object;
}): React.JSX.Element {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const { t } = useTranslation();
  const print = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const title = humanizeRoutineName(props.routine.name);
      const html = clientRoutinePdfHtml(props.routine, t, formatToday());
      await printHtmlDocument(html, title);
      toast.success(t('mobile.client.routinePdf.saved'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('mobile.client.routinePdf.error'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: busy }}
      disabled={busy}
      onPress={() => void print()}
      style={props.style}
    >
      <Text style={props.labelStyle}>
        {busy ? t('mobile.client.routinePdf.loading') : t('mobile.client.routinePdf.action')}
      </Text>
    </Pressable>
  );
}

function formatToday(): string {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${today.getFullYear()}-${month}-${day}`;
}
