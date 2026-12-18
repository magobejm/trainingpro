import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { YouTubeVideoModal } from '../../components/YouTubeVideoModal';
import { showToast } from '../../shell/client/feedback';
import { useThemedStyles, type MobileTheme } from '../../theme/theme';
import type { SessionItem } from '../../data/hooks/useTodaySession';
import { getStrengthSessionItemId, readSessionYoutubeUrl } from './active-exercise.helpers';
import { ExerciseActionBar } from './ActiveExerciseSetPanel';
import { ExerciseCommentModal } from './ExerciseCommentModal';
import { ExerciseNotesPanel } from './ExerciseNotesPanel';

export function CircuitStepHelp(props: { item: SessionItem; sessionId: string }): React.JSX.Element {
  const { t } = useTranslation();
  const styles = useThemedStyles(createStyles);
  const [comment, setComment] = useState(false);
  const [notes, setNotes] = useState(false);
  const [video, setVideo] = useState(false);
  const youtubeUrl = readSessionYoutubeUrl(props.item);
  return (
    <>
      <ExerciseActionBar
        inset
        onOpenComment={() => setComment(true)}
        onOpenNotes={() => setNotes(true)}
        onOpenVideo={() => openVideo(youtubeUrl, setVideo, t)}
        t={t}
      />
      <ExerciseCommentModal
        exerciseName={props.item.displayName}
        onClose={() => setComment(false)}
        routineDayLabel={t('client.today.title')}
        sessionId={props.sessionId}
        sessionItemId={getStrengthSessionItemId(props.item)}
        visible={comment}
      />
      <YouTubeVideoModal
        onClose={() => setVideo(false)}
        title={props.item.displayName}
        visible={video}
        youtubeUrl={youtubeUrl}
      />
      <Modal animationType={'fade'} onRequestClose={() => setNotes(false)} transparent visible={notes}>
        <Pressable onPress={() => setNotes(false)} style={styles.backdrop}>
          <View style={styles.card}>
            <ExerciseNotesPanel coachInstructions={props.item.coachInstructions} trainerNote={props.item.notes} />
            {props.item.coachInstructions?.trim() || props.item.notes?.trim() ? null : (
              <Text style={styles.empty}>{t('mobile.client.exercise.indicationsEmpty')}</Text>
            )}
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

function openVideo(url: null | string, open: (value: boolean) => void, t: (key: string) => string): void {
  if (!url) {
    showToast(t('mobile.client.exercise.videoEmpty'));
    return;
  }
  open(true);
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    backdrop: { alignItems: 'center', backgroundColor: t.overlay, flex: 1, justifyContent: 'center', padding: 24 },
    card: { backgroundColor: t.bgCard, borderRadius: t.radiusXl, maxHeight: '70%', padding: 16, width: '100%' },
    empty: { color: t.textMuted, fontSize: 14 },
  });
}
