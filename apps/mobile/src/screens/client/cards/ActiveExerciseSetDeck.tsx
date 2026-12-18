import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { TFunction } from 'i18next';
import type { ExerciseHistoryEntry } from '@trainerpro/shared';
import type { SessionItem } from '../../../data/hooks/useTodaySession';
import { useThemedStyles, type MobileTheme } from '../../../theme/theme';
import { readSessionYoutubeUrl, setWasLogged } from '../active-exercise.helpers';
import type { useActiveSetDraft } from '../active-exercise.draft';
import type { useActiveSetSave } from '../active-exercise.session';
import { ExerciseSetCard } from '../ActiveExerciseSetCard';
import type { RestState } from '../session-rest.types';
import { CardDeck } from './CardDeck';
import { ExerciseCardMedia } from './ExerciseCardMedia';

const MEDIA_HEIGHT = 170;

export function initialActiveSetIndex(item: SessionItem, setCount: number): number {
  if (setCount <= 1) return 0;
  for (let setIndex = 1; setIndex <= setCount; setIndex += 1) {
    if (!setWasLogged(item, setIndex)) return setIndex - 1;
  }
  return 0;
}

export function nextSetCardIndex(currentIndex: number, setCount: number): number {
  if (setCount <= 1) return 0;
  return Math.min(Math.max(0, currentIndex + 1), setCount - 1);
}

export type ActiveExerciseSetDeckProps = {
  draft: ReturnType<typeof useActiveSetDraft>;
  history: ExerciseHistoryEntry[];
  onFocus: (node: number) => void;
  remaining: number | null;
  save: ReturnType<typeof useActiveSetSave>;
  screen: {
    completedRestKeys: string[];
    exerciseGroup: SessionItem[];
    item: SessionItem;
    onExpandRest: () => void;
    onStartRest: (setKey: string, seconds: number) => void;
    readOnly?: boolean;
    restState: RestState | null;
  };
  t: TFunction;
};

export function ActiveExerciseSetDeck(props: ActiveExerciseSetDeckProps): React.JSX.Element {
  const styles = useThemedStyles(createStyles);
  const { draft, screen, t } = props;
  const [activeIndex, setActiveIndex] = useState(() => initialActiveSetIndex(screen.item, draft.setCount));

  useEffect(() => {
    setActiveIndex(initialActiveSetIndex(screen.item, draft.setCount));
  }, [draft.setCount, screen.item.id]);

  const setIndexes = useMemo(
    () => Array.from({ length: Math.max(1, draft.setCount) }, (_, idx) => idx + 1),
    [draft.setCount],
  );

  return (
    <View style={styles.root}>
      <ExerciseCardMedia
        category={screen.item.type}
        height={MEDIA_HEIGHT}
        mediaUrl={screen.item.mediaUrl}
        title={screen.item.displayName}
        youtubeUrl={readSessionYoutubeUrl(screen.item)}
      />
      <CardDeck
        currentIndex={activeIndex}
        data={setIndexes}
        keyExtractor={(setIndex) => `${screen.item.id}:${setIndex}`}
        onIndexChange={setActiveIndex}
        renderItem={(setIndex) => (
          <View style={styles.cardWrap}>
            <Text style={styles.setOfLabel} testID="active-set-deck-label">
              {t('mobile.client.cardView.setOf', { current: setIndex, total: draft.setCount })}
            </Text>
            <ExerciseSetCard
              draft={draft}
              history={props.history}
              onFocus={props.onFocus}
              onSetSaved={() => setActiveIndex((current) => nextSetCardIndex(current, draft.setCount))}
              remaining={props.remaining}
              save={props.save}
              screen={screen}
              setIndex={setIndex}
              t={t}
            />
          </View>
        )}
        testID="active-exercise-set-deck"
      />
    </View>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    cardWrap: { gap: 8 },
    root: { gap: 14 },
    setOfLabel: { color: t.accentText, fontSize: 13, fontWeight: '800', paddingHorizontal: 4 },
  });
}
