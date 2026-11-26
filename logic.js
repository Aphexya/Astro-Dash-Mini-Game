(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.AstroLogic = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const GAME_STATES = Object.freeze({
    START: 'START',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    GAME_OVER: 'GAME_OVER',
  });

  const DEFAULT_CONFIG = Object.freeze({
    width: 640,
    height: 420,
    playerWidth: 38,
    playerHeight: 28,
    playerSpeed: 320,
    maxDeltaSec: 0.05,
    initialLives: 3,
    invulnDurationSec: 1.2,
  });

  /**
   * Clamp frame delta time so tab switching or frame spikes never teleport objects.
   */
  function clampDeltaTime(rawDeltaSec, maxDeltaSec = DEFAULT_CONFIG.maxDeltaSec) {
    if (!Number.isFinite(rawDeltaSec) || rawDeltaSec <= 0) {
      return 0;
    }
    return Math.min(rawDeltaSec, maxDeltaSec);
  }

  /**
   * Keep player coordinates strictly inside canvas bounds.
   */
  function clampPlayerPosition(x, y, playerW, playerH, canvasW, canvasH) {
    const clampedX = Math.max(0, Math.min(x, canvasW - playerW));
    const clampedY = Math.max(0, Math.min(y, canvasH - playerH));
    return { x: clampedX, y: clampedY };
  }

  /**
   * Axis-Aligned Bounding Box (AABB) collision check with optional inset hitbox padding.
   */
  function checkAabbCollision(a, b, padding = 0) {
    return (
      a.x + padding < b.x + b.width - padding &&
      a.x + a.width - padding > b.x + padding &&
      a.y + padding < b.y + b.height - padding &&
      a.y + a.height - padding > b.y + padding
    );
  }

  /**
   * Prevent double-scoring on the same star across overlapping frames.
   */
  function collectStarOnce(star, currentScore, points = 10) {
    if (!star || star.collected) {
      return { collectedNow: false, nextScore: currentScore };
    }
    star.collected = true;
    return { collectedNow: true, nextScore: currentScore + points };
  }

  /**
   * Create a fresh initial game state.
   */
  function createInitialState(config = DEFAULT_CONFIG, highScore = 0) {
    return {
      mode: GAME_STATES.START,
      score: 0,
      highScore: highScore,
      lives: config.initialLives,
      level: 1,
      invulnTimer: 0,
      spawnStarTimer: 0,
      spawnHazardTimer: 0,
      player: {
        x: Math.round((config.width - config.playerWidth) / 2),
        y: config.height - config.playerHeight - 24,
        width: config.playerWidth,
        height: config.playerHeight,
      },
      stars: [],
      hazards: [],
    };
  }

  /**
   * Validate and perform explicit state transitions.
   */
  function transitionState(currentMode, action) {
    switch (action) {
      case 'START':
        if (currentMode === GAME_STATES.START || currentMode === GAME_STATES.GAME_OVER) {
          return GAME_STATES.PLAYING;
        }
        return currentMode;
      case 'TOGGLE_PAUSE':
        if (currentMode === GAME_STATES.PLAYING) return GAME_STATES.PAUSED;
        if (currentMode === GAME_STATES.PAUSED) return GAME_STATES.PLAYING;
        return currentMode;
      case 'GAME_OVER':
        if (currentMode === GAME_STATES.PLAYING) return GAME_STATES.GAME_OVER;
        return currentMode;
      case 'RESET':
        return GAME_STATES.START;
      default:
        return currentMode;
    }
  }

  return {
    GAME_STATES,
    DEFAULT_CONFIG,
    clampDeltaTime,
    clampPlayerPosition,
    checkAabbCollision,
    collectStarOnce,
    createInitialState,
    transitionState,
  };
}));
