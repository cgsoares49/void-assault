// sprites.js — All procedural drawing functions

const PIXEL_SCALE = 2;

// ─── Utility ───────────────────────────────────────────────────────────────

function px(n) { return n * PIXEL_SCALE; }

// Draw a "pixel" at grid-relative position (offsets in logical pixels)
function dot(ctx, x, y, ox, oy, color, size = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(x + ox * PIXEL_SCALE, y + oy * PIXEL_SCALE, PIXEL_SCALE * size, PIXEL_SCALE * size);
}

// ─── Player ────────────────────────────────────────────────────────────────

/**
 * Draw player centered at (cx, cy), rotated to face angle.
 * frame = 0-3 walk cycle
 */
function drawPlayer(ctx, cx, cy, angle, frame, iframes) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  // Iframes flicker
  if (iframes > 0 && Math.floor(iframes * 8) % 2 === 0) {
    ctx.globalAlpha = 0.35;
  }

  const s = PIXEL_SCALE;

  // Legs (animate based on frame)
  const legOffsets = [
    [[-3, 6], [3, 4]],
    [[-3, 5], [3, 6]],
    [[-3, 4], [3, 6]],
    [[-3, 6], [3, 5]],
  ];
  const legs = legOffsets[frame % 4];
  ctx.fillStyle = '#334';
  ctx.fillRect(legs[0][0] * s, legs[0][1] * s, s * 3, s * 3);
  ctx.fillRect(legs[1][0] * s, legs[1][1] * s, s * 3, s * 3);

  // Body (torso) — blue
  ctx.fillStyle = '#2255bb';
  ctx.fillRect(-4 * s, -2 * s, 8 * s, 6 * s);

  // Chest highlight
  ctx.fillStyle = '#3377dd';
  ctx.fillRect(-2 * s, -1 * s, 4 * s, 2 * s);

  // Head — skin tone
  ctx.fillStyle = '#e8c090';
  ctx.fillRect(-3 * s, -7 * s, 6 * s, 6 * s);

  // Eyes
  ctx.fillStyle = '#111';
  ctx.fillRect(-2 * s, -6 * s, s, s);
  ctx.fillRect(1 * s, -6 * s, s, s);

  // Gun arm — extends to the right (forward direction is +x after rotation)
  ctx.fillStyle = '#888';
  ctx.fillRect(3 * s, -1 * s, 6 * s, 2 * s); // barrel
  ctx.fillStyle = '#555';
  ctx.fillRect(2 * s, -2 * s, 4 * s, 4 * s); // grip block

  ctx.globalAlpha = 1;
  ctx.restore();
}

// ─── Enemy: Grunt ──────────────────────────────────────────────────────────

function drawGrunt(ctx, cx, cy, angle) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  const s = PIXEL_SCALE;

  // Body — red cross shape
  ctx.fillStyle = '#cc2222';
  ctx.fillRect(-2 * s, -6 * s, 4 * s, 12 * s); // vertical
  ctx.fillRect(-6 * s, -2 * s, 12 * s, 4 * s); // horizontal

  // Dark center
  ctx.fillStyle = '#881111';
  ctx.fillRect(-2 * s, -2 * s, 4 * s, 4 * s);

  // Eyes
  ctx.fillStyle = '#ffff00';
  ctx.fillRect(-3 * s, -5 * s, s, s);
  ctx.fillRect(2 * s, -5 * s, s, s);

  ctx.restore();
}

// ─── Enemy: Tank ───────────────────────────────────────────────────────────

function drawTank(ctx, cx, cy, angle) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  const s = PIXEL_SCALE;

  // Hull — large purple block
  ctx.fillStyle = '#662299';
  ctx.fillRect(-9 * s, -9 * s, 18 * s, 18 * s);

  // Armor plates
  ctx.fillStyle = '#7733aa';
  ctx.fillRect(-7 * s, -7 * s, 6 * s, 6 * s);
  ctx.fillRect(1 * s, -7 * s, 6 * s, 6 * s);
  ctx.fillRect(-7 * s, 1 * s, 6 * s, 6 * s);
  ctx.fillRect(1 * s, 1 * s, 6 * s, 6 * s);

  // Barrel
  ctx.fillStyle = '#440077';
  ctx.fillRect(7 * s, -2 * s, 6 * s, 4 * s);

  // Eye slit
  ctx.fillStyle = '#ff00ff';
  ctx.fillRect(-4 * s, -3 * s, 8 * s, 2 * s);

  ctx.restore();
}

// ─── Enemy: Dasher ─────────────────────────────────────────────────────────

function drawDasher(ctx, cx, cy, angle) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  const s = PIXEL_SCALE;

  // Chevron / arrowhead shape — cyan
  ctx.fillStyle = '#00ddcc';
  // Main body
  ctx.fillRect(-3 * s, -5 * s, 6 * s, 8 * s);
  // Wings
  ctx.fillRect(-7 * s, -1 * s, 4 * s, 4 * s);
  ctx.fillRect(3 * s, -1 * s, 4 * s, 4 * s);
  // Nose
  ctx.fillStyle = '#00ffee';
  ctx.fillRect(-1 * s, -7 * s, 2 * s, 3 * s);

  // Trail lines
  ctx.fillStyle = '#009988';
  ctx.fillRect(-1 * s, 3 * s, s, 3 * s);
  ctx.fillRect(0, 3 * s, s, 2 * s);

  ctx.restore();
}

// ─── Enemy: Shooter ────────────────────────────────────────────────────────

function drawShooter(ctx, cx, cy, angle) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  const s = PIXEL_SCALE;

  // Body — orange
  ctx.fillStyle = '#dd6600';
  ctx.fillRect(-5 * s, -5 * s, 10 * s, 10 * s);

  // Shoulders
  ctx.fillStyle = '#aa4400';
  ctx.fillRect(-8 * s, -3 * s, 3 * s, 6 * s);
  ctx.fillRect(5 * s, -3 * s, 3 * s, 6 * s);

  // Barrel (forward = +x)
  ctx.fillStyle = '#553300';
  ctx.fillRect(5 * s, -s, 7 * s, 2 * s);

  // Eye (red)
  ctx.fillStyle = '#ff2200';
  ctx.fillRect(-s, -2 * s, 2 * s, 2 * s);

  ctx.restore();
}

// ─── Bullet ────────────────────────────────────────────────────────────────

function drawBullet(ctx, x, y, fromPlayer) {
  const s = PIXEL_SCALE;
  if (fromPlayer) {
    // Yellow with bright core
    ctx.fillStyle = '#ffee00';
    ctx.fillRect(x - s * 2, y - s, s * 4, s * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - s, y - s / 2, s * 2, s);
  } else {
    // Red/orange enemy bullet
    ctx.fillStyle = '#ff4400';
    ctx.fillRect(x - s * 2, y - s, s * 4, s * 2);
    ctx.fillStyle = '#ff8800';
    ctx.fillRect(x - s, y - s / 2, s * 2, s);
  }
}

// ─── Particles ─────────────────────────────────────────────────────────────

function drawParticle(ctx, p) {
  ctx.globalAlpha = p.life / p.maxLife;
  ctx.fillStyle = p.color;
  const size = p.size * (p.life / p.maxLife);
  ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
  ctx.globalAlpha = 1;
}

function drawDeathRing(ctx, x, y, radius, alpha, color) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = PIXEL_SCALE * 2;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// ─── HUD ───────────────────────────────────────────────────────────────────

function drawHUD(ctx, score, hp, maxHp, waveLabel, waveAlpha, level, waveNum, totalWaves, canvasW, canvasH) {
  const pad = 16;

  // Score — top left
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('SCORE: ' + score, pad, pad + 18);

  // Level / wave — top right
  ctx.textAlign = 'right';
  ctx.font = '16px monospace';
  ctx.fillStyle = '#aaaaaa';
  ctx.fillText(`LVL ${level}  WAVE ${waveNum}/${totalWaves === Infinity ? '∞' : totalWaves}`, canvasW - pad, pad + 16);

  // Health bar — bottom left
  const barW = 160, barH = 14;
  const bx = pad, by = canvasH - pad - barH;
  const hpPct = Math.max(0, hp / maxHp);
  const barColor = hpPct > 0.5 ? '#22cc44' : hpPct > 0.25 ? '#cccc00' : '#cc2222';

  ctx.fillStyle = '#333';
  ctx.fillRect(bx, by, barW, barH);
  ctx.fillStyle = barColor;
  ctx.fillRect(bx, by, Math.floor(barW * hpPct), barH);
  ctx.strokeStyle = '#666';
  ctx.lineWidth = 1;
  ctx.strokeRect(bx, by, barW, barH);

  ctx.fillStyle = '#fff';
  ctx.font = '11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`HP  ${Math.ceil(hp)} / ${maxHp}`, bx + 4, by + 11);

  // Wave announcement — center top
  if (waveAlpha > 0 && waveLabel) {
    ctx.save();
    ctx.globalAlpha = waveAlpha;
    ctx.textAlign = 'center';
    ctx.font = 'bold 28px monospace';
    ctx.fillStyle = '#ffdd00';
    ctx.fillText(waveLabel, canvasW / 2, 60);
    ctx.restore();
  }
}

// ─── Background ────────────────────────────────────────────────────────────

function drawGameBackground(ctx, canvasW, canvasH) {
  ctx.fillStyle = '#0a0a12';
  ctx.fillRect(0, 0, canvasW, canvasH);

  // Subtle grid
  ctx.strokeStyle = 'rgba(40,40,80,0.4)';
  ctx.lineWidth = 0.5;
  const gridSize = 48;
  for (let x = 0; x < canvasW; x += gridSize) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvasH); ctx.stroke();
  }
  for (let y = 0; y < canvasH; y += gridSize) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvasW, y); ctx.stroke();
  }
}

// ─── Scanlines ─────────────────────────────────────────────────────────────

function drawScanlines(ctx, canvasW, canvasH) {
  ctx.save();
  ctx.globalAlpha = 0.06;
  ctx.fillStyle = '#000';
  for (let y = 0; y < canvasH; y += 4) {
    ctx.fillRect(0, y, canvasW, 2);
  }
  ctx.restore();
}

// ─── Screen Flash ──────────────────────────────────────────────────────────

function drawScreenFlash(ctx, alpha, color, canvasW, canvasH) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvasW, canvasH);
  ctx.restore();
}

// ─── Starfield (Menu) ──────────────────────────────────────────────────────

class Starfield {
  constructor(w, h, count = 120) {
    this.stars = [];
    for (let i = 0; i < count; i++) {
      this.stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        speed: 0.2 + Math.random() * 1.2,
        size: Math.random() < 0.15 ? 2 : 1,
        bright: Math.random()
      });
    }
    this.w = w;
    this.h = h;
  }

  update(dt) {
    for (const s of this.stars) {
      s.y += s.speed * dt * 60;
      if (s.y > this.h) { s.y = 0; s.x = Math.random() * this.w; }
    }
  }

  draw(ctx) {
    for (const s of this.stars) {
      const alpha = 0.4 + s.bright * 0.6;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#fff';
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }
    ctx.globalAlpha = 1;
  }
}
