import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';

const IMAGE_BLUR_RADIUS = 16;

type BlurredImageFrameProps = {
  imageUri: string;
  style?: StyleProp<ViewStyle>;
};

function BlurredImageFrameBase({ imageUri, style }: BlurredImageFrameProps): React.JSX.Element {
  const source = { uri: imageUri };

  return (
    <View style={[styles.frame, style]}>
      <Image blurRadius={IMAGE_BLUR_RADIUS} contentFit={'cover'} source={source} style={styles.backdrop} />
      <View style={styles.shade} />
      <Image contentFit={'contain'} source={source} style={styles.foreground} />
    </View>
  );
}

/** Memoizada: las listas de ejercicios se repintan al guardar series y las imágenes no cambian. */
export const BlurredImageFrame = React.memo(BlurredImageFrameBase);

const styles = StyleSheet.create({
  frame: {
    height: '100%',
    overflow: 'hidden',
    width: '100%',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  shade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(7, 12, 20, 0.2)',
  },
  foreground: {
    height: '100%',
    width: '100%',
  },
});
