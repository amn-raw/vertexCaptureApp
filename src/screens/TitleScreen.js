import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import ScreenBackground from '../components/ScreenBackground';
import PrimaryButton from '../components/PrimaryButton';
import { fonts, palette, playerColors } from '../theme/theme';

export default function TitleScreen({ navigation }) {
  const bounce = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(bounce, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(bounce, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    ).start();
    Animated.loop(
      Animated.timing(spin, { toValue: 1, duration: 16000, easing: Easing.linear, useNativeDriver: true }),
    ).start();
  }, [bounce, spin]);

  const translateY = bounce.interpolate({ inputRange: [0, 1], outputRange: [0, -10] });
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <ScreenBackground>
      <View style={styles.container}>
        <Animated.View style={[styles.logoOuter, { transform: [{ translateY }] }]}>
          <Animated.View style={{ transform: [{ rotate }] }}>
            <Svg width={200} height={200} viewBox="0 0 200 200">
              <Line x1={50} y1={60} x2={150} y2={60} stroke={palette.outline} strokeWidth={4} />
              <Line x1={50} y1={140} x2={150} y2={140} stroke={palette.outline} strokeWidth={4} />
              <Line x1={50} y1={60} x2={50} y2={140} stroke={palette.outline} strokeWidth={4} />
              <Line x1={150} y1={60} x2={150} y2={140} stroke={palette.outline} strokeWidth={4} />
              <Line x1={50} y1={60} x2={150} y2={140} stroke={palette.outline} strokeWidth={4} />
              <Line x1={150} y1={60} x2={50} y2={140} stroke={palette.outline} strokeWidth={4} />
              <Circle cx={50} cy={60} r={16} fill={playerColors[1].primary} stroke={palette.outline} strokeWidth={3} />
              <Circle cx={150} cy={60} r={16} fill={playerColors[2].primary} stroke={palette.outline} strokeWidth={3} />
              <Circle cx={50} cy={140} r={16} fill={playerColors[3].primary} stroke={palette.outline} strokeWidth={3} />
              <Circle cx={150} cy={140} r={16} fill={playerColors[4].primary} stroke={palette.outline} strokeWidth={3} />
              <Circle cx={100} cy={100} r={20} fill={palette.yellow} stroke={palette.outline} strokeWidth={3} />
            </Svg>
          </Animated.View>
        </Animated.View>

        <Text allowFontScaling={false} style={styles.title}>Vertex</Text>
        <Text allowFontScaling={false} style={styles.titleAccent}>Capture</Text>
        <Text allowFontScaling={false} style={styles.tagline}>Hop. Capture. Conquer.</Text>

        <View style={styles.actions}>
          <PrimaryButton
            label="Play"
            color={palette.yellow}
            onPress={() => navigation.navigate('Setup')}
          />
          <View style={{ height: 14 }} />
          <PrimaryButton
            label="How to play"
            color={palette.green}
            textColor={palette.white}
            size="md"
            onPress={() => navigation.navigate('Setup', { showRules: true })}
          />
        </View>
      </View>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  logoOuter: { marginBottom: 8 },
  title: { fontFamily: fonts.display, fontSize: 56, color: palette.ink, letterSpacing: 1 },
  titleAccent: {
    fontFamily: fonts.display,
    fontSize: 56,
    color: palette.pink,
    marginTop: -16,
    letterSpacing: 1,
  },
  tagline: {
    fontFamily: fonts.body,
    fontSize: 16,
    color: palette.inkSoft,
    marginTop: 8,
    marginBottom: 36,
  },
  actions: { width: '100%', alignItems: 'center' },
});
