// game.js — rAF loop, SceneManager, input, scene logic

// ─── Canvas Setup ──────────────────────────────────────────────────────────

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.width  = 800;
canvas.height = 600;

// ─── Input ─────────────────────────────────────────────────────────────────

const keys  = {};
const mouse = { x: 400, y: 300, down: false, clicked: false };

window.addEventListener('keydown',  e => { keys[e.key] = true;  });
window.addEventListener('keyup',    e => { keys[e.key] = false; });

canvas.addEventListener('mousemove', e => {
  const r = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * (canvas.width  / r.width);
  mouse.y = (e.clientY - r.top)  * (canvas.height / r.height);
});

canvas.addEventListener('mousedown', () => { mouse.down = true; mouse.clicked = true; });
canvas.addEventListener('mouseup',   () => { mouse.down = false; });

// ─── Persistence ───────────────────────────────────────────────────────────

function getHighScore() { return parseInt(localStorage.getItem('voidAssaultHiScore') || '0'); }
function setHighScore(s) { localStorage.setItem('voidAssaultHiScore', String(s)); }
function getUnlockedLevels() { return parseInt(localStorage.getItem('voidAssaultUnlocked') || '1'); }
function setUnlockedLevels(n) { localStorage.setItem('voidAssaultUnlocked', String(n)); }

// ─── Scene Manager ─────────────────────────────────────────────────────────

const SceneManager = {
  currentScene: 'MENU',
  transition(name) { this.currentScene = name; },
};

// ─── Shared State ──────────────────────────────────────────────────────────

let starfield = new Starfield(canvas.width, canvas.height);

// ─── MENU Scene ────────────────────────────────────────────────────────────

let menuSelectedLevel = 0; // 0-indexed

const menuButtons = [];

function initMenu() {
  menuButtons.length = 0;
  menuSelectedLevel = 0;
}

function updateMenu(dt) {
  starfield.update(dt);

  if (mouse.clicked) {
    // Check level buttons
    for (const btn of menuButtons) {
      if (isInRect(mouse.x, mouse.y, btn.x, btn.y, btn.w, btn.h) && btn.unlocked) {
        menuSelectedLevel = btn.level;
        startGame(menuSelectedLevel);
        return;
      }
    }
  }

  if (keys['Enter'] || keys[' ']) {
    startGame(menuSelectedLevel);
  }
}

function drawMenu(dt) {
  // Background
  ctx.fillStyle = '#050510';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  starfield.draw(ctx);

  // Title
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px monospace';
  ctx.fillText('VOID ASSAULT', canvas.width / 2, 100);

  // Subtitle
  ctx.font = '18px monospace';
  ctx.fillStyle = '#6688aa';
  ctx.fillText('A TOP-DOWN SHOOTER', canvas.width / 2, 132);

  // Decorative line
  ctx.strokeStyle = '#334466';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(200, 150); ctx.lineTo(600, 150); ctx.stroke();

  // High score
  ctx.font = '16px monospace';
  ctx.fillStyle = '#ffdd00';
  ctx.fillText('HIGH SCORE: ' + getHighScore(), canvas.width / 2, 178);

  // Level select header
  ctx.fillStyle = '#aabbcc';
  ctx.font = '14px monospace';
  ctx.fillText('SELECT LEVEL', canvas.width / 2, 215);

  // Level buttons
  menuButtons.length = 0;
  const unlocked = getUnlockedLevels();
  const totalLevels = LEVEL_DEFINITIONS.length + 1; // +1 for endless
  const btnW = 110, btnH = 42, gap = 14;
  const totalW = totalLevels * btnW + (totalLevels - 1) * gap;
  const startX = (canvas.width - totalW) / 2;

  for (let i = 0; i < totalLevels; i++) {
    const bx = startX + i * (btnW + gap);
    const by = 232;
    const isUnlocked = (i + 1) <= unlocked;
    const isEndless = i >= LEVEL_DEFINITIONS.length;
    const label = isEndless ? 'ENDLESS' : `LEVEL ${i + 1}`;

    menuButtons.push({ x: bx, y: by, w: btnW, h: btnH, level: i, unlocked: isUnlocked });

    // Button bg
    ctx.fillStyle = isUnlocked ? (menuSelectedLevel === i ? '#224488' : '#112244') : '#111118';
    ctx.fillRect(bx, by, btnW, btnH);
    ctx.strokeStyle = isUnlocked ? '#3366aa' : '#333344';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, by, btnW, btnH);

    ctx.fillStyle = isUnlocked ? '#ffffff' : '#444455';
    ctx.font = '13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, bx + btnW / 2, by + 17);

    if (!isUnlocked) {
      ctx.fillStyle = '#555566';
      ctx.font = '11px monospace';
      ctx.fillText('LOCKED', bx + btnW / 2, by + 32);
    } else if (isEndless) {
      ctx.fillStyle = '#ff8800';
      ctx.font = '11px monospace';
      ctx.fillText('∞ WAVES', bx + btnW / 2, by + 32);
    } else {
      const waves = LEVEL_DEFINITIONS[i].waves.length;
      ctx.fillStyle = '#5588aa';
      ctx.font = '11px monospace';
      ctx.fillText(`${waves} WAVES`, bx + btnW / 2, by + 32);
    }
  }

  // Click to play prompt
  const pulse = 0.6 + 0.4 * Math.sin(Date.now() * 0.003);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#88aaff';
  ctx.font = '16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('CLICK A LEVEL  OR  PRESS ENTER', canvas.width / 2, 314);
  ctx.globalAlpha = 1;

  // Controls hint
  ctx.fillStyle = '#334455';
  ctx.font = '12px monospace';
  ctx.fillText('WASD / ARROWS to move   MOUSE to aim   CLICK to shoot', canvas.width / 2, 358);

  // Bottom scanlines
  drawScanlines(ctx, canvas.width, canvas.height);
}

// ─── GAME Scene ────────────────────────────────────────────────────────────

let player, bullets, enemies, particles, effects;
let score, waveManager, levelIndex;
let screenFlash = { alpha: 0, color: '#ff0000' };
let shakeTimer = 0, shakeMag = 0;
let pendingMuzzleParticles = [];
let upgradeCards = null; // { cards, chosen, timer }

function startGame(lvlIdx) {
  levelIndex = lvlIdx;
  player = new Player(canvas.width / 2, canvas.height / 2);
  bullets = [];
  enemies = [];
  particles = [];
  effects = [];
  score = 0;
  screenFlash = { alpha: 0, color: '#ff0000' };
  shakeTimer = 0;
  waveManager = new WaveManager(levelIndex, canvas.width, canvas.height);
  upgradeCards = null;
  SceneManager.transition('GAME');
}

function triggerShake(mag, dur) {
  shakeMag = Math.max(shakeMag, mag);
  shakeTimer = Math.max(shakeTimer, dur);
}

function updateGame(dt) {
  // Screen flash decay
  if (screenFlash.alpha > 0) screenFlash.alpha = Math.max(0, screenFlash.alpha - dt * 3);

  // Screen shake
  if (shakeTimer > 0) { shakeTimer -= dt; if (shakeTimer < 0) { shakeTimer = 0; shakeMag = 0; } }

  // Upgrade cards
  if (upgradeCards) {
    if (mouse.clicked) {
      for (const card of upgradeCards.cards) {
        if (isInRect(mouse.x, mouse.y, card.x, card.y, card.w, card.h)) {
          applyUpgrade(card.upgrade);
          upgradeCards = null;
          waveManager.betweenTimer = 0; // skip rest of between-wave pause
          break;
        }
      }
    }
    return; // pause game while cards shown
  }

  // Player update
  player.update(dt, keys, mouse, canvas.width, canvas.height);

  // Shooting
  if (mouse.down && !player.dead) {
    const mps = player.tryShoot(bullets);
    if (mps) pendingMuzzleParticles.push(...mps);
  }

  // Bullets
  for (const b of bullets) b.update(dt, canvas.width, canvas.height);

  // Enemies
  for (const e of enemies) e.update(dt, player, bullets);

  // Particles + effects
  for (const p of particles) p.update(dt);
  for (const e of effects) e.update(dt);

  // Cull dead
  cullDead(bullets);
  cullDead(particles);
  cullDead(effects);

  // Muzzle particles
  while (pendingMuzzleParticles.length) particles.push(pendingMuzzleParticles.pop());

  // ── Collision ──

  // Player bullets vs enemies
  for (const b of bullets) {
    if (b.dead || !b.fromPlayer) continue;
    for (const e of enemies) {
      if (e.dead) continue;
      if (circleCollides(b.x, b.y, b.radius, e.x, e.y, e.radius)) {
        b.dead = true;
        const killed = e.takeDamage(b.damage);
        // Impact particles
        spawnImpact(e.x, e.y, e.type);
        if (killed) {
          score += Math.round(e.scoreValue * waveManager.scoreMultiplier);
          e.spawnParticles(particles);
          effects.push(new DeathEffect(e.x, e.y, typeToRingColor(e.type)));
          triggerShake(3, 0.1);
        }
        break;
      }
    }
  }

  // Enemy bullets vs player
  if (!player.dead) {
    for (const b of bullets) {
      if (b.dead || b.fromPlayer) continue;
      if (circleCollides(b.x, b.y, b.radius, player.x, player.y, player.radius)) {
        b.dead = true;
        const hit = player.takeDamage(b.damage, 1.0);
        if (hit) {
          screenFlash = { alpha: 0.35, color: '#ff2200' };
          triggerShake(5, 0.2);
          spawnBloodParticles(player.x, player.y);
        }
      }
    }
  }

  // Enemy body vs player (contact damage)
  if (!player.dead) {
    for (const e of enemies) {
      if (e.dead) continue;
      if (circleCollides(e.x, e.y, e.radius, player.x, player.y, player.radius)) {
        const hit = player.takeDamage(18, 0.5);
        if (hit) {
          screenFlash = { alpha: 0.3, color: '#ff4400' };
          triggerShake(4, 0.15);
          spawnBloodParticles(player.x, player.y);
        }
      }
    }
  }

  // Cull dead enemies
  cullDead(enemies);

  // Player death
  if (player.dead) {
    saveGameOver(score, false);
    setTimeout(() => SceneManager.transition('GAMEOVER'), 900);
    player.dead = false; // prevent repeat
    spawnBloodParticles(player.x, player.y, 20);
    triggerShake(10, 0.5);
  }

  // Wave manager (skip if upgrade cards showing)
  waveManager.update(dt, enemies);

  // Between-wave upgrade offer (once per wave transition)
  if (waveManager.state === WM_STATE.BETWEEN_WAVES && !upgradeCards && !waveManager._upgradeOffered) {
    waveManager._upgradeOffered = true;
    upgradeCards = buildUpgradeCards();
  }
  // Reset flag when wave starts
  if (waveManager.state === WM_STATE.SPAWNING && waveManager._upgradeOffered) {
    waveManager._upgradeOffered = false;
  }

  // Level complete → unlock + go to game over with win flag
  if (waveManager.state === WM_STATE.LEVEL_COMPLETE) {
    waveManager.state = 'DONE';
    const nextUnlock = Math.min(levelIndex + 2, LEVEL_DEFINITIONS.length + 1);
    setUnlockedLevels(Math.max(getUnlockedLevels(), nextUnlock));
    saveGameOver(score, true);
    setTimeout(() => SceneManager.transition('GAMEOVER'), 2200);
  }
}

function typeToRingColor(type) {
  return { grunt: '#ff4444', tank: '#cc44ff', dasher: '#44ffee', shooter: '#ff8844' }[type] || '#ffffff';
}

function spawnImpact(x, y, type) {
  const colors = { grunt: '#ff6666', tank: '#dd88ff', dasher: '#88ffee', shooter: '#ffaa66' };
  const c = colors[type] || '#ffffff';
  for (let i = 0; i < 5; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = 40 + Math.random() * 100;
    particles.push(new Particle(x, y, Math.cos(a) * spd, Math.sin(a) * spd, c, 3, 0.2 + Math.random() * 0.2));
  }
}

function spawnBloodParticles(x, y, count = 8) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = 60 + Math.random() * 160;
    particles.push(new Particle(x, y, Math.cos(a) * spd, Math.sin(a) * spd, '#cc2222', 3 + Math.random() * 4, 0.25 + Math.random() * 0.35));
  }
}

function cullDead(arr) {
  for (let i = arr.length - 1; i >= 0; i--) {
    if (arr[i].dead) arr.splice(i, 1);
  }
}

function buildUpgradeCards() {
  const allUpgrades = [
    { id: 'speed',    label: 'SPEED UP',    desc: '+20% movement speed',   color: '#44aaff' },
    { id: 'rapid',    label: 'RAPID FIRE',  desc: '+30% fire rate',        color: '#ffaa00' },
    { id: 'tank',     label: 'TANK UP',     desc: '+30 max HP (+ restore)',color: '#44ff88' },
    { id: 'damage',   label: 'POWER SHOT',  desc: '+40% bullet damage',    color: '#ff4444' },
  ];

  // Pick 3 random
  const shuffled = [...allUpgrades].sort(() => Math.random() - 0.5);
  const chosen = shuffled.slice(0, 3);

  const cardW = 180, cardH = 110, gap = 20;
  const totalW = chosen.length * cardW + (chosen.length - 1) * gap;
  const startX = (canvas.width - totalW) / 2;
  const startY = canvas.height / 2 - cardH / 2;

  const cards = chosen.map((u, i) => ({
    upgrade: u.id,
    label: u.label,
    desc: u.desc,
    color: u.color,
    x: startX + i * (cardW + gap),
    y: startY,
    w: cardW,
    h: cardH,
  }));

  return { cards };
}

function applyUpgrade(id) {
  switch (id) {
    case 'speed':  player.speedMult   *= 1.2; break;
    case 'rapid':  player.fireRateMult *= 1.3; break;
    case 'tank':
      player.maxHp += 30;
      player.hp = Math.min(player.hp + 30, player.maxHp);
      break;
    case 'damage':
      // Retroactively increase damage on all future bullets by modifying a multiplier
      player._damageMult = (player._damageMult || 1) * 1.4;
      break;
  }
}

function drawGame(dt) {
  // Apply screen shake
  let sx = 0, sy = 0;
  if (shakeTimer > 0) {
    sx = (Math.random() - 0.5) * shakeMag * 2;
    sy = (Math.random() - 0.5) * shakeMag * 2;
  }

  ctx.save();
  ctx.translate(sx, sy);

  drawGameBackground(ctx, canvas.width, canvas.height);

  // Effects (death rings) below entities
  for (const e of effects) e.draw(ctx);

  // Particles
  for (const p of particles) p.draw(ctx);

  // Bullets
  for (const b of bullets) b.draw(ctx);

  // Enemies
  for (const e of enemies) {
    e.draw(ctx);
    drawEnemyHealthBar(ctx, e);
  }

  // Player
  player.draw(ctx);

  ctx.restore();

  // Screen flash (no shake offset)
  drawScreenFlash(ctx, screenFlash.alpha, screenFlash.color, canvas.width, canvas.height);

  // HUD
  const wNum = waveManager.waveNumber || 0;
  const wTotal = waveManager.totalWaves;
  drawHUD(ctx, score, player.hp, player.maxHp,
    waveManager.waveLabel, waveManager.waveAlpha,
    levelIndex + 1, wNum, wTotal,
    canvas.width, canvas.height);

  // Upgrade cards overlay
  if (upgradeCards) {
    drawUpgradeCards(upgradeCards.cards);
  }

  drawScanlines(ctx, canvas.width, canvas.height);
}

function drawEnemyHealthBar(ctx, e) {
  if (e.hp >= e.maxHp) return;
  const bw = e.radius * 2.5;
  const bh = 4;
  const bx = e.x - bw / 2;
  const by = e.y - e.radius - 8;
  const pct = e.hp / e.maxHp;
  ctx.fillStyle = '#222';
  ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = pct > 0.5 ? '#44cc44' : pct > 0.25 ? '#cccc00' : '#cc2222';
  ctx.fillRect(bx, by, bw * pct, bh);
}

function drawUpgradeCards(cards) {
  // Dim background
  ctx.save();
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('CHOOSE AN UPGRADE', canvas.width / 2, cards[0].y - 24);

  for (const card of cards) {
    // Check hover
    const hover = isInRect(mouse.x, mouse.y, card.x, card.y, card.w, card.h);
    ctx.fillStyle = hover ? '#1a2a4a' : '#111830';
    ctx.fillRect(card.x, card.y, card.w, card.h);
    ctx.strokeStyle = card.color;
    ctx.lineWidth = hover ? 2.5 : 1.5;
    ctx.strokeRect(card.x, card.y, card.w, card.h);

    ctx.fillStyle = card.color;
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(card.label, card.x + card.w / 2, card.y + 34);

    ctx.fillStyle = '#aabbcc';
    ctx.font = '12px monospace';
    // Word-wrap description
    ctx.fillText(card.desc, card.x + card.w / 2, card.y + 60);
  }
}

// ─── GAMEOVER Scene ────────────────────────────────────────────────────────

let goState = { score: 0, isWin: false };

function saveGameOver(s, win) {
  goState = { score: s, isWin: win };
  const hi = getHighScore();
  if (s > hi) setHighScore(s);
}

const goButtons = [];

function initGameOver() {
  goButtons.length = 0;
}

function updateGameOver(dt) {
  if (mouse.clicked) {
    for (const btn of goButtons) {
      if (isInRect(mouse.x, mouse.y, btn.x, btn.y, btn.w, btn.h)) {
        btn.action();
        return;
      }
    }
  }
}

function drawGameOver() {
  ctx.fillStyle = '#050510';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  starfield.draw(ctx);

  ctx.textAlign = 'center';

  // Title
  const title = goState.isWin ? 'LEVEL COMPLETE!' : 'GAME OVER';
  ctx.fillStyle = goState.isWin ? '#44ff88' : '#ff2222';
  ctx.font = 'bold 52px monospace';
  ctx.fillText(title, canvas.width / 2, 130);

  // Score
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px monospace';
  ctx.fillText('SCORE: ' + goState.score, canvas.width / 2, 196);

  // High score
  const hi = getHighScore();
  ctx.fillStyle = '#ffdd00';
  ctx.font = '18px monospace';
  if (goState.score >= hi) {
    ctx.fillText('NEW HIGH SCORE!', canvas.width / 2, 232);
  } else {
    ctx.fillText('HIGH SCORE: ' + hi, canvas.width / 2, 232);
  }

  // Buttons
  goButtons.length = 0;
  const btnW = 160, btnH = 46;
  const replayX = canvas.width / 2 - btnW - 20;
  const menuX   = canvas.width / 2 + 20;
  const btnY    = 290;

  const btns = [
    { label: 'PLAY AGAIN', x: replayX, y: btnY, w: btnW, h: btnH, action: () => startGame(levelIndex) },
    { label: 'MAIN MENU',  x: menuX,   y: btnY, w: btnW, h: btnH, action: () => { initMenu(); SceneManager.transition('MENU'); } },
  ];

  for (const btn of btns) {
    goButtons.push(btn);
    const hover = isInRect(mouse.x, mouse.y, btn.x, btn.y, btn.w, btn.h);
    ctx.fillStyle = hover ? '#223366' : '#111833';
    ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
    ctx.strokeStyle = '#3355aa';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(btn.x, btn.y, btn.w, btn.h);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + 28);
  }

  drawScanlines(ctx, canvas.width, canvas.height);
}

// ─── Utility ───────────────────────────────────────────────────────────────

function isInRect(px, py, rx, ry, rw, rh) {
  return px >= rx && px <= rx + rw && py >= ry && py <= ry + rh;
}

// ─── Main Loop ─────────────────────────────────────────────────────────────

let lastTime = 0;

function loop(timestamp) {
  const dt = Math.min((timestamp - lastTime) / 1000, 0.05); // cap at 50ms
  lastTime = timestamp;

  // Clear clicked each frame
  const wasClicked = mouse.clicked;
  mouse.clicked = false;

  switch (SceneManager.currentScene) {
    case 'MENU':
      mouse.clicked = wasClicked;
      updateMenu(dt);
      mouse.clicked = false;
      drawMenu(dt);
      break;

    case 'GAME':
      mouse.clicked = wasClicked;
      updateGame(dt);
      mouse.clicked = false;
      drawGame(dt);
      break;

    case 'GAMEOVER':
      mouse.clicked = wasClicked;
      updateGameOver(dt);
      mouse.clicked = false;
      drawGameOver();
      break;
  }

  requestAnimationFrame(loop);
}

// ─── Boot ──────────────────────────────────────────────────────────────────

initMenu();
requestAnimationFrame(loop);
