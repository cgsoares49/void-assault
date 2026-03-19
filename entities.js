// entities.js — Player, Bullet, Enemy classes + collision

// ─── Collision ─────────────────────────────────────────────────────────────

function circleCollides(ax, ay, ar, bx, by, br) {
  const dx = ax - bx, dy = ay - by;
  return dx * dx + dy * dy <= (ar + br) * (ar + br);
}

// ─── Particle ──────────────────────────────────────────────────────────────

class Particle {
  constructor(x, y, vx, vy, color, size, life) {
    this.x = x; this.y = y;
    this.vx = vx; this.vy = vy;
    this.color = color;
    this.size = size;
    this.life = life;
    this.maxLife = life;
    this.dead = false;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= 0.92;
    this.vy *= 0.92;
    this.life -= dt;
    if (this.life <= 0) this.dead = true;
  }

  draw(ctx) {
    drawParticle(ctx, this);
  }
}

// ─── Death Effect ──────────────────────────────────────────────────────────

class DeathEffect {
  constructor(x, y, color) {
    this.x = x; this.y = y;
    this.color = color;
    this.radius = 4;
    this.maxRadius = 36;
    this.life = 0.4;
    this.maxLife = 0.4;
    this.dead = false;
  }

  update(dt) {
    this.life -= dt;
    const t = 1 - this.life / this.maxLife;
    this.radius = 4 + t * this.maxRadius;
    if (this.life <= 0) this.dead = true;
  }

  draw(ctx) {
    const alpha = this.life / this.maxLife;
    drawDeathRing(ctx, this.x, this.y, this.radius, alpha, this.color);
  }
}

// ─── Player ────────────────────────────────────────────────────────────────

const PLAYER_SPEED = 220;
const PLAYER_MAX_HP = 100;
const PLAYER_RADIUS = 10;
const FIRE_RATE = 8; // bullets/sec
const BULLET_SPEED = 520;

class Player {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.angle = 0;
    this.hp = PLAYER_MAX_HP;
    this.maxHp = PLAYER_MAX_HP;
    this.radius = PLAYER_RADIUS;
    this.dead = false;

    // Movement
    this.vx = 0; this.vy = 0;

    // Shooting
    this.fireTimer = 0;
    this.fireRate = FIRE_RATE;

    // Walk animation
    this.walkTimer = 0;
    this.walkFrame = 0;

    // Iframes (invincibility after hit)
    this.iframes = 0;

    // Upgrades
    this.speedMult = 1;
    this.fireRateMult = 1;
  }

  get effectiveFireRate() { return this.fireRate * this.fireRateMult; }

  takeDamage(amount, iframeDuration) {
    if (this.iframes > 0) return false;
    this.hp -= amount;
    this.iframes = iframeDuration;
    if (this.hp <= 0) { this.hp = 0; this.dead = true; }
    return true;
  }

  update(dt, keys, mouse, canvasW, canvasH) {
    // Aim
    this.angle = Math.atan2(mouse.y - this.y, mouse.x - this.x);

    // Movement
    let dx = 0, dy = 0;
    if (keys['ArrowLeft']  || keys['a']) dx -= 1;
    if (keys['ArrowRight'] || keys['d']) dx += 1;
    if (keys['ArrowUp']    || keys['w']) dy -= 1;
    if (keys['ArrowDown']  || keys['s']) dy += 1;

    if (dx !== 0 && dy !== 0) { dx *= 0.707; dy *= 0.707; }

    const spd = PLAYER_SPEED * this.speedMult;
    this.x = Math.max(this.radius, Math.min(canvasW - this.radius, this.x + dx * spd * dt));
    this.y = Math.max(this.radius, Math.min(canvasH - this.radius, this.y + dy * spd * dt));

    // Walk animation
    if (dx !== 0 || dy !== 0) {
      this.walkTimer += dt * 8;
      this.walkFrame = Math.floor(this.walkTimer) % 4;
    }

    // Fire timer
    if (this.fireTimer > 0) this.fireTimer -= dt;

    // Iframes countdown
    if (this.iframes > 0) this.iframes -= dt;
  }

  tryShoot(bullets) {
    if (this.fireTimer > 0) return null;
    this.fireTimer = 1 / this.effectiveFireRate;

    const bx = this.x + Math.cos(this.angle) * (this.radius + 6);
    const by = this.y + Math.sin(this.angle) * (this.radius + 6);
    const damage = Math.round(25 * (this._damageMult || 1));
    bullets.push(new Bullet(bx, by, this.angle, BULLET_SPEED, true, damage));

    // Muzzle flash particles
    const muzzleParticles = [];
    for (let i = 0; i < 4; i++) {
      const a = this.angle + (Math.random() - 0.5) * 0.6;
      const spd = 80 + Math.random() * 160;
      muzzleParticles.push(new Particle(bx, by, Math.cos(a) * spd, Math.sin(a) * spd, '#ffee88', 3 + Math.random() * 3, 0.12 + Math.random() * 0.1));
    }
    return muzzleParticles;
  }

  draw(ctx) {
    drawPlayer(ctx, this.x, this.y, this.angle, this.walkFrame, this.iframes);
  }
}

// ─── Bullet ────────────────────────────────────────────────────────────────

class Bullet {
  constructor(x, y, angle, speed, fromPlayer, damage) {
    this.x = x; this.y = y;
    this.angle = angle;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.fromPlayer = fromPlayer;
    this.damage = damage;
    this.radius = fromPlayer ? 5 : 4;
    this.life = 2;
    this.dead = false;
  }

  update(dt, canvasW, canvasH) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
    if (this.life <= 0 || this.x < -20 || this.x > canvasW + 20 || this.y < -20 || this.y > canvasH + 20) {
      this.dead = true;
    }
  }

  draw(ctx) {
    drawBullet(ctx, this.x, this.y, this.fromPlayer);
  }
}

// ─── Enemy Base ────────────────────────────────────────────────────────────

class Enemy {
  constructor(x, y, type, speed, hp, scoreValue, radius) {
    this.x = x; this.y = y;
    this.type = type;
    this.speed = speed;
    this.hp = hp;
    this.maxHp = hp;
    this.scoreValue = scoreValue;
    this.radius = radius;
    this.angle = 0;
    this.dead = false;
  }

  takeDamage(amount) {
    this.hp -= amount;
    if (this.hp <= 0) { this.hp = 0; this.dead = true; return true; }
    return false;
  }

  // Base: direct pursuit
  update(dt, player, bullets) {
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > 0) {
      this.angle = Math.atan2(dy, dx);
      this.x += (dx / dist) * this.speed * dt;
      this.y += (dy / dist) * this.speed * dt;
    }
  }

  draw(ctx) {
    // overridden per type
  }

  spawnParticles(particles) {
    const colors = { grunt: '#cc2222', tank: '#662299', dasher: '#00ddcc', shooter: '#dd6600' };
    const c = colors[this.type] || '#ff4400';
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 180;
      particles.push(new Particle(this.x, this.y, Math.cos(a) * spd, Math.sin(a) * spd, c, 4 + Math.random() * 4, 0.3 + Math.random() * 0.4));
    }
  }
}

// ─── Grunt ─────────────────────────────────────────────────────────────────

class Grunt extends Enemy {
  constructor(x, y, speedMult = 1, hpMult = 1) {
    super(x, y, 'grunt', 90 * speedMult, Math.round(30 * hpMult), 10, 12);
  }

  draw(ctx) { drawGrunt(ctx, this.x, this.y, this.angle); }
}

// ─── Tank ──────────────────────────────────────────────────────────────────

class Tank extends Enemy {
  constructor(x, y, speedMult = 1, hpMult = 1) {
    super(x, y, 'tank', 50 * speedMult, Math.round(150 * hpMult), 50, 20);
  }

  draw(ctx) { drawTank(ctx, this.x, this.y, this.angle); }
}

// ─── Dasher ────────────────────────────────────────────────────────────────

class Dasher extends Enemy {
  constructor(x, y, speedMult = 1, hpMult = 1) {
    super(x, y, 'dasher', 200 * speedMult, Math.round(15 * hpMult), 25, 9);
    this.jitterTimer = 0;
    this.jitterAngle = 0;
  }

  update(dt, player, bullets) {
    this.jitterTimer -= dt;
    if (this.jitterTimer <= 0) {
      this.jitterTimer = 0.5;
      this.jitterAngle = (Math.random() - 0.5) * (Math.PI / 3); // ±30°
    }

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const baseAngle = Math.atan2(dy, dx);
    this.angle = baseAngle + this.jitterAngle;

    this.x += Math.cos(this.angle) * this.speed * dt;
    this.y += Math.sin(this.angle) * this.speed * dt;
  }

  draw(ctx) { drawDasher(ctx, this.x, this.y, this.angle); }
}

// ─── Shooter ───────────────────────────────────────────────────────────────

const SHOOTER_RANGE = 200;
const SHOOTER_FIRE_RATE = 0.5; // shots/sec (every 2s)
const ENEMY_BULLET_SPEED = 260;

class Shooter extends Enemy {
  constructor(x, y, speedMult = 1, hpMult = 1) {
    super(x, y, 'shooter', 70 * speedMult, Math.round(40 * hpMult), 40, 12);
    this.fireTimer = 1 + Math.random() * 1.5;
  }

  update(dt, player, bullets) {
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    this.angle = Math.atan2(dy, dx);

    if (dist > SHOOTER_RANGE) {
      // Approach
      this.x += (dx / dist) * this.speed * dt;
      this.y += (dy / dist) * this.speed * dt;
    }
    // else: hold position, keep aiming

    // Fire
    this.fireTimer -= dt;
    if (this.fireTimer <= 0) {
      this.fireTimer = 1 / SHOOTER_FIRE_RATE;
      const bx = this.x + Math.cos(this.angle) * (this.radius + 6);
      const by = this.y + Math.sin(this.angle) * (this.radius + 6);
      bullets.push(new Bullet(bx, by, this.angle, ENEMY_BULLET_SPEED, false, 15));
    }
  }

  draw(ctx) { drawShooter(ctx, this.x, this.y, this.angle); }
}

// ─── Factory ───────────────────────────────────────────────────────────────

function spawnEnemyAtEdge(type, canvasW, canvasH, speedMult, hpMult) {
  const edge = Math.floor(Math.random() * 4);
  let x, y;
  const margin = 30;
  if (edge === 0) { x = Math.random() * canvasW; y = -margin; }        // top
  else if (edge === 1) { x = canvasW + margin; y = Math.random() * canvasH; } // right
  else if (edge === 2) { x = Math.random() * canvasW; y = canvasH + margin; } // bottom
  else { x = -margin; y = Math.random() * canvasH; }                    // left

  switch (type) {
    case 'grunt':   return new Grunt(x, y, speedMult, hpMult);
    case 'tank':    return new Tank(x, y, speedMult, hpMult);
    case 'dasher':  return new Dasher(x, y, speedMult, hpMult);
    case 'shooter': return new Shooter(x, y, speedMult, hpMult);
    default:        return new Grunt(x, y, speedMult, hpMult);
  }
}
