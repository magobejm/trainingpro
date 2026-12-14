import React, { useState } from 'react';
import { useToast } from '@trainerpro/ui';
import { useTranslation } from 'react-i18next';
import { printHtmlDocument } from '../pdf/print-html';
import { CoachButton } from './CoachUi';
import { coachDocumentHtml, type CoachDocumentSection } from './coach-document';
export function CoachPdfButton({ title, sections }: { title: string; sections: CoachDocumentSection[] }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const { t } = useTranslation();
  const print = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await printHtmlDocument(coachDocumentHtml(title, sections), title);
      toast.success(t('coachWorkspace.saved'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('coachWorkspace.saveError'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <CoachButton
      label={t('coachWorkspace.exportPdf', { defaultValue: 'PDF' })}
      onPress={() => void print()}
      loading={busy}
    />
  );
}
