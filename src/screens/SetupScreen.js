import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Modal } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import ScreenBackground from '../components/ScreenBackground';
import PrimaryButton from '../components/PrimaryButton';
import { fonts, palette, playerColors, radii, shadows } from '../theme/theme';

const PLAYER_OPTIONS = [2, 3, 4];

export default function SetupScreen({ navigation, route }) {
  const [playerCount, setPlayerCount] = useState(2);
  const [showRules, setShowRules] = useState(Boolean(route?.params?.showRules));

  return (
    <ScreenBackground>
      <View style={styles.container}>
        <Text allowFontScaling={false} style={styles.heading}>Game Setup</Text>
        <Text allowFontScaling={false} style={styles.subheading}>How many players?</Text>

        <View style={styles.optionsRow}>
          {PLAYER_OPTIONS.map((n) => (
            <PlayerCountTile
              key={n}
              count={n}
              selected={playerCount === n}
              onPress={() => setPlayerCount(n)}
            />
          ))}
        </View>

        <View style={styles.previewRow}>
          {[1, 2, 3, 4].map((id) => {
            const active = id <= playerCount;
            const color = playerColors[id];
            return (
              <View
                key={id}
                style={[
                  styles.previewChip,
                  {
                    backgroundColor: active ? color.secondary : palette.disabledSeat,
                    borderColor: active ? color.primary : palette.inkSoft,
                    opacity: active ? 1 : 0.5,
                  },
                ]}
              >
                <View style={[styles.previewDot, { backgroundColor: active ? color.primary : palette.inkSoft }]} />
                <Text allowFontScaling={false} style={styles.previewText}>P{id}</Text>
              </View>
            );
          })}
        </View>

        <View style={styles.actions}>
          <PrimaryButton
            label="Start Game"
            color={palette.yellow}
            onPress={() => navigation.replace('Game', { playerCount })}
          />
          <View style={{ height: 12 }} />
          <Pressable onPress={() => setShowRules(true)}>
            <Text allowFontScaling={false} style={styles.linkText}>How to play</Text>
          </Pressable>
        </View>
      </View>

      <Modal visible={showRules} animationType="fade" transparent onRequestClose={() => setShowRules(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setShowRules(false)}>
          <Pressable style={[styles.modalCard, shadows.card]} onPress={() => {}}>
            <Pressable
              onPress={() => setShowRules(false)}
              style={styles.modalClose}
              hitSlop={12}
              accessibilityLabel="Close rules"
            >
              <Text allowFontScaling={false} style={styles.modalCloseText}>×</Text>
            </Pressable>
            <Text allowFontScaling={false} style={styles.modalTitle}>How to Play</Text>
            <RuleLine n={1} text="Tap your piece to pick it up." />
            <RuleLine n={2} text="The number on the vertex is your jump length." />
            <RuleLine n={3} text="Trace a path of exactly that many edges. No repeats." />
            <RuleLine n={4} text="Pieces of other players on your path are captured." />
            <RuleLine n={5} text="Land on an empty vertex to finish your turn." />
            <RuleLine n={6} text="No move within 60s — your turn is skipped." />
            <RuleLine n={7} text="Run out of pieces or legal moves — you're out." />
            <RuleLine n={8} text="Last player standing wins. Eliminated players spectate." />
            <View style={{ height: 16 }} />
            <PrimaryButton label="Got it" color={palette.green} textColor={palette.white} size="md" onPress={() => setShowRules(false)} />
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenBackground>
  );
}

function PlayerCountTile({ count, selected, onPress }) {
  const colors = [1, 2, 3, 4].slice(0, count).map((p) => playerColors[p].primary);
  return (
    <Pressable onPress={onPress} style={[styles.tileShadow, shadows.button]}>
      <View
        style={[
          styles.tile,
          {
            backgroundColor: selected ? palette.yellow : palette.white,
            borderColor: palette.outline,
          },
        ]}
      >
        <Svg width={56} height={56} viewBox="0 0 60 60">
          {colors.map((c, i) => {
            const positions = [
              { cx: 18, cy: 18 },
              { cx: 42, cy: 18 },
              { cx: 18, cy: 42 },
              { cx: 42, cy: 42 },
            ];
            const pos = positions[i];
            return (
              <Circle
                key={i}
                cx={pos.cx}
                cy={pos.cy}
                r={9}
                fill={c}
                stroke={palette.outline}
                strokeWidth={2}
              />
            );
          })}
        </Svg>
        <Text allowFontScaling={false} style={styles.tileLabel}>{count} Players</Text>
      </View>
    </Pressable>
  );
}

function RuleLine({ n, text }) {
  return (
    <View style={styles.ruleLine}>
      <View style={styles.ruleNumber}>
        <Text allowFontScaling={false} style={styles.ruleNumberText}>{n}</Text>
      </View>
      <Text allowFontScaling={false} style={styles.ruleText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24, paddingTop: 60, paddingBottom: 40 },
  heading: {
    fontFamily: fonts.display,
    fontSize: 36,
    color: palette.ink,
    textAlign: 'center',
  },
  subheading: {
    fontFamily: fonts.body,
    fontSize: 18,
    color: palette.inkSoft,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 28,
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  tileShadow: { flex: 1, borderRadius: radii.lg },
  tile: {
    borderRadius: radii.lg,
    borderWidth: 3,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLabel: {
    fontFamily: fonts.display,
    fontSize: 14,
    color: palette.ink,
    marginTop: 6,
  },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: 28,
  },
  previewChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 2,
  },
  previewDot: { width: 12, height: 12, borderRadius: 6, marginRight: 6 },
  previewText: { fontFamily: fonts.display, color: palette.ink, fontSize: 13 },
  actions: { marginTop: 'auto', alignItems: 'center' },
  linkText: { fontFamily: fonts.body, color: palette.ink, textDecorationLine: 'underline' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(43,45,92,0.55)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  modalCard: { backgroundColor: palette.white, borderRadius: radii.lg, borderWidth: 3, borderColor: palette.outline, padding: 24, width: '100%', maxWidth: 420 },
  modalClose: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: palette.outline,
    backgroundColor: palette.white,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  modalCloseText: { fontFamily: fonts.display, fontSize: 22, color: palette.ink, lineHeight: 24, marginTop: -2 },
  modalTitle: { fontFamily: fonts.display, fontSize: 24, color: palette.ink, textAlign: 'center', marginBottom: 12 },
  ruleLine: { flexDirection: 'row', alignItems: 'center', marginVertical: 4 },
  ruleNumber: { width: 26, height: 26, borderRadius: 13, backgroundColor: palette.yellow, borderWidth: 2, borderColor: palette.outline, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  ruleNumberText: { fontFamily: fonts.display, fontSize: 12, color: palette.ink },
  ruleText: { fontFamily: fonts.body, fontSize: 14, color: palette.ink, flex: 1 },
});
