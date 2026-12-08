import React, { useState } from 'react';
import { WebBox, colors } from '@trainerpro/ui';

const ARIA_TRUE = true;
const ROLE = { button: 'button', list: 'tablist', tab: 'tab' } as const;

export type FolderTab = {
  id: string;
  label: string;
  /** Short badge shown before the label (e.g. "01"). */
  number?: string;
  /** Secondary line (e.g. "3 ejercicios"). */
  sub?: string;
  /** Small marker after the label (e.g. group letter). */
  marker?: string;
  /** null/undefined = not in copy mode. */
  checked?: boolean | null;
};

export type FolderTabsProps = {
  ariaLabel: string;
  tabs: FolderTab[];
  activeId: string;
  onSelect: (id: string, index: number) => void;
  addLabel?: string;
  onAdd?: () => void;
  /** Enables dragging tabs to reorder (same row). */
  onReorder?: (from: number, to: number) => void;
  /** Extra drag payload (e.g. to drop a block onto a day tab). */
  dragPayload?: (index: number) => string | null;
  /** Called when something other than a tab of this row is dropped on a tab. */
  onForeignDrop?: (index: number, raw: string) => void;
  compact?: boolean;
  testID?: string;
};

function tabStyle(active: boolean, checked: boolean | null | undefined, dragging: boolean, compact: boolean) {
  const marked = checked === true;
  return {
    alignItems: 'center',
    background: active ? colors.surface : marked ? colors.primarySoft : colors.surfaceMuted,
    borderColor: marked && !active ? colors.primaryBorder : colors.border,
    borderStyle: 'solid',
    borderWidth: '1px 1px 0 1px',
    borderRadius: '10px 10px 0 0',
    borderTop: `3px solid ${active ? (marked ? colors.success : colors.primary) : 'transparent'}`,
    boxShadow: active ? '0 -2px 8px rgba(15,23,42,0.04)' : 'none',
    cursor: 'pointer',
    display: 'flex',
    flex: '0 1 auto',
    gap: 8,
    marginBottom: active ? -1 : 0,
    maxWidth: compact ? 160 : 220,
    minWidth: 0,
    opacity: dragging ? 0.45 : 1,
    padding: compact ? '6px 10px' : '8px 14px',
    position: 'relative',
    userSelect: 'none',
    zIndex: active ? 2 : 1,
  } as React.CSSProperties;
}

function TabBody({ tab, active }: { tab: FolderTab; active: boolean }) {
  return (
    <>
      {tab.checked !== null && tab.checked !== undefined ? (
        <span
          aria-hidden={ARIA_TRUE}
          style={{
            alignItems: 'center',
            background: tab.checked ? colors.primary : colors.surface,
            border: `1px solid ${tab.checked ? colors.primary : colors.borderStrong}`,
            borderRadius: 4,
            color: colors.onPrimary,
            display: 'inline-flex',
            flex: '0 0 auto',
            fontSize: 11,
            height: 16,
            justifyContent: 'center',
            width: 16,
          }}
        >
          {tab.checked ? '✓' : ''}
        </span>
      ) : null}
      {tab.number ? (
        <span
          style={{
            background: active ? colors.primary : colors.border,
            borderRadius: 6,
            color: active ? colors.onPrimary : colors.textMuted,
            flex: '0 0 auto',
            fontSize: 11,
            fontWeight: 700,
            padding: '2px 6px',
          }}
        >
          {tab.number}
        </span>
      ) : null}
      <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <span
          style={{
            color: active ? colors.text : colors.textMuted,
            fontSize: 13,
            fontWeight: active ? 700 : 600,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {tab.label}
        </span>
        {tab.sub ? <span style={{ color: colors.textMuted, fontSize: 11 }}>{tab.sub}</span> : null}
      </span>
      {tab.marker ? (
        <span
          style={{
            background: colors.warningSoft,
            borderRadius: 4,
            color: colors.warning,
            fontSize: 10,
            fontWeight: 700,
            padding: '1px 5px',
          }}
        >
          {tab.marker}
        </span>
      ) : null}
    </>
  );
}

export function FolderTabs(props: FolderTabsProps): React.JSX.Element {
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);
  const compact = Boolean(props.compact);
  const reorderKey = `application/x-folder-tab-${props.testID ?? 'row'}`;
  return (
    <WebBox
      aria-label={props.ariaLabel}
      data-testid={props.testID}
      role={ROLE.list}
      style={{
        alignItems: 'flex-end',
        borderBottom: `1px solid ${colors.border}`,
        display: 'flex',
        flexWrap: 'wrap',
        gap: 4,
      }}
    >
      {props.tabs.map((tab, index) => {
        const active = tab.id === props.activeId;
        const draggable = Boolean(props.onReorder || props.dragPayload);
        return (
          <WebBox
            aria-selected={active}
            data-active={active ? 'true' : 'false'}
            data-tab-id={tab.id}
            draggable={draggable}
            key={tab.id}
            onClick={() => props.onSelect(tab.id, index)}
            onDragEnd={() => {
              setDragIdx(null);
              setOverIdx(null);
            }}
            onDragOver={(event) => {
              event.preventDefault();
              event.dataTransfer.dropEffect = 'move';
              if (dragIdx !== null && dragIdx !== index) setOverIdx(index);
            }}
            onDragStart={(event) => {
              setDragIdx(index);
              event.dataTransfer.effectAllowed = 'move';
              event.dataTransfer.setData(reorderKey, String(index));
              const payload = props.dragPayload?.(index);
              if (payload) event.dataTransfer.setData('application/json', payload);
            }}
            onDrop={(event) => {
              event.preventDefault();
              const raw = event.dataTransfer.getData(reorderKey);
              const from = raw === '' ? Number.NaN : Number.parseInt(raw, 10);
              if (Number.isFinite(from)) {
                if (from !== index) props.onReorder?.(from, index);
              } else {
                const json = event.dataTransfer.getData('application/json');
                if (json) props.onForeignDrop?.(index, json);
              }
              setDragIdx(null);
              setOverIdx(null);
            }}
            role={ROLE.tab}
            style={{
              ...tabStyle(active, tab.checked, dragIdx === index, compact),
              outline: overIdx === index ? `2px solid ${colors.primary}` : undefined,
            }}
            tabIndex={0}
            title={tab.label}
          >
            <TabBody active={active} tab={tab} />
          </WebBox>
        );
      })}
      {props.onAdd ? (
        <WebBox
          data-testid={props.testID ? `${props.testID}-add` : undefined}
          onClick={props.onAdd}
          role={ROLE.button}
          style={{
            alignSelf: 'center',
            border: `1px dashed ${colors.borderStrong}`,
            borderRadius: 8,
            color: colors.textMuted,
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 600,
            marginLeft: 4,
            padding: compact ? '4px 10px' : '6px 12px',
            whiteSpace: 'nowrap',
          }}
        >
          {`+ ${props.addLabel ?? ''}`}
        </WebBox>
      ) : null}
    </WebBox>
  );
}
