import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import ScreenBackground from '../components/ScreenBackground';
import PrimaryButton from '../components/PrimaryButton';
import { fonts, palette, playerColors, radii, shadows } from '../theme/theme';

const PLACE_LABELS = ['Winner', 'Runner-up', '3rd', '4th'];
const PLACE_COLORS = ['#FFD23F', '#C7CCE0', '#E0A56E', '#9DA6CF'];

export default function ResultsScreen({ navigation, route }) {
  const ranking = route?.params?.finalRanking || [];
  const playerCount = route?.params?.playerCount || ranking.length;

  return (
    <ScreenBackground colors={[palette.bgTop, '#FFE9C7']}>
      <View style={styles.container}>
        <Text allowFontScaling={false} style={styles.heading}>Game Over</Text>
        <Text allowFontScaling={false} style={styles.subheading}>
          {ranking[0] ? `Player ${ranking[0]} wins!` : 'No winner'}
        </Text>

        <View style={styles.list}>
          {ranking.map((playerId, index) => (
            <RankRow key={playerId} playerId={playerId} place={index + 1} delay={index * 120} />
          ))}
        </View>

        <View style={styles.actions}>
          <PrimaryButton
            label="Play Again"
            color={palette.yellow}
            onPress={() => navigation.replace('Game', { playerCount })}
          />
          <View style={{ height: 12 }} />
          <PrimaryButton
            label="Home"
            color={palette.green}
            textColor={palette.white}
            size="md"
            onPress={() => navigation.replace('Title')}
          />
        </View>
      </View>
    </ScreenBackground>
  );
}

function RankRow({ playerId, place, delay }) {
  const slide = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(slide, {
      toValue: 1,
      duration: 450,
      delay,
      easing: Easing.out(Easing.back(1.4)),
      useNativeDriver: true,
    }).start();
  }, [slide, delay]);

  const translateY = slide.interpolate({ inputRange: [0, 1], outputRange: [16, 0] });
  const opacity = slide;

  const colors = playerColors[playerId] || playerColors[1];
  const placeColor = PLACE_COLORS[place - 1] || palette.disabledSeat;
  const label = PLACE_LABELS[place - 1] || `${place}th`;

  return (
    <Animated.View style={[styles.row, shadows.card, { backgroundColor: colors.secondary, transform: [{ translateY }], opacity }]}>
      <View style={[styles.placeChip, { backgroundColor: placeColor, borderColor: palette.outline }]}>
        <Text allowFontScaling={false} style={styles.placeText}>{place}</Text>
      </View>
      <View style={[styles.dot, { backgroundColor: colors.primary }]} />
      <Text allowFontScaling={false} style={styles.playerLabel}>Player {playerId}</Text>
      <Text allowFontScaling={false} style={styles.placeName}>{label}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24, paddingTop: 60, paddingBottom: 32 },
  heading: { fontFamily: fonts.display, fontSize: 40, color: palette.ink, textAlign: 'center' },
  subheading: { fontFamily: fonts.body, fontSize: 18, color: palette.inkSoft, textAlign: 'center', marginTop: 6, marginBottom: 24 },
  list: { gap: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: radii.lg,
    borderWidth: 3,
    borderColor: palette.outline,
  },
  placeChip: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  placeText: { fontFamily: fonts.display, fontSize: 16, color: palette.ink },
  dot: { width: 18, height: 18, borderRadius: 9, marginRight: 10, borderWidth: 2, borderColor: palette.outline },
  playerLabel: { fontFamily: fonts.display, color: palette.ink, fontSize: 18, flex: 1 },
  placeName: { fontFamily: fonts.body, color: palette.ink, fontSize: 14 },
  actions: { marginTop: 'auto', alignItems: 'center' },
});
