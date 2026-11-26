'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  GAME_STATES,
  DEFAULT_CONFIG,
  clampDeltaTime,
  clampPlayerPosition,
  checkAabbCollision,
  collectStarOnce,
  createInitialState,
  transitionState,
} = require('./logic.js');

test('clampDeltaTime caps spike and rejects negative/NaN values', () => {
  assert.equal(clampDeltaTime(-0.5), 0);
  assert.equal(clampDeltaTime(NaN), 0);
  assert.equal(clampDeltaTime(0.016), 0.016);
  assert.equal(clampDeltaTime(3.2), DEFAULT_CONFIG.maxDeltaSec);
});

test('clampPlayerPosition prevents player from escaping canvas bounds', () => {
  const topLeft = clampPlayerPosition(-40, -15, 38, 28, 640, 420);
  assert.deepEqual(topLeft, { x: 0, y: 0 });

  const bottomRight = clampPlayerPosition(700, 500, 38, 28, 640, 420);
  assert.deepEqual(bottomRight, { x: 602, y: 392 });
});

test('checkAabbCollision detects overlap accurately with padding', () => {
  const a = { x: 100, y: 100, width: 40, height: 40 };
  const bOverlap = { x: 130, y: 120, width: 30, height: 30 };
  const bGrazing = { x: 138, y: 100, width: 30, height: 30 };

  assert.equal(checkAabbCollision(a, bOverlap, 0), true);
  assert.equal(checkAabbCollision(a, bGrazing, 4), false);
});

test('collectStarOnce prevents double-scoring on the same star', () => {
  const star = { x: 10, y: 10, width: 20, height: 20, collected: false };
  const first = collectStarOnce(star, 0, 10);
  assert.deepEqual(first, { collectedNow: true, nextScore: 10 });

  const second = collectStarOnce(star, first.nextScore, 10);
  assert.deepEqual(second, { collectedNow: false, nextScore: 10 });
});

test('transitionState enforces valid state-machine transitions', () => {
  const init = createInitialState();
  assert.equal(init.mode, GAME_STATES.START);

  const playing = transitionState(init.mode, 'START');
  assert.equal(playing, GAME_STATES.PLAYING);

  const paused = transitionState(playing, 'TOGGLE_PAUSE');
  assert.equal(paused, GAME_STATES.PAUSED);

  const resumed = transitionState(paused, 'TOGGLE_PAUSE');
  assert.equal(resumed, GAME_STATES.PLAYING);

  const gameOver = transitionState(resumed, 'GAME_OVER');
  assert.equal(gameOver, GAME_STATES.GAME_OVER);

  // Cannot pause directly from GAME_OVER
  assert.equal(transitionState(gameOver, 'TOGGLE_PAUSE'), GAME_STATES.GAME_OVER);
});
