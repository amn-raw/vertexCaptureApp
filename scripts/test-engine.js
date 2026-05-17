/* eslint-disable */
// Smoke test for the engine. Run: node scripts/test-engine.js
const path = require('path');

// Tiny require shim: read the ES module via babel? Simpler: require source after stripping import/export.
// The engine uses only named exports; we'll evaluate it in a sandbox with a fake `exports`.
const fs = require('fs');

const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'game', 'engine.js'), 'utf8');
const transformed = src
  .replace(/export\s+const\s+/g, 'const ')
  .replace(/export\s+function\s+/g, 'function ')
  .replace(/export\s+\{[^}]+\};?/g, '');

const exportNames = [
  'DEFAULT_CONFIG',
  'buildAdjacencyList',
  'createGameState',
  'canPlayerMove',
  'isValidPath',
  'executeMove',
  'eliminatePlayer',
  'skipTurn',
  'startTrace',
  'extendTrace',
  'clearTrace',
  'getPotentialNextSteps',
  'isTraceComplete',
];
const wrap = `${transformed}\nreturn { ${exportNames.join(', ')} };`;
const engine = new Function(wrap)();

let pass = 0;
let fail = 0;
function assert(cond, msg) {
  if (cond) {
    pass++;
    console.log('  ok ', msg);
  } else {
    fail++;
    console.log('  FAIL', msg);
  }
}

console.log('— 2 player init —');
let s = engine.createGameState(2, { gridSize: 6, initialPiecesPerPlayer: 8, turnDurationSec: 60, maxJumpValue: 4 });
assert(s.playerCount === 2, 'playerCount === 2');
assert(s.playerPieces[1] === 8 && s.playerPieces[2] === 8, 'each player gets 8 pieces');
assert(Object.keys(s.adjacencyList).length === 36, 'adjacency list has 36 vertices');

console.log('— 4 player init —');
s = engine.createGameState(4, { gridSize: 6, initialPiecesPerPlayer: 5, turnDurationSec: 60, maxJumpValue: 4 });
assert(s.playerPieces[1] === 5 && s.playerPieces[4] === 5, 'all four players have 5 pieces');

console.log('— elimination by timeout —');
s = engine.createGameState(3, { gridSize: 6, initialPiecesPerPlayer: 4, turnDurationSec: 60, maxJumpValue: 3 });
const elim1 = engine.eliminatePlayer(s, 1, 'TIMEOUT');
assert(elim1.eliminated[1] === true, 'player 1 eliminated');
assert(elim1.eliminationOrder[0] === 1, 'eliminationOrder appended');
assert(elim1.currentPlayer !== 1, 'turn moved past eliminated player');
assert(elim1.playerPieces[1] === 0, 'pieces zeroed for eliminated player');
const elim2 = engine.eliminatePlayer(elim1, 2, 'TIMEOUT');
assert(elim2.gameOver === true, 'game ends with one player remaining');
assert(elim2.finalRanking[0] === 3, 'last standing ranks first');
assert(elim2.finalRanking[1] === 2, 'last eliminated is runner-up');
assert(elim2.finalRanking[2] === 1, 'first eliminated is last');

console.log('— move on hand-crafted board —');
const cfg = { gridSize: 4, initialPiecesPerPlayer: 0, turnDurationSec: 60, maxJumpValue: 1 };
s = engine.createGameState(2, cfg);
// Reset board: all empty, jumpValue = 2 for vertex 0
s.board.forEach((v) => { v.occupied = null; });
s.playerPieces[1] = 0; s.playerPieces[2] = 0;
s.board[0].jumpValue = 2;
s.board[0].occupied = 1; s.playerPieces[1] = 1;
s.board[1].occupied = 2; s.playerPieces[2] = 1;
// 0 -> 1 -> 2 path. capture at 1, land at 2 (empty).
const res = engine.executeMove(s, [0, 1, 2]);
assert(res.success === true, 'move succeeds');
assert(res.state.board[0].occupied === null, 'origin is empty');
assert(res.state.board[2].occupied === 1, 'destination has player 1');
assert(res.state.playerPieces[2] === 0, 'player 2 lost their piece');
assert(res.state.eliminated[2] === true, 'player 2 eliminated immediately');
assert(res.state.gameOver === true, 'game ended');
assert(res.state.finalRanking[0] === 1, 'player 1 wins');

console.log('— skipTurn does not eliminate —');
s = engine.createGameState(3, { gridSize: 6, initialPiecesPerPlayer: 4, turnDurationSec: 60, maxJumpValue: 3 });
const beforeOrder = s.eliminationOrder.slice();
const afterSkip = engine.skipTurn(s);
assert(afterSkip.currentPlayer !== 1, 'turn moved away from player 1');
assert(afterSkip.eliminated[1] !== true, 'player 1 NOT eliminated by skip');
assert(afterSkip.turnTimer === 60, 'next player gets a fresh 60s clock');
assert(afterSkip.eliminationOrder.length === beforeOrder.length, 'no new eliminations');

console.log('\nResult:', pass, 'passed,', fail, 'failed');
process.exit(fail === 0 ? 0 : 1);
