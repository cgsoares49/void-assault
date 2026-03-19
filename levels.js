// levels.js — Level definitions and WaveManager

// ─── Level Definitions ─────────────────────────────────────────────────────

// Each wave: array of { type, count } objects
const LEVEL_DEFINITIONS = [
  {
    // Level 1
    name: 'Level 1',
    waves: [
      [{ type: 'grunt', count: 5 }],
      [{ type: 'grunt', count: 8 }],
      [{ type: 'grunt', count: 12 }],
    ],
    speedMult: 1, hpMult: 1,
    scoreMultiplier: 1,
  },
  {
    // Level 2
    name: 'Level 2',
    waves: [
      [{ type: 'grunt', count: 6 }, { type: 'dasher', count: 2 }],
      [{ type: 'grunt', count: 6 }, { type: 'dasher', count: 4 }],
      [{ type: 'dasher', count: 6 }],
      [{ type: 'grunt', count: 8 }, { type: 'dasher', count: 4 }],
    ],
    speedMult: 1.1, hpMult: 1.1,
    scoreMultiplier: 1.5,
  },
  {
    // Level 3
    name: 'Level 3',
    waves: [
      [{ type: 'grunt', count: 8 }, { type: 'tank', count: 1 }],
      [{ type: 'grunt', count: 6 }, { type: 'tank', count: 2 }],
      [{ type: 'dasher', count: 4 }, { type: 'tank', count: 2 }],
      [{ type: 'grunt', count: 10 }, { type: 'tank', count: 3 }],
    ],
    speedMult: 1.2, hpMult: 1.2,
    scoreMultiplier: 2,
  },
  {
    // Level 4
    name: 'Level 4',
    waves: [
      [{ type: 'grunt', count: 6 }, { type: 'dasher', count: 4 }, { type: 'shooter', count: 2 }],
      [{ type: 'grunt', count: 8 }, { type: 'tank', count: 2 }, { type: 'shooter', count: 2 }],
      [{ type: 'dasher', count: 6 }, { type: 'shooter', count: 3 }],
      [{ type: 'grunt', count: 6 }, { type: 'tank', count: 2 }, { type: 'dasher', count: 4 }],
      [{ type: 'grunt', count: 8 }, { type: 'tank', count: 3 }, { type: 'dasher', count: 4 }, { type: 'shooter', count: 4 }],
    ],
    speedMult: 1.35, hpMult: 1.35,
    scoreMultiplier: 3,
  },
];

// ─── WaveManager ───────────────────────────────────────────────────────────

const WM_STATE = {
  COUNTDOWN:     'COUNTDOWN',
  SPAWNING:      'SPAWNING',
  CLEARING:      'CLEARING',
  BETWEEN_WAVES: 'BETWEEN_WAVES',
  LEVEL_COMPLETE:'LEVEL_COMPLETE',
};

class WaveManager {
  constructor(levelIndex, canvasW, canvasH) {
    this.levelIndex = levelIndex;
    this.canvasW = canvasW;
    this.canvasH = canvasH;

    this.isEndless = levelIndex >= LEVEL_DEFINITIONS.length;

    if (!this.isEndless) {
      this.levelDef = LEVEL_DEFINITIONS[levelIndex];
      this.totalWaves = this.levelDef.waves.length;
    } else {
      this.totalWaves = Infinity;
    }

    this.waveNumber = 0; // 1-indexed when active
    this.state = WM_STATE.COUNTDOWN;
    this.timer = 2.5; // countdown before first wave

    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.spawnInterval = 0.8;

    this.betweenTimer = 0;
    this.betweenDuration = 3;

    this.waveLabel = '';
    this.waveAlpha = 0;
    this.waveAlphaTimer = 0;

    // Score multiplier
    this.scoreMultiplier = this.isEndless
      ? LEVEL_DEFINITIONS[LEVEL_DEFINITIONS.length - 1].scoreMultiplier * 1.5
      : this.levelDef.scoreMultiplier;
  }

  get endlessLevel() {
    return (this.levelIndex - LEVEL_DEFINITIONS.length) + 1;
  }

  get speedMult() {
    if (!this.isEndless) return this.levelDef.speedMult;
    return 1.35 * Math.pow(1.08, this.endlessLevel - 1);
  }

  get hpMult() {
    if (!this.isEndless) return this.levelDef.hpMult;
    return 1.35 * Math.pow(1.10, this.endlessLevel - 1);
  }

  get spawnIntervalMin() {
    return Math.max(0.4, 0.8 - this.waveNumber * 0.03);
  }

  buildEndlessWave(waveNum) {
    const allTypes = ['grunt', 'dasher', 'tank', 'shooter'];
    const available = waveNum <= 1 ? ['grunt'] :
                      waveNum <= 3 ? ['grunt', 'dasher'] :
                      waveNum <= 6 ? ['grunt', 'dasher', 'tank'] :
                      allTypes;

    const totalCount = 8 + waveNum * 3;
    const result = [];
    for (const t of available) {
      result.push({ type: t, count: Math.ceil(totalCount / available.length) });
    }
    return result;
  }

  beginNextWave() {
    this.waveNumber++;

    let waveDef;
    if (this.isEndless) {
      waveDef = this.buildEndlessWave(this.waveNumber);
    } else {
      waveDef = this.levelDef.waves[this.waveNumber - 1];
    }

    // Build spawn queue (interleaved / shuffled)
    this.spawnQueue = [];
    for (const { type, count } of waveDef) {
      for (let i = 0; i < count; i++) this.spawnQueue.push(type);
    }
    // Shuffle
    for (let i = this.spawnQueue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.spawnQueue[i], this.spawnQueue[j]] = [this.spawnQueue[j], this.spawnQueue[i]];
    }

    this.spawnTimer = 0;
    this.spawnInterval = this.spawnIntervalMin;
    this.state = WM_STATE.SPAWNING;

    // Wave announcement
    this.waveLabel = `WAVE ${this.waveNumber}`;
    this.waveAlpha = 1;
    this.waveAlphaTimer = 2;
  }

  update(dt, enemies) {
    // Wave label fade
    if (this.waveAlphaTimer > 0) {
      this.waveAlphaTimer -= dt;
      this.waveAlpha = Math.max(0, Math.min(1, this.waveAlphaTimer));
    }

    switch (this.state) {
      case WM_STATE.COUNTDOWN:
        this.timer -= dt;
        if (this.timer <= 0) this.beginNextWave();
        break;

      case WM_STATE.SPAWNING:
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0 && this.spawnQueue.length > 0) {
          this.spawnTimer = this.spawnInterval;
          const type = this.spawnQueue.shift();
          enemies.push(spawnEnemyAtEdge(type, this.canvasW, this.canvasH, this.speedMult, this.hpMult));
        }
        if (this.spawnQueue.length === 0) {
          this.state = WM_STATE.CLEARING;
        }
        break;

      case WM_STATE.CLEARING:
        if (enemies.length === 0) {
          // Wave cleared
          const isLastWave = !this.isEndless && this.waveNumber >= this.totalWaves;
          if (isLastWave) {
            this.state = WM_STATE.LEVEL_COMPLETE;
            this.waveLabel = 'LEVEL COMPLETE!';
            this.waveAlpha = 1;
            this.waveAlphaTimer = 999;
          } else {
            this.state = WM_STATE.BETWEEN_WAVES;
            this.betweenTimer = this.betweenDuration;
            this.waveLabel = `WAVE ${this.waveNumber} CLEAR!`;
            this.waveAlpha = 1;
            this.waveAlphaTimer = this.betweenDuration;
          }
        }
        break;

      case WM_STATE.BETWEEN_WAVES:
        this.betweenTimer -= dt;
        if (this.betweenTimer <= 0) {
          this.beginNextWave();
        }
        break;

      case WM_STATE.LEVEL_COMPLETE:
        // Handled by game scene
        break;
    }
  }
}
