import React from 'react';
import { useTranslation } from 'react-i18next';
import { colors, space } from '@trainerpro/ui';
import { HelpTopicLink } from './HelpLinks';

export function PlanningHelp({ kind }: { kind: 'save' | 'assign' | 'replace' }) {
  const { t } = useTranslation();
  return (
    <details style={{ color: colors.textMuted, padding: space.sm }}>
      <summary style={{ cursor: 'pointer' }}>{t(`help.planning.${kind}`)}</summary>
      <p>{t(`help.planning.${kind}Body`)}</p>
      <HelpTopicLink topicId={kind === 'save' ? 'routines' : 'assignment'} />
    </details>
  );
}
