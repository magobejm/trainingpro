import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, space, useReducedMotion } from '@trainerpro/ui';
import type { ProgressRecord } from '@trainerpro/shared';

const SEEN_KEY = 'trainerpro.record.badge';

export function RecordBadge(props: { record: ProgressRecord; t: (key: string) => string }): React.JSX.Element {
  const reduced = useReducedMotion();
  const [alreadySeen] = useState(() => sessionStorage.getItem(SEEN_KEY) === '1');
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    sessionStorage.setItem(SEEN_KEY, '1');
  }, []);
  useEffect(() => {
    if (reduced || alreadySeen) return undefined;
    const frame = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(frame);
  }, [alreadySeen, reduced]);
  const label = props.t('coach.progress.record.badge');
  const detail = `${props.record.exerciseName}: ${props.record.e1rm} kg`;
  if (reduced || alreadySeen) return <Badge detail={detail} label={label} />;
  return (
    <View style={[styles.enter, { transform: [{ scale: entered ? 1 : 0.9 }] }]}>
      <Badge detail={detail} label={label} />
    </View>
  );
}

function Badge(props: { detail: string; label: string }): React.JSX.Element {
  return (
    <View accessibilityLabel={`${props.label}. ${props.detail}`} style={styles.badge}>
      <Text style={styles.label}>{props.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primarySoft,
    borderRadius: 999,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
  },
  enter: {
    // @ts-expect-error web-only
    transitionDuration: '350ms',
    transitionProperty: 'transform',
  },
  label: { color: colors.primary, fontSize: fontSize.xs, fontWeight: '700' },
});
