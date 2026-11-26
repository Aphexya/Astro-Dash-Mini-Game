(function () {
  'use strict';

  const {
    GAME_STATES,
    DEFAULT_CONFIG,
    clampDeltaTime,
    clampPlayerPosition,
    checkAabbCollision,
    collectStarOnce,
    createInitialState,
    transitionState,
  } = window.AstroLogic;

  const STORAGE_KEY = 'astro_dash_high_score_v1';
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  const ui = {
    badge: document.getElementById('stateBadge'),
    score: document.getElementById('scoreVal'),
    highScore: document.getElementById('highScoreVal'),
    lives: document.getElementById('livesVal'),
    level: document.getElementById('levelVal'),
    btnStart: document.getElementById('btnStart'),
    btnPause: document.getElementById('btnPause'),
  };

  function loadHighScore() {
    try {
      const saved = Number(localStorage.getItem(STORAGE_KEY));
      return Number.isFinite(saved) && saved > 0 ? saved : 0;
    } catch (_) {
      return 0;
    }
  }

  function saveHighScore(score) {
    try {
      localStorage.setItem(STORAGE_KEY, String(score));
    } catch (_) {
      // Ignore storage quota or private-mode restriction
    }
  }

  let state = createInitialState(DEFAULT_CONFIG, loadHighScore());
  let lastTimestamp = null;
  let pointerTarget = null;
  const pressedKeys = new Set();

  // Background decorative stars
  const backdropStars = Array.from({ length: 42 }, (_, i) => ({
    x: (i * 97) % DEFAULT_CONFIG.width,
    y: (i * 53) % DEFAULT_CONFIG.height,
    r: (i % 3) + 0.8,
    speed: 18 + (i % 4) * 10,
  }));

  function syncHud() {
    ui.badge.textContent = state.mode;
    ui.score.textContent = String(state.score);
    ui.highScore.textContent = String(state.highScore);
    ui.lives.textContent = String(state.lives);
    ui.level.textContent = String(state.level);
    ui.btnPause.textContent = state.mode === GAME_STATES.PAUSED ? 'Lanjut' : 'Jeda';
  }

  function startNewGame() {
    state = createInitialState(DEFAULT_CONFIG, loadHighScore());
    state.mode = transitionState(state.mode, 'START');
    lastTimestamp = null;
    syncHud();
  }

  function togglePause() {
    const next = transitionState(state.mode, 'TOGGLE_PAUSE');
    if (next !== state.mode) {
      state.mode = next;
      lastTimestamp = null;
      syncHud();
    }
  }

  function spawnEntities(dt) {
    state.spawnStarTimer -= dt;
    state.spawnHazardTimer -= dt;

    if (state.spawnStarTimer <= 0) {
      const size = 20;
      state.stars.push({
        x: Math.random() * (DEFAULT_CONFIG.width - size),
        y: -size,
        width: size,
        height: size,
        speed: 115 + state.level * 16 + Math.random() * 45,
        collected: false,
      });
      state.spawnStarTimer = Math.max(0.45, 1.05 - state.level * 0.06);
    }

    if (state.spawnHazardTimer <= 0) {
      const size = 26 + Math.random() * 10;
      state.hazards.push({
        x: Math.random() * (DEFAULT_CONFIG.width - size),
        y: -size,
        width: size,
        height: size,
        speed: 140 + state.level * 24 + Math.random() * 60,
      });
      state.spawnHazardTimer = Math.max(0.32, 0.9 - state.level * 0.07);
    }
  }

  function updatePlayer(dt) {
    let dx = 0;
    let dy = 0;
    if (pressedKeys.has('ArrowLeft') || pressedKeys.has('KeyA')) dx -= 1;
    if (pressedKeys.has('ArrowRight') || pressedKeys.has('KeyD')) dx += 1;
    if (pressedKeys.has('ArrowUp') || pressedKeys.has('KeyW')) dy -= 1;
    if (pressedKeys.has('ArrowDown') || pressedKeys.has('KeyS')) dy += 1;

    let nextX = state.player.x;
    let nextY = state.player.y;

    if (dx !== 0 || dy !== 0) {
      // Normalize diagonal movement so diagonal speed matches axis speed
      const mag = Math.hypot(dx, dy);
      nextX += (dx / mag) * DEFAULT_CONFIG.playerSpeed * dt;
      nextY += (dy / mag) * DEFAULT_CONFIG.playerSpeed * dt;
      pointerTarget = null;
    } else if (pointerTarget) {
      nextX = pointerTarget.x - state.player.width / 2;
      nextY = pointerTarget.y - state.player.height / 2;
    }

    const clamped = clampPlayerPosition(
      nextX,
      nextY,
      state.player.width,
      state.player.height,
      DEFAULT_CONFIG.width,
      DEFAULT_CONFIG.height
    );
    state.player.x = clamped.x;
    state.player.y = clamped.y;
  }

  function update(dt) {
    for (const bg of backdropStars) {
      bg.y += bg.speed * dt;
      if (bg.y > DEFAULT_CONFIG.height) {
        bg.y = 0;
      }
    }

    if (state.mode !== GAME_STATES.PLAYING) {
      return;
    }

    if (state.invulnTimer > 0) {
      state.invulnTimer = Math.max(0, state.invulnTimer - dt);
    }

    updatePlayer(dt);
    spawnEntities(dt);

    // Update stars and score
    for (const star of state.stars) {
      star.y += star.speed * dt;
      if (checkAabbCollision(state.player, star, 2)) {
        const res = collectStarOnce(star, state.score, 10);
        if (res.collectedNow) {
          state.score = res.nextScore;
          state.level = Math.floor(state.score / 80) + 1;
          if (state.score > state.highScore) {
            state.highScore = state.score;
            saveHighScore(state.highScore);
          }
          syncHud();
        }
      }
    }
    state.stars = state.stars.filter(
      (s) => !s.collected && s.y < DEFAULT_CONFIG.height + 30
    );

    // Update hazards and collision with invulnerability window
    for (let i = state.hazards.length - 1; i >= 0; i--) {
      const hz = state.hazards[i];
      hz.y += hz.speed * dt;
      if (state.invulnTimer <= 0 && checkAabbCollision(state.player, hz, 4)) {
        state.hazards.splice(i, 1);
        state.lives -= 1;
        state.invulnTimer = DEFAULT_CONFIG.invulnDurationSec;
        if (state.lives <= 0) {
          state.lives = 0;
          state.mode = transitionState(state.mode, 'GAME_OVER');
        }
        syncHud();
      } else if (hz.y > DEFAULT_CONFIG.height + 40) {
        state.hazards.splice(i, 1);
      }
    }
  }

  function drawOverlay(title, subtitle) {
    ctx.fillStyle = 'rgba(6, 9, 19, 0.72)';
    ctx.fillRect(0, 0, DEFAULT_CONFIG.width, DEFAULT_CONFIG.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e6ecff';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText(title, DEFAULT_CONFIG.width / 2, DEFAULT_CONFIG.height / 2 - 14);
    ctx.fillStyle = '#93a3c8';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(subtitle, DEFAULT_CONFIG.width / 2, DEFAULT_CONFIG.height / 2 + 18);
  }

  function render() {
    ctx.fillStyle = '#060913';
    ctx.fillRect(0, 0, DEFAULT_CONFIG.width, DEFAULT_CONFIG.height);

    // Backdrop stars
    ctx.fillStyle = 'rgba(230, 236, 255, 0.35)';
    for (const bg of backdropStars) {
      ctx.beginPath();
      ctx.arc(bg.x, bg.y, bg.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Collectible stars
    for (const star of state.stars) {
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(
        star.x + star.width / 2,
        star.y + star.height / 2,
        star.width / 2,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    // Hazards (asteroids)
    for (const hz of state.hazards) {
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(hz.x, hz.y, hz.width, hz.height);
      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 2;
      ctx.strokeRect(hz.x + 2, hz.y + 2, hz.width - 4, hz.height - 4);
    }

    // Player spaceship (blinks during invulnerability window)
    const visible = state.invulnTimer <= 0 || Math.floor(state.invulnTimer * 12) % 2 === 0;
    if (visible) {
      const p = state.player;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(p.x + p.width / 2, p.y);
      ctx.lineTo(p.x + p.width, p.y + p.height);
      ctx.lineTo(p.x, p.y + p.height);
      ctx.closePath();
      ctx.fill();
    }

    if (state.mode === GAME_STATES.START) {
      drawOverlay('ASTRO DASH', 'Kumpulkan bintang emas & hindari asteroid merah. Tekan Mulai!');
    } else if (state.mode === GAME_STATES.PAUSED) {
      drawOverlay('JEDA', 'Tekan Space / P atau tombol Lanjut untuk meneruskan');
    } else if (state.mode === GAME_STATES.GAME_OVER) {
      drawOverlay('GAME OVER', `Skor Akhir: ${state.score} — Tekan Mulai / Ulang untuk main lagi`);
    }
  }

  function loop(timestamp) {
    if (lastTimestamp === null) {
      lastTimestamp = timestamp;
    }
    const rawDeltaSec = (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;
    const dt = clampDeltaTime(rawDeltaSec);

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.code === 'Space' || e.code === 'KeyP') {
      if (state.mode === GAME_STATES.START || state.mode === GAME_STATES.GAME_OVER) {
        startNewGame();
      } else {
        togglePause();
      }
      return;
    }
    pressedKeys.add(e.code);
  });

  window.addEventListener('keyup', (e) => {
    pressedKeys.delete(e.code);
  });

  function updatePointer(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = DEFAULT_CONFIG.width / rect.width;
    const scaleY = DEFAULT_CONFIG.height / rect.height;
    pointerTarget = {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (state.mode === GAME_STATES.PLAYING) {
      updatePointer(e.clientX, e.clientY);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (e.buttons > 0 && state.mode === GAME_STATES.PLAYING) {
      updatePointer(e.clientX, e.clientY);
    }
  });

  ui.btnStart.addEventListener('click', startNewGame);
  ui.btnPause.addEventListener('click', togglePause);

  syncHud();
  requestAnimationFrame(loop);
})();
