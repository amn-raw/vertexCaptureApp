import React, { useMemo, useState } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Ellipse, G, Line, Rect, Text as SvgText } from 'react-native-svg';
import { palette, playerColors } from '../theme/theme';
import { getPotentialNextSteps } from '../game/engine';

const VIEWBOX = 600;
const PADDING = 50;

function vertexCoords(index, gridSize) {
  const row = Math.floor(index / gridSize);
  const col = index % gridSize;
  const inner = VIEWBOX - 2 * PADDING;
  const step = gridSize === 1 ? 0 : inner / (gridSize - 1);
  return { x: PADDING + col * step, y: PADDING + row * step };
}

export default function Board({ size, state, onVertexPress, interactive }) {
  const gridSize = state.config.gridSize;
  const numVertices = gridSize * gridSize;
  const potential = useMemo(() => getPotentialNextSteps(state), [state]);
  // Tracks the actual rendered pixel size of the inner SVG canvas so we can
  // map vertex SVG coords (0..VIEWBOX) to native pixels for the Pressable
  // hit-area overlay. react-native-svg's onPress on overlapping Circles is
  // unreliable on many Android devices, so we put native Pressables on top.
  const [canvasPx, setCanvasPx] = useState(0);

  const vertexRadius = Math.max(12, Math.round(((VIEWBOX - 2 * PADDING) / (gridSize - 1)) * 0.22));
  const pieceRadius = Math.round(vertexRadius * 0.85);
  const fontSize = Math.max(10, Math.round(vertexRadius * 0.7));

  const edges = useMemo(() => {
    const lines = [];
    const drawn = new Set();
    for (let i = 0; i < numVertices; i++) {
      const a = vertexCoords(i, gridSize);
      for (const n of state.adjacencyList[i] || []) {
        const id = `${Math.min(i, n)}-${Math.max(i, n)}`;
        if (drawn.has(id)) continue;
        drawn.add(id);
        const b = vertexCoords(n, gridSize);
        lines.push({ id, x1: a.x, y1: a.y, x2: b.x, y2: b.y });
      }
    }
    return lines;
  }, [state.adjacencyList, numVertices, gridSize]);

  const traceEdges = useMemo(() => {
    if (!state.isTracingPath || state.currentPathTrace.length < 2) return [];
    const out = [];
    for (let i = 0; i < state.currentPathTrace.length - 1; i++) {
      const a = vertexCoords(state.currentPathTrace[i], gridSize);
      const b = vertexCoords(state.currentPathTrace[i + 1], gridSize);
      out.push({ key: `t${i}`, x1: a.x, y1: a.y, x2: b.x, y2: b.y });
    }
    return out;
  }, [state.isTracingPath, state.currentPathTrace, gridSize]);

  const traceSet = useMemo(() => new Set(state.currentPathTrace), [state.currentPathTrace]);
  const startIdx = state.currentPathTrace[0];

  // Native pixel hit radius for the overlay Pressables. We make it generous
  // so taps near (but not exactly on) a vertex still register, especially on
  // small phones with imprecise touch.
  const hitRadiusPx = canvasPx
    ? Math.max(18, ((vertexRadius + pieceRadius * 0.3) / VIEWBOX) * canvasPx)
    : 0;

  return (
    <View style={[boardStyles.shadow, { width: size, height: size }]}>
      <View style={boardStyles.bottomRidge} />
      <View style={boardStyles.frame}>
        <View style={boardStyles.innerHighlight} pointerEvents="none" />
        <LinearGradient
          colors={['rgba(43,45,92,0.20)', 'rgba(43,45,92,0)']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 0.25 }}
          style={boardStyles.insetTop}
          pointerEvents="none"
        />
        <LinearGradient
          colors={['rgba(43,45,92,0.16)', 'rgba(43,45,92,0)']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 0.25, y: 0.5 }}
          style={boardStyles.insetLeft}
          pointerEvents="none"
        />
        <LinearGradient
          colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.55)']}
          start={{ x: 0.5, y: 0.78 }}
          end={{ x: 0.5, y: 1 }}
          style={boardStyles.insetBottom}
          pointerEvents="none"
        />
        <LinearGradient
          colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.4)']}
          start={{ x: 0.78, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={boardStyles.insetRight}
          pointerEvents="none"
        />
        <View
          style={boardStyles.canvas}
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            setCanvasPx(Math.min(width, height));
          }}
          pointerEvents="box-none"
        >
          <Svg
            width="100%"
            height="100%"
            viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`}
            pointerEvents="none"
          >
            <Rect x={0} y={0} width={VIEWBOX} height={VIEWBOX} fill={palette.white} rx={20} ry={20} />

            <G>
              {edges.map((e) => (
                <Line
                  key={e.id}
                  x1={e.x1}
                  y1={e.y1}
                  x2={e.x2}
                  y2={e.y2}
                  stroke={palette.edge}
                  strokeWidth={2}
                />
              ))}
            </G>

            <G>
              {state.board.map((vertex) => {
                const { x, y } = vertexCoords(vertex.id, gridSize);
                let fill = palette.vertex;
                let stroke = palette.vertexBorder;
                let strokeWidth = 2;

                if (state.isTracingPath && traceSet.has(vertex.id)) {
                  if (vertex.id === startIdx) {
                    fill = palette.vertex;
                    stroke = palette.pathTraceEdge;
                    strokeWidth = 4;
                  } else {
                    fill = palette.pathTrace;
                    stroke = palette.pathTraceEdge;
                    strokeWidth = 3;
                  }
                } else if (potential.has(vertex.id)) {
                  fill = palette.potentialMove;
                  stroke = palette.potentialMoveBorder;
                  strokeWidth = 3;
                }

                return (
                  <G key={`v${vertex.id}`}>
                    <Circle cx={x} cy={y} r={vertexRadius} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
                    <SvgText
                      x={x}
                      y={y + fontSize * 0.35}
                      fontSize={fontSize}
                      fontWeight="bold"
                      fill={palette.vertexNumber}
                      textAnchor="middle"
                    >
                      {vertex.jumpValue}
                    </SvgText>
                  </G>
                );
              })}
            </G>

            <G>
              {traceEdges.map((e) => (
                <Line
                  key={e.key}
                  x1={e.x1}
                  y1={e.y1}
                  x2={e.x2}
                  y2={e.y2}
                  stroke={palette.pathTraceEdge}
                  strokeWidth={5}
                  strokeLinecap="round"
                />
              ))}
            </G>

            <G>
              {state.board.map((vertex) => {
                if (vertex.occupied === null) return null;
                const { x, y } = vertexCoords(vertex.id, gridSize);
                const color = playerColors[vertex.occupied]?.primary || palette.ink;
                const isSelected = state.selectedPieceIndex === vertex.id;
                const fillAlpha = 0.34;
                const shineAlpha = isSelected ? 0.95 : 0.75;
                const shineCx = x - pieceRadius * 0.3;
                const shineCy = y - pieceRadius * 0.38;
                return (
                  <G key={`p${vertex.id}`}>
                    <Ellipse
                      cx={x + pieceRadius * 0.05}
                      cy={y + pieceRadius * 0.18}
                      rx={pieceRadius * 0.95}
                      ry={pieceRadius * 0.95}
                      fill={palette.outline}
                      fillOpacity={0.22}
                    />
                    <Circle
                      cx={x}
                      cy={y + pieceRadius * 0.05}
                      r={pieceRadius}
                      fill={color}
                      fillOpacity={Math.min(0.48, fillAlpha + 0.1)}
                    />
                    <Circle
                      cx={x}
                      cy={y}
                      r={pieceRadius}
                      fill={color}
                      fillOpacity={fillAlpha}
                      stroke={isSelected ? palette.selected : 'none'}
                      strokeWidth={isSelected ? 4 : 0}
                    />
                    <Ellipse
                      cx={shineCx}
                      cy={shineCy}
                      rx={pieceRadius * (isSelected ? 0.5 : 0.42)}
                      ry={pieceRadius * (isSelected ? 0.22 : 0.18)}
                      fill={palette.white}
                      fillOpacity={shineAlpha}
                      transform={`rotate(-32 ${shineCx} ${shineCy})`}
                    />
                  </G>
                );
              })}
            </G>
          </Svg>

          {/* Native Pressable hit-area overlay. One per vertex, positioned over
              the vertex's center. This bypasses react-native-svg touch handling
              entirely, which is unreliable on many Android devices. */}
          {interactive && canvasPx > 0
            ? state.board.map((vertex) => {
                const { x, y } = vertexCoords(vertex.id, gridSize);
                const px = (x / VIEWBOX) * canvasPx;
                const py = (y / VIEWBOX) * canvasPx;
                return (
                  <Pressable
                    key={`hit${vertex.id}`}
                    onPress={() => onVertexPress?.(vertex.id)}
                    hitSlop={8}
                    style={{
                      position: 'absolute',
                      left: px - hitRadiusPx,
                      top: py - hitRadiusPx,
                      width: hitRadiusPx * 2,
                      height: hitRadiusPx * 2,
                      borderRadius: hitRadiusPx,
                    }}
                    android_disableSound
                  />
                );
              })
            : null}
        </View>
      </View>
    </View>
  );
}

const boardStyles = StyleSheet.create({
  shadow: {
    shadowColor: '#1B1E45',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
    elevation: 10,
    borderRadius: 28,
  },
  bottomRidge: {
    position: 'absolute',
    left: 4,
    right: 4,
    bottom: -2,
    height: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    backgroundColor: '#1B1E45',
    opacity: 0.55,
  },
  frame: {
    flex: 1,
    backgroundColor: palette.white,
    borderRadius: 24,
    borderWidth: 4,
    borderColor: palette.outline,
    padding: 8,
    overflow: 'hidden',
  },
  canvas: {
    flex: 1,
    position: 'relative',
  },
  innerHighlight: {
    position: 'absolute',
    top: 4,
    left: 4,
    right: 4,
    height: 14,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.75)',
    opacity: 0.5,
  },
  insetTop: {
    position: 'absolute',
    top: 4,
    left: 4,
    right: 4,
    height: 28,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },
  insetLeft: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    width: 28,
    borderTopLeftRadius: 18,
    borderBottomLeftRadius: 18,
  },
  insetBottom: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    right: 4,
    height: 24,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },
  insetRight: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    right: 4,
    width: 24,
    borderTopRightRadius: 18,
    borderBottomRightRadius: 18,
  },
});
