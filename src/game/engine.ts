import { GameAudio } from './audio';
import {
  BROKEN_CLUES,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  Collectible,
  Enemy,
  FloatingText,
  FollowerState,
  FriendClue,
  GameSnapshot,
  GameState,
  LEVELS,
  Particle,
  Player,
  PlayerShot,
  STORAGE_KEY,
  SavePayload,
  Shot,
  WorldId,
  getEnemyAltitude,
  getEnemyHeight,
  getSolids,
} from './data';
import { GameRenderer } from './renderer';

export type ControlKey = 'l' | 'r' | 'j' | 's';

const MAX_AMMO = 5;

export class LasagnaGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private renderer: GameRenderer;
  private audio: GameAudio;
  private onSnapshot: (snap: GameSnapshot) => void;

  private state: GameState = 'start';
  private lv = 0;
  private lives = 3;
  private check = false;
  private cpIndex = 0;
  private menuOpen = false;
  private keys: Partial<Record<ControlKey, boolean>> = {};
  private player: Player = { x: 40, y: 320, vx: 0, vy: 0, g: false, f: 1 };
  private enemies: Enemy[] = [];
  private collectibles: Collectible[] = [];
  private got = 0;
  private cam = 0;
  private safe = 0;
  private wait = 0;
  private dur = 0;
  private tick = 0;
  private shots: Shot[] = [];
  private playerShots: PlayerShot[] = [];
  private ammo = MAX_AMMO;
  private fireCooldown = 0;
  private levelDeaths = 0;
  private wineShield = false;
  private airJumpsLeft = 0;
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private rideX = 0;
  private rideY = 0;
  private jumpBuffer = 0;
  private coyoteTimer = 0;
  private hitstop = 0;
  private shake = 0;
  private stompCombo = 0;
  private wasGrounded = false;

  private introWorld: WorldId = 'kitchen';
  private introTime = 0;
  private introCuePlayed = 0;

  private endingWorld: WorldId = 'kitchen';
  private endingTime = 0;
  private endingCuePlayed = 0;

  private clueTime = 0;
  private activeClue: FriendClue | undefined;

  private trail: { x: number; y: number; f: number; g: boolean; moving: boolean }[] = [];
  private follower: FollowerState | null = null;
  private pendingTimers: number[] = [];

  private rafId: number | null = null;
  private lastTime = 0;
  private acc = 0;
  private dpr = 1;

  constructor(canvas: HTMLCanvasElement, onSnapshot: (snap: GameSnapshot) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;
    this.renderer = new GameRenderer();
    this.audio = new GameAudio(() => this.lv);
    this.onSnapshot = onSnapshot;

    this.resizeCanvas();
    this.emitSnapshot();
  }

  public resizeCanvas(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr;
    this.canvas.width = Math.round(CANVAS_WIDTH * dpr);
    this.canvas.height = Math.round(CANVAS_HEIGHT * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const frame = (t: number) => {
      const dt = Math.min(50, Math.max(0, t - this.lastTime));
      this.lastTime = t;
      this.acc += dt;
      const stepMs = 1000 / 60;
      let steps = 0;
      while (this.acc >= stepMs && steps < 3) {
        this.step();
        this.acc -= stepMs;
        steps++;
      }
      if (steps === 3) this.acc = 0;
      this.draw();
      this.rafId = window.requestAnimationFrame(frame);
    };
    this.rafId = window.requestAnimationFrame(frame);
  }

  public dispose(): void {
    this.clearPendingTimers();
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.audio.dispose();
  }

  private clearPendingTimers(): void {
    for (const id of this.pendingTimers) {
      window.clearTimeout(id);
    }
    this.pendingTimers = [];
  }

  private scheduleNote(delayMs: number, f: number, d: number, tipo: OscillatorType, vol: number): void {
    const id = window.setTimeout(() => {
      this.pendingTimers = this.pendingTimers.filter((x) => x !== id);
      this.audio.note(f, d, tipo, vol);
    }, delayMs);
    this.pendingTimers.push(id);
  }

  public setMenuOpen(open: boolean): void {
    this.menuOpen = open;
    if (open) {
      this.keys = {};
      this.jumpBuffer = 0;
    }
  }

  public setKey(k: ControlKey, pressed: boolean): void {
    if (pressed) {
      this.audio.unlock();
    }
    if (this.menuOpen && pressed) return;
    if (k === 'j' && pressed && !this.keys.j) {
      this.jumpBuffer = 9; // responsive ~150ms jump buffer
    }
    if (k === 's' && pressed && !this.keys.s) {
      this.shoot();
    }
    this.keys[k] = pressed;
  }

  public shoot(): void {
    this.audio.unlock();
    if (this.menuOpen || this.state !== 'play') return;
    if (this.fireCooldown > 0) return;
    if (this.ammo <= 0) {
      this.audio.note(160, 0.08, 'square', 0.045);
      this.spawnText(this.player.x + 14, this.player.y - 10, 'NO AMMO!', '#ff6b6b', 13);
      this.fireCooldown = 14;
      return;
    }

    this.ammo--;
    this.fireCooldown = 14;
    const dir = this.player.f >= 0 ? 1 : -1;
    const sx = this.player.x + (dir > 0 ? 28 : 0);
    const sy = this.player.y + 30;
    this.playerShots.push({
      x: sx,
      y: sy,
      v: dir * 10.5,
      t: 85,
      r: 6.5,
    });
    this.audio.note(680, 0.06, 'sawtooth', 0.08);
    this.audio.note(320, 0.08, 'triangle', 0.065);
    this.spawnBurst(sx + dir * 4, sy, '#ffe69a', 6, 0.75);
    this.shake = Math.max(this.shake, 2.2);
    this.emitSnapshot();
  }

  public clearKeys(): void {
    this.keys = {};
    this.jumpBuffer = 0;
  }

  public unlockAudio(): void {
    this.audio.unlock();
  }

  public toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    this.emitSnapshot();
    return muted;
  }

  public go(): void {
    this.audio.start();
    if (this.menuOpen) return;
    if (this.state === 'clear') {
      if (this.wait <= 0) {
        this.lv++;
        this.loadLevel();
        this.state = 'play';
        this.emitSnapshot();
      }
      return;
    }
    if (this.state === 'clue') {
      this.skipClue();
      return;
    }
    if (this.state === 'intro') {
      this.skipIntro();
      return;
    }
    if (this.state === 'ending') {
      this.skipEnding();
      return;
    }
    if (this.state === 'start') {
      this.startWorld(this.lv >= 20 ? 'broken' : this.lv > 9 ? 'forbidden' : 'kitchen');
      return;
    }
    if (this.state === 'over') {
      this.lives = 3;
      this.loadLevel(false); // keep levelDeaths so the counter tracks total deaths on this level!
      this.state = 'play';
      this.emitSnapshot();
      return;
    }
    if (this.state === 'win') {
      this.continueAfterEnding();
    }
  }

  public newGame(): void {
    this.startWorld('kitchen');
  }

  public startWorld(world: WorldId): void {
    this.clearPendingTimers();
    this.audio.start();
    this.introWorld = world;
    this.lv = world === 'broken' ? 20 : world === 'forbidden' ? 10 : 0;
    this.lives = 3;
    this.ammo = MAX_AMMO;
    this.levelDeaths = 0;
    this.introTime = 0;
    this.introCuePlayed = 0;
    this.activeClue = undefined;
    this.enemies = [];
    this.collectibles = [];
    this.shots = [];
    this.playerShots = [];
    this.particles = [];
    this.floatingTexts = [];
    this.follower = null;
    this.trail = [];
    this.hitstop = 0;
    this.shake = 0;
    this.state = 'intro';
    this.emitSnapshot();
  }

  public skipIntro(): void {
    if (this.state !== 'intro') return;
    this.clearPendingTimers();
    this.lv = this.introWorld === 'broken' ? 20 : this.introWorld === 'forbidden' ? 10 : 0;
    this.lives = 3;
    this.loadLevel();
    this.state = 'play';
    this.emitSnapshot();
  }

  public skipClue(): void {
    if (this.state !== 'clue') return;
    this.clearPendingTimers();
    this.activeClue = undefined;
    this.lv = Math.min(29, this.lv + 1);
    this.loadLevel();
    this.state = 'play';
    this.emitSnapshot();
  }

  public skipEnding(): void {
    if (this.state !== 'ending') return;
    this.clearPendingTimers();
    this.state = 'win';
    this.emitSnapshot();
  }

  public continueAfterEnding(): void {
    if (this.endingWorld === 'kitchen') {
      this.startWorld('forbidden');
    } else if (this.endingWorld === 'forbidden') {
      this.startWorld('broken');
    } else {
      this.startWorld('kitchen');
    }
  }

  public replayCurrentWorld(): void {
    this.startWorld(this.endingWorld);
  }

  public serialize(): string | null {
    if (!['play', 'clear', 'clue', 'ending', 'entra'].includes(this.state)) return null;
    const isClear =
      this.state === 'clear' ||
      this.state === 'clue' ||
      (this.state === 'ending' && this.endingWorld !== 'broken');
    const payload: SavePayload = isClear
      ? { lv: Math.min(29, this.lv + 1), lives: this.lives, prese: [] }
      : {
          lv: this.lv,
          lives: this.lives,
          cp: this.cpIndex === 2 ? 2 : this.check,
          prese: this.collectibles.map((l) => (l.got ? 1 : 0)),
        };
    return JSON.stringify(payload);
  }

  public saveToStorage(): { ok: boolean; message: string } {
    const data = this.serialize();
    if (!data) return { ok: false, message: 'Start a game before saving.' };
    try {
      window.localStorage.setItem(STORAGE_KEY, data);
      return { ok: true, message: 'Game saved.' };
    } catch {
      return { ok: false, message: 'Save failed: use Export data.' };
    }
  }

  public loadFromStorage(): boolean {
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      return false;
    }
    return raw ? this.applySave(raw) : false;
  }

  public applySave(text: string): boolean {
    try {
      const d = JSON.parse(text) as SavePayload;
      if (
        !Number.isInteger(d.lv) ||
        !LEVELS[d.lv] ||
        !(d.lives >= 1 && d.lives <= 3) ||
        !Array.isArray(d.prese)
      ) {
        return false;
      }
      this.clearPendingTimers();
      this.audio.unlock();
      this.lv = d.lv;
      this.lives = Math.floor(d.lives);
      this.loadLevel();
      this.collectibles.forEach((l, i) => {
        if (d.prese[i]) {
          l.got = true;
          this.got++;
        }
      });
      this.cpIndex = d.cp === 2 && LEVELS[this.lv].cp2 ? 2 : d.cp ? 1 : 0;
      this.check = this.cpIndex >= 1;
      this.spawn();
      this.state = 'play';
      this.emitSnapshot();
      return true;
    } catch {
      return false;
    }
  }

  private isFinale(): boolean {
    return this.lv === 9 || this.lv === 19 || this.lv === 29;
  }

  private isBroken(): boolean {
    return this.lv >= 20;
  }

  private isValLeading(): boolean {
    return this.lv >= 20 && (this.lv - 20) % 2 === 0;
  }

  private isFreed(): boolean {
    return !this.enemies.some((e) => e.g && !e.dead);
  }

  private loadLevel(resetDeaths = true): void {
    this.clearPendingTimers();
    const d = LEVELS[this.lv];
    const E = d.end;
    this.got = 0;
    this.check = false;
    this.cpIndex = 0;
    this.ammo = MAX_AMMO;
    this.fireCooldown = 0;
    this.playerShots = [];
    // Even human levels (2, 4, 6... -> lv 1, 3, 5...): floating wine glass shield that saves 1 life from an enemy/shot hit
    // Odd human levels (1, 3, 5... -> lv 0, 2, 4...): double jump!
    this.wineShield = (this.lv + 1) % 2 === 0;
    this.airJumpsLeft = (this.lv + 1) % 2 === 1 ? 1 : 0;
    if (resetDeaths) {
      this.levelDeaths = 0;
    }
    this.collectibles = d.l.map((a) => ({ x: a[0], y: a[1], got: false }));

    this.enemies = d.n.map((a, idx) => {
      const kind = a[3];
      // Regular enemies defeated in a single stomp (or single shot!) with balanced speed curve
      const lvFactor = Math.min(this.lv, 18) * 0.055;
      const baseSpeed = 1.32 + lvFactor + (kind === 1 || kind === 6 ? 0.32 : kind === 2 || kind === 7 ? 0.28 : 0);
      return {
        x: a[0],
        a: a[1],
        b: a[2],
        f: kind,
        v: idx % 2 === 0 ? -baseSpeed : baseSpeed,
        hp: 1,
        maxHp: 1,
        phase: idx * 1.37,
        jumpY: 0,
        vy: 0,
        jumpTimer: 90 + (idx % 4) * 35,
      };
    });

    if (this.lv === 9) {
      // Chef Boss: 3 hits to defeat!
      this.enemies.push({
        x: E - 290,
        a: E - 430,
        b: E - 185,
        f: 3,
        v: 2.15,
        g: 1,
        hp: 3,
        maxHp: 3,
        jumpY: 0,
        vy: 0,
        jumpTimer: 128,
      });
    }
    if (this.lv === 19) {
      // Forbidden Finale: 1 hopping Nun guard (1 hit) + Cardinal Boss (3 hits!) — max 2 on arena
      this.enemies.push({
        x: E - 420,
        a: E - 455,
        b: E - 185,
        f: 1,
        v: 1.85,
        g: 1,
        hp: 1,
        maxHp: 1,
        phase: 0.7,
      });
      this.enemies.push({
        x: E - 265,
        a: E - 445,
        b: E - 185,
        f: 4,
        v: 2.05,
        g: 1,
        hp: 3,
        maxHp: 3,
        jumpY: 0,
        vy: 0,
        jumpTimer: 118,
      });
    }

    if (this.lv === 29) {
      // Broken World Finale: 1 Rogue Bug minion (1 hit) + TOOPSTEEP Spy Boss (3 hits!)
      this.enemies.push({
        x: E - 430,
        a: E - 485,
        b: E - 185,
        f: 6,
        v: 1.95,
        g: 1,
        hp: 1,
        maxHp: 1,
        phase: 1.1,
      });
      this.enemies.push({
        x: E - 285,
        a: E - 480,
        b: E - 185,
        f: 8,
        v: 2.15,
        g: 1,
        hp: 3,
        maxHp: 3,
        jumpY: 0,
        vy: 0,
        jumpTimer: 116,
      });
    }

    this.particles = [];
    this.floatingTexts = [];
    this.hitstop = 0;
    this.shake = 0;
    this.stompCombo = 0;
    this.spawn();
  }

  private spawn(): void {
    const d = LEVELS[this.lv];
    const spawnX = this.cpIndex === 2 && d.cp2 ? d.cp2 : this.cpIndex >= 1 ? d.cp : 40;
    this.player = {
      x: spawnX,
      y: 320,
      vx: 0,
      vy: 0,
      g: false,
      f: 1,
    };
    this.cam = Math.max(0, this.player.x - 350);
    this.safe = 95;
    this.shots = [];
    this.playerShots = [];
    this.fireCooldown = 0;
    this.rideX = 0;
    this.rideY = 0;
    this.jumpBuffer = 0;
    this.coyoteTimer = 0;
    this.stompCombo = 0;
    this.wasGrounded = false;
    this.airJumpsLeft = (this.lv + 1) % 2 === 1 ? 1 : 0;

    // Initialize duo companion trailing behind the leader in Broken World (21-30)
    if (this.isBroken()) {
      const fx = Math.max(8, spawnX - 36);
      this.trail = Array.from({ length: 12 }, () => ({
        x: fx,
        y: 320,
        f: 1,
        g: true,
        moving: false,
      }));
      this.follower = {
        x: fx,
        y: 320,
        f: 1,
        g: true,
        moving: false,
        isVal: !this.isValLeading(),
      };
    } else {
      this.trail = [];
      this.follower = null;
    }
  }

  private isOddLevel(): boolean {
    return (this.lv + 1) % 2 === 1;
  }

  private trySaveWithWineShield(): boolean {
    if (!this.wineShield) return false;
    this.wineShield = false;
    this.safe = 95;
    this.hitstop = 5;
    this.shake = 8;
    // Slight knock-up so Joel clears the enemy cleanly after being saved
    this.player.vy = -8.5;
    this.player.g = false;
    // Sparkling glass clink + warm ruby shatter
    this.audio.note(1174.66, 0.22, 'sine', 0.11);
    this.audio.note(1567.98, 0.3, 'triangle', 0.08);
    this.audio.note(880, 0.18, 'sine', 0.07);
    this.spawnBurst(this.player.x + 14, this.player.y + 10, '#c9184a', 14, 1.15);
    this.spawnBurst(this.player.x + 14, this.player.y + 10, '#eef4ff', 10, 1.25);
    this.spawnText(this.player.x + 14, this.player.y - 16, 'SAVED!', '#ff99bb', 18);
    this.emitSnapshot();
    return true;
  }

  private hurt(fromEnemy = false): void {
    if (fromEnemy && this.trySaveWithWineShield()) {
      return;
    }
    this.audio.note(115, 0.38, 'sawtooth', 0.11);
    this.audio.note(72, 0.28, 'triangle', 0.09);
    this.shake = 12;
    this.hitstop = 6;
    this.lives--;
    this.levelDeaths++;
    this.spawnBurst(this.player.x + 14, this.player.y + 30, '#ff5c72', 16);
    if (this.lives <= 0) {
      this.state = 'over';
    } else {
      this.spawn();
    }
    this.emitSnapshot();
  }

  private spawnBurst(x: number, y: number, color: string, count = 12, speedScale = 1): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (i % 2) * 0.28;
      const spd = (1.3 + (i % 3) * 1.15) * speedScale;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.3,
        life: 24 + (i % 12),
        maxLife: 36,
        size: 2.2 + (i % 3) * 1.3,
        color,
      });
    }
  }

  private spawnText(x: number, y: number, text: string, color: string, size = 16): void {
    this.floatingTexts.push({
      x,
      y,
      vy: -1.45,
      life: 44,
      maxLife: 44,
      text,
      color,
      size,
    });
  }

  private triggerEndingCutscene(): void {
    this.clearPendingTimers();
    this.endingWorld = this.lv === 29 ? 'broken' : this.lv === 19 ? 'forbidden' : 'kitchen';
    this.endingTime = 0;
    this.endingCuePlayed = 0;
    this.state = 'ending';
    this.shots = [];
    this.safe = 0;
    const chord =
      this.endingWorld === 'broken'
        ? [220, 261.63, 329.63, 440, 523.25]
        : this.endingWorld === 'forbidden'
          ? [293.66, 349.23, 440, 523.25, 659.25]
          : [261.63, 329.63, 392, 493.88, 523.25];
    chord.forEach((f, idx) => {
      this.scheduleNote(idx * 160, f, 0.75, 'sine', 0.085);
    });
    this.emitSnapshot();
  }

  private step(): void {
    if (this.menuOpen) return;

    // Advance particles & floating combat text smoothly even during hitstop/transitions
    for (const pt of this.particles) {
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vy += 0.095;
      pt.life--;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);

    for (const ft of this.floatingTexts) {
      ft.y += ft.vy;
      ft.vy *= 0.94;
      ft.life--;
    }
    this.floatingTexts = this.floatingTexts.filter((ft) => ft.life > 0);

    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake * 0.84 - 0.15);
    }

    if (this.state === 'start') {
      this.tick++;
      return;
    }

    if (this.state === 'clue') {
      this.tick++;
      this.clueTime += 1 / 60;
      return;
    }

    if (this.state === 'intro') {
      this.tick++;
      this.introTime += 1 / 60;
      const world = this.introWorld;
      if (world === 'broken') {
        if (this.introCuePlayed < 1 && this.introTime >= 2.2) {
          this.introCuePlayed = 1;
          this.audio.note(420, 0.16, 'square', 0.07);
        } else if (this.introCuePlayed < 2 && this.introTime >= 4.4) {
          this.introCuePlayed = 2;
          this.audio.note(130, 0.35, 'sawtooth', 0.1);
          this.audio.note(720, 0.14, 'triangle', 0.08);
          this.shake = 10;
        } else if (this.introCuePlayed < 3 && this.introTime >= 7.2) {
          this.introCuePlayed = 3;
          this.audio.note(523.25, 0.2, 'triangle', 0.07);
        }
        if (this.introTime >= 13.8) {
          this.skipIntro();
        }
        return;
      }

      const isForbidden = world === 'forbidden';
      const grabAt = isForbidden ? 5.0 : 8.5;
      const chaseAt = isForbidden ? 7.6 : 10.6;
      const endAt = isForbidden ? 9.6 : 12.4;

      if (this.introCuePlayed < 1 && this.introTime >= 1.9) {
        this.introCuePlayed = 1;
        this.audio.note(220, 0.2, 'triangle', 0.08);
      } else if (!isForbidden && this.introCuePlayed < 2 && this.introTime >= 5.2) {
        this.introCuePlayed = 2;
        this.audio.note(280, 0.16, 'triangle', 0.08);
      } else if (this.introCuePlayed < 3 && this.introTime >= grabAt) {
        this.introCuePlayed = 3;
        this.audio.note(150, 0.32, 'sawtooth', 0.09);
        this.audio.note(440, 0.16, 'sine', 0.07);
      } else if (this.introCuePlayed < 4 && this.introTime >= chaseAt) {
        this.introCuePlayed = 4;
        this.audio.note(523, 0.16, 'triangle', 0.09);
        this.audio.note(659, 0.22, 'sine', 0.08);
      }
      if (this.introTime >= endAt) {
        this.skipIntro();
      }
      return;
    }

    if (this.state === 'ending') {
      this.tick++;
      this.endingTime += 1 / 60;
      const isForbidden = this.endingWorld === 'forbidden';
      const isBrokenEnd = this.endingWorld === 'broken';
      const climaxAt = isBrokenEnd ? 4.0 : isForbidden ? 4.4 : 4.2;
      const endAt = isBrokenEnd ? 12.4 : isForbidden ? 11.8 : 10.6;

      if (this.endingCuePlayed < 1 && this.endingTime >= 1.4) {
        this.endingCuePlayed = 1;
        this.audio.note(isBrokenEnd ? 440 : isForbidden ? 349.23 : 392.0, 0.45, 'sine', 0.07);
      } else if (this.endingCuePlayed < 2 && this.endingTime >= climaxAt) {
        this.endingCuePlayed = 2;
        const notes = isBrokenEnd
          ? [329.63, 440, 523.25, 659.25, 880]
          : isForbidden
            ? [440, 523.25, 659.25, 880]
            : [523.25, 659.25, 783.99];
        notes.forEach((f, idx) => this.scheduleNote(idx * 150, f, 0.85, 'sine', 0.08));
      } else if (this.endingCuePlayed < 3 && this.endingTime >= climaxAt + 2.8) {
        this.endingCuePlayed = 3;
        this.audio.note(isBrokenEnd ? 880 : isForbidden ? 659.25 : 783.99, 1.0, 'triangle', 0.065);
      }
      if (this.endingTime >= endAt) {
        this.skipEnding();
      }
      return;
    }

    if (this.state === 'clear') {
      this.wait--;
      return;
    }

    if (this.state === 'entra') {
      this.tick++;
      this.player.x += 1.45;
      if (this.follower) {
        this.follower.x += 1.45;
        this.follower.moving = true;
      }
      if (--this.wait <= 0) {
        const clue = BROKEN_CLUES[this.lv];
        if (clue) {
          this.activeClue = clue;
          this.clueTime = 0;
          this.state = 'clue';
          this.audio.note(523.25, 0.2, 'triangle', 0.09);
          this.scheduleNote(140, 659.25, 0.25, 'sine', 0.08);
          this.emitSnapshot();
        } else if (this.lv === 19 || this.lv === 29) {
          this.triggerEndingCutscene();
        } else {
          this.state = 'clear';
          this.wait = 55;
          this.audio.note(880, 0.4, 'sine', 0.1);
          this.emitSnapshot();
        }
      }
      return;
    }

    if (this.state !== 'play') return;

    if (this.hitstop > 0) {
      this.hitstop--;
      return;
    }

    this.tick++;
    if (this.fireCooldown > 0) this.fireCooldown--;
    const d = LEVELS[this.lv];
    const E = d.end;
    const p = this.player;

    // Snappy, dynamic horizontal movement
    const moveSpd = 4.35;
    p.vx = (this.keys.r ? moveSpd : 0) - (this.keys.l ? moveSpd : 0);
    if (p.vx) p.f = Math.sign(p.vx);

    if (p.g) {
      this.coyoteTimer = 6;
      if (this.isOddLevel()) {
        this.airJumpsLeft = 1;
      }
      if (!this.wasGrounded) {
        // Subtle landing puff & combo reset
        this.spawnBurst(p.x + 14, p.y + 59, 'rgba(255,245,220,0.65)', 5, 0.55);
        this.stompCombo = 0;
      }
    } else if (this.coyoteTimer > 0) {
      this.coyoteTimer--;
    }
    this.wasGrounded = p.g;

    if (this.jumpBuffer > 0) {
      this.jumpBuffer--;
    }

    if (this.jumpBuffer > 0) {
      if (p.g || this.coyoteTimer > 0) {
        p.vy = -11.8;
        p.g = false;
        this.rideX = 0;
        this.rideY = 0;
        this.jumpBuffer = 0;
        this.coyoteTimer = 0;
        this.audio.note(340, 0.09, 'square', 0.042);
        this.audio.note(680, 0.06, 'sine', 0.03);
        this.spawnBurst(p.x + 14, p.y + 58, 'rgba(255,250,235,0.6)', 6, 0.6);
      } else if (this.isOddLevel() && this.airJumpsLeft > 0) {
        // Odd-level Double Jump!
        this.airJumpsLeft--;
        p.vy = -11.4;
        this.rideX = 0;
        this.rideY = 0;
        this.jumpBuffer = 0;
        this.audio.note(440, 0.08, 'triangle', 0.065);
        this.audio.note(784, 0.1, 'sine', 0.055);
        this.spawnBurst(p.x + 14, p.y + 58, '#ffe08a', 9, 0.85);
      }
    }

    p.vy = Math.min(p.vy + 0.56, 12.6);
    const solids = getSolids(this.lv, this.tick);
    const hit = (s: { x: number; y: number; w: number; h: number }) =>
      p.x + 28 > s.x && p.x < s.x + s.w && p.y + 60 > s.y && p.y < s.y + s.h;

    // Apply horizontal movement + horizontal moving platform carry safely
    p.x = Math.max(0, Math.min(E - 28, p.x + p.vx + this.rideX));
    this.rideX = 0;

    for (const s of solids) {
      if (s.y === 380 && hit(s)) {
        p.x = p.x + 14 < s.x + s.w / 2 ? s.x - 28 : s.x + s.w;
      }
    }

    const oldY = p.y;
    p.y += p.vy + this.rideY;
    this.rideY = 0;
    p.g = false;

    for (const s of solids) {
      // Allow clean landing onto both static & moving vertical lifts (generous downward tolerance)
      if (p.vy >= 0 && hit(s) && oldY + 60 <= s.y + Math.max(8, (s.dy ? Math.abs(s.dy) : 0) + 6)) {
        p.y = s.y - 60;
        p.vy = 0;
        p.g = true;
        this.rideX = s.dx || 0;
        this.rideY = s.dy || 0;
      }
    }

    // Spring pads (bug fixed: tolerant vertical window instead of strict p.y === 320)
    for (const m of d.m) {
      if (p.y >= 314 && p.y <= 325 && p.vy >= 0 && p.x + 28 > m - 2 && p.x < m + 36) {
        p.vy = -16.6;
        p.g = false;
        this.rideX = 0;
        this.rideY = 0;
        this.audio.note(540, 0.24, 'triangle', 0.14);
        this.spawnBurst(m + 17, 366, '#ffd254', 10, 1.15);
        this.shake = Math.max(this.shake, 3);
        if (this.isOddLevel()) {
          this.airJumpsLeft = 1;
        }
      }
    }

    if (p.y > 465) {
      this.hurt();
      return;
    }

    if (this.safe > 0) this.safe--;

    // Smooth companion follow trail in Broken World (21-30)
    if (this.isBroken() && this.follower) {
      const moved = Math.abs(p.vx) > 0.25 || !p.g;
      if (moved) {
        this.trail.push({ x: p.x, y: p.y, f: p.f, g: p.g, moving: true });
        if (this.trail.length > 12) {
          this.trail.shift();
        }
        const target = this.trail[0];
        this.follower.x = target.x - p.f * 10;
        this.follower.y = target.y;
        this.follower.f = target.f;
        this.follower.g = target.g;
        this.follower.moving = true;
      } else {
        // Settle softly ~34px behind the leader
        const settleX = Math.max(4, p.x - p.f * 34);
        this.follower.x += (settleX - this.follower.x) * 0.14;
        this.follower.y += (p.y - this.follower.y) * 0.18;
        this.follower.f = p.f;
        this.follower.g = p.g;
        this.follower.moving = Math.abs(settleX - this.follower.x) > 1.8;
      }
      this.follower.isVal = !this.isValLeading();
    }

    if (this.cpIndex < 1 && p.x >= d.cp) {
      this.cpIndex = 1;
      this.check = true;
      this.audio.note(660, 0.28, 'triangle', 0.14);
      this.audio.note(880, 0.2, 'sine', 0.08);
      this.spawnBurst(d.cp + 18, 320, '#3ad160', 14);
      this.spawnText(d.cp + 18, 294, 'CHECKPOINT!', '#57f287', 16);
    }

    if (d.cp2 && this.cpIndex < 2 && p.x >= d.cp2) {
      this.cpIndex = 2;
      this.check = true;
      this.audio.note(740, 0.28, 'triangle', 0.14);
      this.audio.note(988, 0.22, 'sine', 0.09);
      this.spawnBurst(d.cp2 + 18, 320, '#ffd452', 16);
      this.spawnText(d.cp2 + 18, 292, 'BOSS CHECKPOINT!', '#ffe08a', 16);
    }

    // Enemies & dynamic multi-phase boss AI
    for (const e of this.enemies) {
      if (e.dead) {
        e.t = (e.t || 0) - 1;
        continue;
      }

      const isBoss = e.f === 3 || e.f === 4 || e.f === 8;
      const distX = p.x - e.x;
      const absDist = Math.abs(distX);

      // Gentle aggro lunge when player is close & on same side
      e.aggro = !isBoss && absDist < 185 && Math.sign(distX) === Math.sign(e.v);
      const moveFactor = e.aggro ? 1.24 : 1;

      e.x += e.v * moveFactor;
      // Bug fix: strictly clamp & flip speed sign so enraged enemies never vibrate out-of-bounds
      if (e.x <= e.a) {
        e.x = e.a;
        e.v = Math.abs(e.v);
      } else if (e.x >= e.b) {
        e.x = e.b;
        e.v = -Math.abs(e.v);
      }

      if (e.i) e.i--;

      // Boss leaping slam + shockwave + multi-phase volleys!
      if (isBoss) {
        const enraged = e.hp <= 1;
        e.enraged = enraged;

        // Vertical leap physics
        if ((e.jumpY || 0) > 0 || (e.vy || 0) > 0) {
          e.jumpY = (e.jumpY || 0) + (e.vy || 0);
          e.vy = (e.vy || 0) - 0.52;
          if (e.jumpY <= 0) {
            e.jumpY = 0;
            e.vy = 0;
            // Heavy landing slam spawns left & right shockwaves!
            if (absDist < 620) {
              this.shake = Math.max(this.shake, enraged ? 9 : 6);
              this.audio.note(92, 0.28, 'sawtooth', 0.13);
              this.spawnBurst(e.x + 22, 376, e.f === 4 ? '#ffbe44' : '#ffffff', 16, 1.3);
              const waveSpd = enraged ? 5.1 : 3.9;
              this.shots.push(
                { x: e.x + 12, y: 365, v: -waveSpd, t: 130, r: 12, kind: 'shock' },
                { x: e.x + 32, y: 365, v: waveSpd, t: 130, r: 12, kind: 'shock' }
              );
            }
          }
        } else {
          e.jumpTimer = (e.jumpTimer ?? 110) - 1;
          if (e.jumpTimer <= 0 && absDist < 580) {
            e.vy = enraged ? 12.6 : 10.6;
            e.jumpY = 1;
            e.jumpTimer = enraged ? 88 : 138;
            this.audio.note(190, 0.18, 'triangle', 0.08);
          }
        }

        // Boss ranged volleys
        const fireEvery = enraged ? 56 : 78;
        if (this.tick % fireEvery === 0 && absDist < 600) {
          const dir = p.x < e.x ? -1 : 1;
          const projSpd = enraged ? 5.3 : 4.2;
          const kind = e.f === 8 ? 'error' : e.f === 4 ? 'bolt' : 'cream';
          this.shots.push({
            x: e.x + 22,
            y: 348 - (e.jumpY || 0),
            v: dir * projSpd,
            t: 150,
            r: 10,
            kind,
          });
          if (enraged) {
            // Second high arcing projectile forces dynamic dodging!
            this.shots.push({
              x: e.x + 22,
              y: 318 - (e.jumpY || 0),
              v: dir * (projSpd * 0.82),
              vy: -3.2,
              t: 140,
              r: 9,
              kind,
            });
          }
        }
      } else if (
        (e.f === 2 || e.f === 7) &&
        (this.lv >= 6 || this.lv >= 10) &&
        this.tick % 185 === 0 &&
        absDist < 340
      ) {
        // Tough flying enemies drop occasional slow threat orbs
        this.shots.push({
          x: e.x + 15,
          y: 356 - getEnemyAltitude(e, this.tick),
          v: p.x < e.x ? -2.9 : 2.9,
          t: 110,
          r: 7,
          kind: e.f === 7 ? 'error' : this.lv >= 10 ? 'bolt' : 'cream',
        });
      }

      const h = getEnemyHeight(e);
      const top = 380 - h - getEnemyAltitude(e, this.tick);
      const w = isBoss ? 46 : 30;
      if (!e.i && p.x + 28 > e.x && p.x < e.x + w && p.y + 60 > top && p.y < top + h) {
        // Bug fix: fair generous stomp window even when hopping enemies rise upward
        const stompAllowance = top + (e.f === 1 || e.f === 6 ? 34 : 30);
        if (p.vy > 0 && (oldY + 60 <= stompAllowance || p.y + 60 - p.vy <= stompAllowance)) {
          this.stompCombo++;
          if (this.isOddLevel()) {
            this.airJumpsLeft = 1;
          }
          const bonusBounce = this.keys.j ? -12.2 : -10.5;
          p.vy = bonusBounce;
          this.safe = Math.max(this.safe, 20); // prevents unfair instant-hurt rebound frame
          this.hitstop = isBoss ? 4 : 3;
          this.shake = Math.max(this.shake, isBoss ? 7 : 4.2);

          this.audio.note(isBoss ? 155 : 210, 0.14, 'sawtooth', 0.1);
          this.audio.note(95, 0.1, 'square', 0.055);

          if (e.hp > 1) {
            e.hp--;
            e.i = isBoss ? 42 : 30;
            const speedBoost = isBoss ? 1.12 : 1.32;
            e.v = Math.sign(e.v || 1) * Math.min(isBoss ? 4.9 : 5.0, Math.abs(e.v) * speedBoost);
            this.spawnBurst(e.x + w / 2, top + 14, isBoss ? '#ff6f91' : '#ffb3c6', 14);
            if (isBoss && e.hp === 1) {
              this.spawnText(e.x + w / 2, top - 16, 'ENRAGED!', '#ff4d6d', 18);
            } else {
              this.spawnText(
                e.x + w / 2,
                top - 8,
                this.stompCombo > 1 ? `HIT! x${this.stompCombo}` : 'CRACK!',
                '#ffe08a',
                15
              );
            }
          } else {
            e.dead = true;
            e.t = 40;
            this.spawnBurst(e.x + w / 2, top + h / 2, isBoss ? '#ffd97d' : '#f2ebe0', isBoss ? 24 : 16, isBoss ? 1.4 : 1.1);
            this.spawnText(
              e.x + w / 2,
              top - 10,
              this.stompCombo > 1 ? `KO! x${this.stompCombo}` : 'KO!',
              '#57f287',
              isBoss ? 22 : 16
            );
            this.audio.note(520, 0.14, 'triangle', 0.09);
          }
        } else if (!this.safe) {
          this.hurt(true);
          return;
        }
      }
    }

    // Dynamic projectiles with accurate radius & vertical collision
    for (const s of this.shots) {
      s.x += s.v;
      if (s.vy !== undefined) {
        s.y += s.vy;
        s.vy += 0.18;
        if (s.y > 368) {
          s.y = 368;
          s.vy = -Math.abs(s.vy) * 0.55;
        }
      }
      s.t--;
      if (s.x < -30 || s.x > E + 30) {
        s.t = 0;
        continue;
      }
      if (
        !this.safe &&
        p.x + 28 > s.x - s.r &&
        p.x < s.x + s.r &&
        p.y + 60 > s.y - s.r &&
        p.y < s.y + s.r
      ) {
        s.t = 0;
        this.hurt(true);
        return;
      }
    }
    this.shots = this.shots.filter((s) => s.t > 0);

    // Joel's shots hitting enemies & bosses
    for (const ps of this.playerShots) {
      ps.x += ps.v;
      ps.t--;
      if (ps.x < -30 || ps.x > E + 30) {
        ps.t = 0;
        continue;
      }

      for (const e of this.enemies) {
        if (e.dead || e.i) continue;
        const isBoss = e.f === 3 || e.f === 4 || e.f === 8;
        const h = getEnemyHeight(e);
        const top = 380 - h - getEnemyAltitude(e, this.tick);
        const w = isBoss ? 46 : 30;
        if (ps.x + ps.r > e.x && ps.x - ps.r < e.x + w && ps.y + ps.r > top && ps.y - ps.r < top + h) {
          ps.t = 0;
          this.hitstop = isBoss ? 4 : 2;
          this.shake = Math.max(this.shake, isBoss ? 6 : 3.5);
          this.audio.note(isBoss ? 155 : 220, 0.12, 'sawtooth', 0.095);

          if (e.hp > 1) {
            e.hp--;
            e.i = isBoss ? 36 : 24;
            e.v = Math.sign(e.v || 1) * Math.min(isBoss ? 4.8 : 5.0, Math.abs(e.v) * 1.15);
            this.spawnBurst(ps.x, ps.y, '#ffe08a', 14);
            this.spawnText(
              e.x + w / 2,
              top - 12,
              isBoss && e.hp === 1 ? 'ENRAGED!' : 'HIT!',
              isBoss && e.hp === 1 ? '#ff4d6d' : '#ffe08a',
              17
            );
          } else {
            e.dead = true;
            e.t = 40;
            this.spawnBurst(e.x + w / 2, top + h / 2, isBoss ? '#ffd97d' : '#ffe69a', isBoss ? 22 : 14, isBoss ? 1.35 : 1.05);
            this.spawnText(e.x + w / 2, top - 10, 'KO!', '#57f287', isBoss ? 22 : 16);
            this.audio.note(520, 0.14, 'triangle', 0.09);
          }
          break;
        }
      }
    }
    this.playerShots = this.playerShots.filter((ps) => ps.t > 0);

    // Collectibles
    this.collectibles.forEach((l, i) => {
      if (l.got) return;
      const isBlueVase = this.lv >= 10 && this.lv < 20 && i % 5 === 0;
      const isPinkVase = this.lv >= 10 && this.lv < 20 && (i % 5 === 3 || i % 5 === 4);
      const topY = isBlueVase ? l.y - 30 : isPinkVase ? l.y - 22 : l.y - 4;
      if (p.x + 28 > l.x - 2 && p.x < l.x + 36 && p.y + 60 > topY && p.y < l.y + 26) {
        l.got = true;
        this.got++;
        this.audio.note(this.lv >= 20 ? 1046.5 : 988, 0.11, 'square', 0.072);
        this.audio.note(this.lv >= 20 ? 1568 : 1318, 0.15, 'sine', 0.05);
        const burstColor =
          this.lv >= 20
            ? ['#38bdf8', '#22c55e', '#facc15', '#a855f7'][i % 4]
            : this.lv < 10
              ? '#ffd254'
              : i % 5 === 0
                ? '#4b8aff'
                : i % 5 === 1
                  ? '#e6edf7'
                  : i % 5 === 2
                    ? '#ff4d4d'
                    : i % 5 === 3
                      ? '#ff7ec0'
                      : '#e067a0';
        this.spawnBurst(l.x + 17, isBlueVase || isPinkVase ? l.y - 2 : l.y + 10, burstColor, 14);
        this.spawnText(l.x + 17, topY - 4, `${this.got}/${this.collectibles.length}`, burstColor, 14);
        this.emitSnapshot();
      }
    });

    // Level exit / finale cutscene triggers
    if (this.got >= this.collectibles.length && this.isFreed() && p.x + 28 >= E - 160) {
      p.x = E - 171;
      p.y = 320;
      p.vx = 0;
      p.f = 1;
      this.safe = 0;
      this.shots = [];
      this.playerShots = [];
      if (this.isFinale()) {
        this.triggerEndingCutscene();
      } else {
        this.state = 'entra';
        this.wait = 48;
        this.emitSnapshot();
      }
    }

    this.cam = Math.max(0, Math.min(p.x - 350, E - CANVAS_WIDTH));
  }

  private draw(): void {
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const shakeX = this.shake > 0.2 ? (Math.random() * 2 - 1) * this.shake : 0;
    const shakeY = this.shake > 0.2 ? (Math.random() * 2 - 1) * this.shake * 0.7 : 0;

    this.ctx.save();
    this.ctx.translate(shakeX, shakeY);
    this.renderer.draw(this.ctx, {
      state: this.state,
      lv: this.lv,
      lives: this.lives,
      check: this.check,
      check2: this.cpIndex >= 2,
      player: this.player,
      enemies: this.enemies,
      collectibles: this.collectibles,
      got: this.got,
      cam: this.cam,
      safe: this.safe,
      wait: this.wait,
      dur: this.dur,
      tick: this.tick,
      shots: this.shots,
      playerShots: this.playerShots,
      ammo: this.ammo,
      maxAmmo: MAX_AMMO,
      levelDeaths: this.levelDeaths,
      wineShield: this.wineShield,
      hasDoubleJump: this.isOddLevel(),
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      isFreed: this.isFreed(),
      isFinale: this.isFinale(),
      introWorld: this.introWorld,
      introTime: this.introTime,
      endingWorld: this.endingWorld,
      endingTime: this.endingTime,
      leadChar: this.isValLeading() ? 'val' : 'joel',
      follower: this.follower,
      activeClue: this.activeClue,
      clueTime: this.clueTime,
    });
    this.ctx.restore();
  }

  private emitSnapshot(): void {
    this.onSnapshot({
      state: this.state,
      lv: this.lv,
      lives: this.lives,
      got: this.got,
      total: this.collectibles.length,
      ammo: this.ammo,
      maxAmmo: MAX_AMMO,
      levelDeaths: this.levelDeaths,
      wineShield: this.wineShield,
      hasDoubleJump: this.isOddLevel(),
      muted: this.audio.isMuted(),
      introWorld: this.introWorld,
      endingWorld: this.endingWorld,
      leadChar: this.isValLeading() ? 'val' : 'joel',
      activeClue: this.activeClue,
    });
  }
}
