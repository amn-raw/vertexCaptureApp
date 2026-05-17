import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable, BackHandler, Modal, Animated, Easing } from 'react-native';
import ScreenBackground from '../components/ScreenBackground';
import Board from '../components/Board';
import PlayerCorner from '../components/PlayerCorner';
import PrimaryButton from '../components/PrimaryButton';
import {
  createGameState,
  startTrace,
  extendTrace,
  clearTrace,
  executeMove,
  isTraceComplete,
  skipTurn,
  DEFAULT_CONFIG,
} from '../game/engine';
import { fonts, palette, playerColors, radii, shadows } from '../theme/theme';

function configForPlayers(playerCount) {
  // 2P: tighter board, more pieces. 3-4P: scale down pieces so the board can breathe.
  const base = { ...DEFAULT_CONFIG };
  if (playerCount === 2) return { ...base, initialPiecesPerPlayer: 12 };
  if (playerCount === 3) return { ...base, initialPiecesPerPlayer: 9 };
  return { ...base, initialPiecesPerPlayer: 7 };
}

const CORNER_BY_PLAYER = { 1: 'tl', 2: 'tr', 3: 'bl', 4: 'br' };

export default function GameScreen({ navigation, route }) {
  const playerCount = route?.params?.playerCount || 2;
  const [state, setState] = useState(() => createGameState(playerCount, configForPlayers(playerCount)));
  const [layout, setLayout] = useState({ width: 0, height: 0 });
  const [showQuit, setShowQuit] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;
  const timerAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (state.gameOver) {
      const t = setTimeout(() => {
        navigation.replace('Results', {
          finalRanking: state.finalRanking,
          playerCount,
        });
      }, 800);
      return () => clearTimeout(t);
    }
  }, [state.gameOver, state.finalRanking, navigation, playerCount]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!state.gameOver) {
        setShowQuit(true);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [state.gameOver]);

  // Per-turn timer. The numeric seconds tick every 1s for the banner display,
  // while a separate Animated.Value drives the ring's stroke continuously
  // (frame-by-frame) so the visual countdown is perfectly smooth. When the
  // animation finishes, the engine skips the turn (player NOT eliminated).
  useEffect(() => {
    if (state.gameOver) return undefined;
    if (state.eliminated[state.currentPlayer]) return undefined;

    const total = state.config.turnDurationSec;
    let secondsLeft = state.turnTimer || total;

    timerAnim.setValue(secondsLeft / total);
    const animation = Animated.timing(timerAnim, {
      toValue: 0,
      duration: secondsLeft * 1000,
      easing: Easing.linear,
      useNativeDriver: false,
    });

    let triggered = false;
    animation.start(({ finished }) => {
      if (finished && !triggered) {
        triggered = true;
        setState((prev) => {
          if (prev.gameOver) return prev;
          if (prev.eliminated[prev.currentPlayer]) return prev;
          return skipTurn(prev);
        });
      }
    });

    const interval = setInterval(() => {
      secondsLeft -= 1;
      if (secondsLeft <= 0) {
        clearInterval(interval);
        return;
      }
      setState((prev) => {
        if (prev.gameOver || prev.eliminated[prev.currentPlayer]) return prev;
        return { ...prev, turnTimer: secondsLeft };
      });
    }, 1000);

    return () => {
      animation.stop();
      clearInterval(interval);
    };
    // Intentionally narrow deps: we only want to (re)start the timer when the
    // active player changes or the game ends — NOT on every 1s state.turnTimer
    // tick, which would reset the smooth animation each second.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.currentPlayer, state.gameOver]);

  const onVertexPress = (vertexIndex) => {
    setState((prev) => {
      if (prev.gameOver) return prev;
      if (prev.eliminated[prev.currentPlayer]) return prev;

      const vertex = prev.board[vertexIndex];
      const isOwnPiece = vertex.occupied === prev.currentPlayer;

      if (!prev.isTracingPath) {
        if (isOwnPiece) return startTrace(prev, vertexIndex);
        return prev;
      }

      // Already tracing.
      const path = prev.currentPathTrace;
      const startIdx = path[0];

      if (vertexIndex === startIdx) {
        return clearTrace(prev);
      }

      const startInfo = prev.board[startIdx];
      const willBeFinalStep = path.length === startInfo.jumpValue;
      if (willBeFinalStep && vertex.occupied !== null) {
        // The destination of a completed path must be empty.
        return prev;
      }

      // Tapping any other own piece is NOT a "switch selection" gesture — the
      // user must first tap the start vertex to cancel the current trace.
      // However, an own piece may still be a valid INTERMEDIATE step on the
      // path (own pieces are not captured), so we let extendTrace decide:
      // only neighbors of the last step extend the path; non-neighbor own
      // piece taps fall through to extendTrace and are silently no-op'd
      // because they are not in the adjacency of the last vertex.

      const extended = extendTrace(prev, vertexIndex);
      if (extended === prev) return prev;

      if (isTraceComplete(extended)) {
        const result = executeMove(extended, extended.currentPathTrace);
        if (result.success) return result.state;
        return clearTrace(prev);
      }

      return extended;
    });
  };

  const boardSize = useMemo(() => {
    const horizontal = layout.width - 32;
    const vertical = layout.height - 320;
    return Math.max(180, Math.min(horizontal, vertical));
  }, [layout]);

  const cornerSize = useMemo(() => {
    const target = Math.min(layout.width * 0.22, 110);
    return Math.max(72, Math.round(target));
  }, [layout.width]);

  const renderCorner = (id) => {
    const active = id <= playerCount;
    const eliminated = Boolean(state.eliminated[id]);
    const isCurrent = state.currentPlayer === id && !eliminated;
    return (
      <PlayerCorner
        playerId={id}
        size={cornerSize}
        pieces={state.playerPieces[id]}
        isCurrent={isCurrent}
        isEliminated={eliminated}
        isInactive={!active}
        timerAnimation={isCurrent ? timerAnim : null}
        corner={CORNER_BY_PLAYER[id]}
      />
    );
  };

  const formattedTime = formatSeconds(state.turnTimer);
  const currentLabel = state.eliminated[state.currentPlayer]
    ? 'Spectating'
    : `Player ${state.currentPlayer}`;

  return (
    <ScreenBackground>
      <View style={styles.container} onLayout={(e) => setLayout(e.nativeEvent.layout)}>
        <View style={styles.topBar}>
          <View style={[styles.banner, shadows.card, { backgroundColor: playerColors[state.currentPlayer]?.secondary || palette.white }]}>
            <View style={[styles.bannerDot, { backgroundColor: playerColors[state.currentPlayer]?.primary || palette.ink }]} />
            <Text allowFontScaling={false} style={styles.bannerText}>{currentLabel}'s turn</Text>
            <Text allowFontScaling={false} style={styles.bannerTime}>{formattedTime}</Text>
          </View>
          <Pressable
            onPress={() => setShowQuit(true)}
            style={({ pressed }) => [styles.closeBtn, shadows.button, { transform: [{ translateY: pressed ? 1 : 0 }] }]}
            hitSlop={12}
            accessibilityLabel="Close game"
          >
            <Text allowFontScaling={false} style={styles.closeBtnText}>×</Text>
          </Pressable>
        </View>

        <View style={styles.row}>
          {renderCorner(1)}
          <View style={{ flex: 1 }} />
          {renderCorner(2)}
        </View>

        <View style={styles.boardWrap}>
          {boardSize > 0 ? (
            <Board
              size={boardSize}
              state={state}
              onVertexPress={onVertexPress}
              interactive={!state.gameOver && !state.eliminated[state.currentPlayer]}
            />
          ) : null}
        </View>

        <View style={styles.row}>
          {renderCorner(3)}
          <View style={{ flex: 1 }} />
          {renderCorner(4)}
        </View>

        {state.isTracingPath ? (
          <View style={styles.hint}>
            <Text allowFontScaling={false} style={styles.hintText}>
              Trace {state.board[state.currentPathTrace[0]].jumpValue - (state.currentPathTrace.length - 1)} more step(s)
            </Text>
          </View>
        ) : (
          <View style={styles.hint}>
            <Text allowFontScaling={false} style={styles.hintText}>Tap one of your pieces to start</Text>
          </View>
        )}
      </View>

      <Modal visible={showQuit} animationType="fade" transparent>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, shadows.card]}>
            <Text allowFontScaling={false} style={styles.modalTitle}>Quit game?</Text>
            <Text allowFontScaling={false} style={styles.modalBody}>Your progress will be lost.</Text>
            <View style={styles.modalRow}>
              <PrimaryButton size="md" color={palette.green} textColor={palette.white} label="Keep playing" onPress={() => setShowQuit(false)} />
              <View style={{ width: 12 }} />
              <PrimaryButton size="md" color={palette.pink} textColor={palette.white} label="Quit" onPress={() => navigation.replace('Title')} />
            </View>
          </View>
        </View>
      </Modal>
    </ScreenBackground>
  );
}

function formatSeconds(seconds) {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12, justifyContent: 'space-between' },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: palette.white,
    borderWidth: 3,
    borderColor: palette.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontFamily: fonts.display,
    fontSize: 24,
    color: palette.ink,
    lineHeight: 28,
    marginTop: -2,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 3,
    borderColor: palette.outline,
  },
  bannerDot: { width: 12, height: 12, borderRadius: 6, marginRight: 8 },
  bannerText: { fontFamily: fonts.display, color: palette.ink, fontSize: 14 },
  bannerTime: { fontFamily: fonts.display, color: palette.ink, fontSize: 14, marginLeft: 10 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  boardWrap: { alignItems: 'center', justifyContent: 'center' },
  hint: { alignItems: 'center', paddingVertical: 6 },
  hintText: { fontFamily: fonts.body, color: palette.ink, fontSize: 14 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(43,45,92,0.55)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  modalCard: { backgroundColor: palette.white, borderRadius: radii.lg, borderWidth: 3, borderColor: palette.outline, padding: 24, width: '100%', maxWidth: 360 },
  modalTitle: { fontFamily: fonts.display, fontSize: 22, color: palette.ink, textAlign: 'center' },
  modalBody: { fontFamily: fonts.body, fontSize: 14, color: palette.inkSoft, textAlign: 'center', marginTop: 8, marginBottom: 16 },
  modalRow: { flexDirection: 'row', justifyContent: 'center' },
});
