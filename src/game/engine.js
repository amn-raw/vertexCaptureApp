/**
 * Vertex Capture engine — pure functions, no React, no view code.
 *
 * Move rule (unchanged from the 2P prototype):
 *   - A piece on a vertex with jumpValue J may travel along an orthogonal grid path
 *     of exactly J edges (no vertex repeats).
 *   - Each intermediate vertex occupied by a different player is captured (removed).
 *   - The final vertex must be empty.
 *
 * Multiplayer extension:
 *   - playerCount is 2..4. Player ids are 1..playerCount.
 *   - Turn order is cyclic over still-active players.
 *   - A player is eliminated when they have 0 pieces, when they have no legal move
 *     on their own turn, or when their turn timer expires (handled by the UI layer
 *     via eliminatePlayer()).
 *   - eliminationOrder is appended to in the order players go out. Final ranking is
 *     [winner, ...eliminationOrder.reverse()] — last eliminated places second.
 *   - Eliminated players cannot select pieces; the UI gates that.
 */

export const DEFAULT_CONFIG = {
  gridSize: 6,
  initialPiecesPerPlayer: 12,
  turnDurationSec: 60,
  maxJumpValue: 4,
};

export function buildAdjacencyList(gridSize) {
  const total = gridSize * gridSize;
  const adj = {};
  for (let i = 0; i < total; i++) {
    adj[i] = [];
    const row = Math.floor(i / gridSize);
    const col = i % gridSize;
    if (col > 0) adj[i].push(i - 1);
    if (col < gridSize - 1) adj[i].push(i + 1);
    if (row > 0) adj[i].push(i - gridSize);
    if (row < gridSize - 1) adj[i].push(i + gridSize);
  }
  return adj;
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function createGameState(playerCount, config = DEFAULT_CONFIG) {
  if (playerCount < 2 || playerCount > 4) {
    throw new Error('playerCount must be 2, 3 or 4');
  }
  const { gridSize, initialPiecesPerPlayer, turnDurationSec, maxJumpValue } = config;
  const numVertices = gridSize * gridSize;

  const board = Array.from({ length: numVertices }, (_, i) => ({
    id: i,
    row: Math.floor(i / gridSize),
    col: i % gridSize,
    jumpValue: 1 + Math.floor(Math.random() * maxJumpValue),
    occupied: null,
  }));

  const indices = shuffle(Array.from({ length: numVertices }, (_, i) => i));
  const playerPieces = {};
  for (let p = 1; p <= playerCount; p++) playerPieces[p] = 0;

  // Round-robin so each active player gets the same count even if board shrinks.
  let cursor = 0;
  for (let r = 0; r < initialPiecesPerPlayer; r++) {
    for (let p = 1; p <= playerCount; p++) {
      if (cursor >= indices.length) break;
      const idx = indices[cursor++];
      board[idx].occupied = p;
      playerPieces[p]++;
    }
  }

  return {
    config,
    playerCount,
    board,
    adjacencyList: buildAdjacencyList(gridSize),
    currentPlayer: 1,
    playerPieces,
    eliminated: {},
    eliminationOrder: [],
    selectedPieceIndex: null,
    isTracingPath: false,
    currentPathTrace: [],
    turnTimer: turnDurationSec,
    gameOver: false,
    finalRanking: null,
    moves: [],
  };
}

function activePlayerIds(state) {
  const ids = [];
  for (let p = 1; p <= state.playerCount; p++) {
    if (!state.eliminated[p]) ids.push(p);
  }
  return ids;
}

function nextPlayerAfter(state, fromPlayer) {
  const total = state.playerCount;
  for (let step = 1; step <= total; step++) {
    const candidate = ((fromPlayer - 1 + step) % total) + 1;
    if (!state.eliminated[candidate]) return candidate;
  }
  return null;
}

export function canPlayerMove(state, player) {
  const { board, adjacencyList } = state;

  for (let startIdx = 0; startIdx < board.length; startIdx++) {
    if (board[startIdx].occupied !== player) continue;
    const jumpValue = board[startIdx].jumpValue;
    let found = false;

    const dfs = (current, path) => {
      if (found) return;
      const len = path.length - 1;
      if (len === jumpValue) {
        if (board[current].occupied === null) found = true;
        return;
      }
      if (len > jumpValue) return;
      const neighbors = adjacencyList[current] || [];
      for (const n of neighbors) {
        if (path.includes(n)) continue;
        path.push(n);
        dfs(n, path);
        path.pop();
        if (found) return;
      }
    };

    dfs(startIdx, [startIdx]);
    if (found) return true;
  }
  return false;
}

export function isValidPath(state, path) {
  if (!Array.isArray(path) || path.length < 2) return false;
  const start = path[0];
  const end = path[path.length - 1];
  const startInfo = state.board[start];
  const endInfo = state.board[end];
  if (!startInfo || !endInfo) return false;
  if (startInfo.occupied !== state.currentPlayer) return false;
  if (endInfo.occupied !== null) return false;
  if (path.length - 1 !== startInfo.jumpValue) return false;

  const seen = new Set();
  for (let i = 0; i < path.length; i++) {
    const v = path[i];
    if (seen.has(v)) return false;
    seen.add(v);
    if (i > 0) {
      const prev = path[i - 1];
      const neighbors = state.adjacencyList[prev] || [];
      if (!neighbors.includes(v)) return false;
    }
  }
  return true;
}

function cloneState(state) {
  return {
    ...state,
    board: state.board.map((v) => ({ ...v })),
    playerPieces: { ...state.playerPieces },
    eliminated: { ...state.eliminated },
    eliminationOrder: state.eliminationOrder.slice(),
    currentPathTrace: state.currentPathTrace.slice(),
    moves: state.moves.slice(),
  };
}

/** Recount pieces from the board so playerPieces never drifts from truth. */
function syncPieceCountsFromBoard(state) {
  for (let p = 1; p <= state.playerCount; p++) {
    state.playerPieces[p] = state.board.filter((v) => v.occupied === p).length;
  }
}

function removePlayerPiecesFromBoard(state, playerId) {
  for (let i = 0; i < state.board.length; i++) {
    if (state.board[i].occupied === playerId) state.board[i].occupied = null;
  }
  state.playerPieces[playerId] = 0;
}

function checkAndApplyEliminations(state) {
  // Players with no pieces are eliminated immediately.
  for (let p = 1; p <= state.playerCount; p++) {
    if (state.eliminated[p]) continue;
    if ((state.playerPieces[p] || 0) <= 0) {
      state.eliminated[p] = true;
      state.eliminationOrder.push(p);
    }
  }
  return state;
}

function checkAndApplyEndOfGame(state) {
  const active = activePlayerIds(state);
  if (active.length <= 1) {
    state.gameOver = true;
    const winner = active[0] || null;
    const reverseElim = state.eliminationOrder.slice().reverse();
    state.finalRanking = winner ? [winner, ...reverseElim] : reverseElim;
  }
  return state;
}

export function executeMove(state, path) {
  if (state.gameOver) return { success: false, reason: 'GAME_OVER' };
  if (!isValidPath(state, path)) return { success: false, reason: 'INVALID' };

  const next = cloneState(state);
  const player = next.currentPlayer;
  const intermediate = path.slice(1, -1);
  let captured = 0;
  const capturesByPlayer = {};

  for (const idx of intermediate) {
    const occ = next.board[idx].occupied;
    if (occ !== null && occ !== player) {
      next.board[idx].occupied = null;
      next.playerPieces[occ] = Math.max(0, (next.playerPieces[occ] || 0) - 1);
      capturesByPlayer[occ] = (capturesByPlayer[occ] || 0) + 1;
      captured++;
    }
  }

  const start = path[0];
  const end = path[path.length - 1];
  next.board[end].occupied = player;
  next.board[start].occupied = null;

  next.selectedPieceIndex = null;
  next.isTracingPath = false;
  next.currentPathTrace = [];

  next.moves.push({
    player,
    from: start,
    to: end,
    path: path.slice(),
    captured,
    capturesByPlayer,
    timestamp: Date.now(),
  });

  syncPieceCountsFromBoard(next);
  checkAndApplyEliminations(next);
  checkAndApplyEndOfGame(next);

  if (!next.gameOver) {
    const upcoming = nextPlayerAfter(next, player);
    next.currentPlayer = upcoming || player;
    next.turnTimer = next.config.turnDurationSec;

    // If upcoming has pieces but no legal move, eliminate and recurse.
    let safety = state.playerCount + 1;
    while (
      !next.gameOver &&
      !next.eliminated[next.currentPlayer] &&
      !canPlayerMove(next, next.currentPlayer) &&
      safety-- > 0
    ) {
      const stuck = next.currentPlayer;
      next.eliminated[stuck] = true;
      next.eliminationOrder.push(stuck);
      removePlayerPiecesFromBoard(next, stuck);
      checkAndApplyEndOfGame(next);
      if (next.gameOver) break;
      next.currentPlayer = nextPlayerAfter(next, stuck) || stuck;
      next.turnTimer = next.config.turnDurationSec;
    }
  }

  return { success: true, state: next };
}

/**
 * skipTurn — called when the current player runs out of turn time.
 * The player is NOT eliminated for missing a turn; we simply move on to the
 * next active player and reset the per-turn clock. Elimination only occurs
 * when a player has 0 pieces or no legal move on their own turn.
 */
export function skipTurn(state) {
  if (state.gameOver) return state;
  const next = cloneState(state);
  const fromPlayer = next.currentPlayer;

  next.selectedPieceIndex = null;
  next.isTracingPath = false;
  next.currentPathTrace = [];
  next.moves.push({ player: fromPlayer, skipped: true, reason: 'TIMEOUT', timestamp: Date.now() });

  next.currentPlayer = nextPlayerAfter(next, fromPlayer) || fromPlayer;
  next.turnTimer = next.config.turnDurationSec;

  // If the upcoming active player has pieces but cannot legally move,
  // they ARE eliminated (per the rules: no legal moves => out).
  let safety = state.playerCount + 1;
  while (
    !next.gameOver &&
    !next.eliminated[next.currentPlayer] &&
    !canPlayerMove(next, next.currentPlayer) &&
    safety-- > 0
  ) {
    const stuck = next.currentPlayer;
    next.eliminated[stuck] = true;
    next.eliminationOrder.push(stuck);
    removePlayerPiecesFromBoard(next, stuck);
    checkAndApplyEndOfGame(next);
    if (next.gameOver) break;
    next.currentPlayer = nextPlayerAfter(next, stuck) || stuck;
    next.turnTimer = next.config.turnDurationSec;
  }
  return next;
}

export function eliminatePlayer(state, playerId, reason = 'TIMEOUT') {
  if (state.gameOver) return state;
  if (state.eliminated[playerId]) return state;

  const next = cloneState(state);
  next.eliminated[playerId] = true;
  next.eliminationOrder.push(playerId);

  // Remove their pieces from the board so the game can progress.
  for (let i = 0; i < next.board.length; i++) {
    if (next.board[i].occupied === playerId) {
      next.board[i].occupied = null;
    }
  }
  next.playerPieces[playerId] = 0;

  next.selectedPieceIndex = null;
  next.isTracingPath = false;
  next.currentPathTrace = [];
  next.moves.push({
    player: playerId,
    eliminated: true,
    reason,
    timestamp: Date.now(),
  });

  checkAndApplyEndOfGame(next);
  if (!next.gameOver) {
    next.currentPlayer = nextPlayerAfter(next, playerId) || playerId;
    next.turnTimer = next.config.turnDurationSec;

    let safety = state.playerCount + 1;
    while (
      !next.gameOver &&
      !next.eliminated[next.currentPlayer] &&
      !canPlayerMove(next, next.currentPlayer) &&
      safety-- > 0
    ) {
      const stuck = next.currentPlayer;
      next.eliminated[stuck] = true;
      next.eliminationOrder.push(stuck);
      removePlayerPiecesFromBoard(next, stuck);
      checkAndApplyEndOfGame(next);
      if (next.gameOver) break;
      next.currentPlayer = nextPlayerAfter(next, stuck) || stuck;
      next.turnTimer = next.config.turnDurationSec;
    }
  }
  return next;
}

export function startTrace(state, vertexIndex) {
  if (state.gameOver) return state;
  if (state.eliminated[state.currentPlayer]) return state;
  const v = state.board[vertexIndex];
  if (!v || v.occupied !== state.currentPlayer) return state;
  return {
    ...state,
    selectedPieceIndex: vertexIndex,
    isTracingPath: true,
    currentPathTrace: [vertexIndex],
  };
}

export function extendTrace(state, vertexIndex) {
  if (!state.isTracingPath) return state;
  const path = state.currentPathTrace;
  const last = path[path.length - 1];
  if (path.includes(vertexIndex)) return state;
  const neighbors = state.adjacencyList[last] || [];
  if (!neighbors.includes(vertexIndex)) return state;
  const startInfo = state.board[path[0]];
  if (path.length - 1 >= startInfo.jumpValue) return state;
  return { ...state, currentPathTrace: [...path, vertexIndex] };
}

export function clearTrace(state) {
  return {
    ...state,
    selectedPieceIndex: null,
    isTracingPath: false,
    currentPathTrace: [],
  };
}

export function getPotentialNextSteps(state) {
  if (!state.isTracingPath) return new Set();
  const path = state.currentPathTrace;
  const startInfo = state.board[path[0]];
  if (path.length - 1 >= startInfo.jumpValue) return new Set();
  const last = path[path.length - 1];
  const result = new Set();
  for (const n of state.adjacencyList[last] || []) {
    if (!path.includes(n)) result.add(n);
  }
  return result;
}

export function isTraceComplete(state) {
  if (!state.isTracingPath) return false;
  const path = state.currentPathTrace;
  const startInfo = state.board[path[0]];
  return path.length - 1 === startInfo.jumpValue;
}
