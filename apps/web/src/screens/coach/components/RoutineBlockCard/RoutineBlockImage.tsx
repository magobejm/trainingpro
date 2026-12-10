import React from 'react';
import { Image, View } from 'react-native';
import { s } from '../../RoutinePlanner.styles';
import type { DraftBlock } from '../../RoutinePlanner.types';
import { getFullUrl } from '../RoutinePlanner/ExercisePickerModal.utils';
import { useExerciseThumbnail } from '../../../../data/hooks/useExerciseThumbnail';

const RESIZE_MODE_COVER = 'cover' as const;

export function RoutineBlockImage({ block }: { block: Pick<DraftBlock, 'type' | 'libraryId'> }): React.JSX.Element {
  const { data: exercise } = useExerciseThumbnail(block.libraryId);
  const imageUrl = getFullUrl(block.type, exercise?.mediaUrl);
  return (
    <View style={s.blockImageWrap}>
      <Image resizeMode={RESIZE_MODE_COVER} source={{ uri: imageUrl }} style={s.blockBodyImage} />
    </View>
  );
}
