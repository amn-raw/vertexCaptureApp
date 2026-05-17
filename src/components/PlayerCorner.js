import React, { useMemo } from 'react';
import { Animated, View, Text, StyleSheet } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { palette, playerColors, fonts, shadows } from '../theme/theme';

const AnimatedRect = Animated.createAnimatedComponent(Rect);

/**
 * PlayerCorner — square avatar with a rounded-rect timer ring drawn entirely
 * in SVG. The colored bar around the square shrinks as the turn timer counts
 * down. The wrapping View has no border or overflow clipping so the ring's
 * stroke is visible flush on every side.
 */
export default function PlayerCorner({
  playerId,
  size = 88,
  pieces,
  isCurrent,
  isEliminated,
  isInactive,
  timerAnimation,
  corner = 'tl',
}) {
  const colors = playerColors[playerId] || playerColors[1];
  const ringStroke = 9;
  // 1px buffer between the ring's outer edge and the SVG canvas edge stops
  // anti-aliasing from clipping the bottom and right sides.
  const margin = 1;
  const inset = margin + ringStroke / 2;
  const inner = size - 2 * inset;
  const cornerRadius = 18;
  const perimeter = 4 * (inner - 2 * cornerRadius) + 2 * Math.PI * cornerRadius;
  const dashOffset = useMemo(() => {
    if (!timerAnimation) return 0;
    return timerAnimation.interpolate({
      inputRange: [0, 1],
      outputRange: [-perimeter, 0],
    });
  }, [timerAnimation, perimeter]);

  const tone = isInactive
    ? palette.disabledSeat
    : isEliminated
    ? '#D5D8E8'
    : colors.secondary;

  const accent = isInactive ? palette.inkSoft : colors.primary;
  const idleStroke = isInactive ? palette.inkSoft : isEliminated ? '#9DA3C5' : palette.outline;

  const labelText = isInactive ? 'Empty' : isEliminated ? 'Out' : `P${playerId}`;

  return (
    <View style={[styles.wrap, shadows.card, alignmentStyles[corner]]}>
      <View style={[styles.square, { width: size, height: size, opacity: isInactive ? 0.55 : 1 }]}>
        <Svg width={size} height={size} pointerEvents="none">
          {/* Background fill of the corner card */}
          <Rect
            x={inset}
            y={inset}
            width={inner}
            height={inner}
            rx={cornerRadius}
            ry={cornerRadius}
            fill={tone}
            stroke={idleStroke}
            strokeWidth={3}
            strokeOpacity={isCurrent ? 0 : 1}
          />

          {isCurrent && !isEliminated && !isInactive ? (
            <>
              {/* Faint full ring as the background of the timer bar. */}
              <Rect
                x={inset}
                y={inset}
                width={inner}
                height={inner}
                rx={cornerRadius}
                ry={cornerRadius}
                fill="transparent"
                stroke={accent}
                strokeWidth={ringStroke}
                strokeOpacity={0.2}
              />
              {/* Continuously-animated timer bar. strokeDashoffset is driven by
                  an Animated.Value so the depletion is frame-by-frame smooth. */}
              <AnimatedRect
                x={inset}
                y={inset}
                width={inner}
                height={inner}
                rx={cornerRadius}
                ry={cornerRadius}
                fill="transparent"
                stroke={accent}
                strokeWidth={ringStroke}
                strokeDasharray={`${perimeter} ${perimeter}`}
                strokeDashoffset={dashOffset}
                strokeLinecap="butt"
              />
            </>
          ) : null}
        </Svg>

        <View style={styles.center} pointerEvents="none">
          <Text allowFontScaling={false} style={[styles.label, { color: accent }]}>
            {labelText}
          </Text>
          <Text
            allowFontScaling={false}
            style={[styles.pieces, { color: isEliminated || isInactive ? palette.inkSoft : palette.ink }]}
          >
            {isInactive ? '—' : `${pieces ?? 0} pcs`}
          </Text>
          {isEliminated ? (
            <View style={styles.outBadge}>
              <Text allowFontScaling={false} style={styles.outBadgeText}>OUT</Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const alignmentStyles = StyleSheet.create({
  tl: { alignItems: 'flex-start' },
  tr: { alignItems: 'flex-end' },
  bl: { alignItems: 'flex-start' },
  br: { alignItems: 'flex-end' },
});

const styles = StyleSheet.create({
  wrap: {},
  square: {
    position: 'relative',
  },
  center: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: fonts.display,
    fontSize: 18,
    letterSpacing: 0.5,
  },
  pieces: {
    fontFamily: fonts.body,
    fontSize: 12,
    marginTop: 2,
  },
  outBadge: {
    marginTop: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: palette.ink,
    borderRadius: 999,
  },
  outBadgeText: {
    fontFamily: fonts.display,
    fontSize: 9,
    color: palette.white,
    letterSpacing: 1,
  },
});
