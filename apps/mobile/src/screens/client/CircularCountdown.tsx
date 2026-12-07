import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';
import {
  circularProgressOffset,
  circularRingMetrics,
  countdownFaceFontSize,
  countdownFaceParts,
} from './circular-countdown.utils';

type CircularCountdownProps = {
  remaining: number;
  size: number;
  strokeWidth: number;
  totalSeconds: number;
};

export function CircularCountdown(props: CircularCountdownProps): React.JSX.Element {
  const { theme } = useMobileTheme();
  const styles = useThemedStyles(createStyles);
  const { remaining, size, strokeWidth, totalSeconds } = props;
  const { circumference, cx, cy, radius } = circularRingMetrics(size, strokeWidth);
  const offset = circularProgressOffset(remaining, totalSeconds, circumference);
  const parts = countdownFaceParts(size, remaining);
  const fontSize = countdownFaceFontSize(parts.length);

  return (
    <View style={[styles.wrap, { height: size, width: size }]}>
      <Svg height={size} width={size}>
        <Circle cx={cx} cy={cy} fill={'none'} r={radius} stroke={theme.emeraldSoft} strokeWidth={strokeWidth} />
        <G transform={`rotate(-90 ${cx} ${cy})`}>
          <Circle
            cx={cx}
            cy={cy}
            fill={'none'}
            r={radius}
            stroke={theme.emerald}
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={offset}
            strokeLinecap={'round'}
            strokeWidth={strokeWidth}
          />
        </G>
      </Svg>
      {parts.length > 0 ? (
        <View style={[styles.face, { padding: strokeWidth + 8 }]}>
          {parts.map((part) => (
            <Text key={part.unit} numberOfLines={1} style={[styles.line, { fontSize }]}>
              {`${part.value} ${part.unit}`}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    wrap: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    face: {
      alignItems: 'center',
      bottom: 0,
      justifyContent: 'center',
      left: 0,
      position: 'absolute',
      right: 0,
      top: 0,
    },
    line: {
      color: t.textStrong,
      fontWeight: '800',
      textAlign: 'center',
    },
  });
}
