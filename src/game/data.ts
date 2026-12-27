export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 450;
export const STORAGE_KEY = 'caccia-lasagne';
export const BLUE_VASE_SRC = '/assets/blue-vase-exact.png';

export type GameState = 'start' | 'intro' | 'play' | 'clear' | 'ending' | 'entra' | 'over' | 'win';

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: boolean;
  f: number;
}

export interface Enemy {
  x: number;
  a: number;
  b: number;
  f: number;
  v: number;
  g?: number;
  hp: number;
  maxHp: number;
  i?: number;
  dead?: boolean;
  t?: number;
  // Dynamic AI fields
  vy?: number;
  jumpY?: number;
  jumpTimer?: number;
  aggro?: boolean;
  enraged?: boolean;
  phase?: number;
}

export interface Collectible {
  x: number;
  y: number;
  got?: boolean;
}

export interface Shot {
  x: number;
  y: number;
  v: number;
  vy?: number;
  t: number;
  r: number;
  kind: 'cream' | 'bolt' | 'shock';
}

export interface PlayerShot {
  x: number;
  y: number;
  v: number;
  t: number;
  r: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  glow?: boolean;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
  size?: number;
}

export interface Solid {
  x: number;
  y: number;
  w: number;
  h: number;
  dx?: number;
  dy?: number;
  axis?: 'h' | 'v';
}

/**
 * Platform definition tuple:
 * - [x, y] static
 * - [x, y, ampX] horizontal oscillating
 * - [x, y, amp, 'v', speedMul?] vertical oscillating
 * - [x, y, amp, 'h', speedMul?] horizontal oscillating with custom speed
 */
export type PlatformDef =
  | [number, number]
  | [number, number, number]
  | [number, number, number, 'h' | 'v', number];

export interface LevelDef {
  s: [number, number][];
  p: PlatformDef[];
  l: [number, number][];
  n: [number, number, number, number][];
  m: number[];
  end: number;
  cp: number;
  cp2?: number;
}

export interface SavePayload {
  lv: number;
  lives: number;
  cp?: boolean | number;
  prese: number[];
}

export interface GameSnapshot {
  state: GameState;
  lv: number;
  lives: number;
  got: number;
  total: number;
  ammo: number;
  maxAmmo: number;
  levelDeaths: number;
  wineShield: boolean;
  hasDoubleJump: boolean;
  muted: boolean;
  introWorld?: 'kitchen' | 'forbidden';
  endingWorld?: 'kitchen' | 'forbidden';
}

export const FRASI: string[] = [
  'A note on the floor: “The chef took her. She said cream in carbonara is a crime.”',
  'Witness: “She yelled EGGS AND PECORINO! He reached for the cream.”',
  'Her text: “Locked in his kitchen. It smells of cream. Send help.”',
  'The chef: “A splash of panna never hurt anyone!” She begs to differ.',
  'She threw the cream away. He bought twelve more cartons.',
  'Rome has been informed. Rome is furious.',
  'She whispers: “Save me, and I’ll make you a real carbonara.”',
  'The chef is now adding cream to amatriciana. Hurry!',
  'Next stop: his kitchen. Hit him three times — watch his leap slam!',
  'Free at last! Their warm embrace shook the pantry… but the convent watched.',
  'The convent took her: “Public displays of desire are a sin!” She winked: “Then punish me later.”',
  'Sister Agnes: “Confess your sins!” She texted: “I’d rather commit a few more with you first.”',
  'The Bishop declared her “dangerously seductive.” She took it as a compliment.',
  '“They made me kneel and pray. I thought of you, Joel, the whole time. It helped.”',
  '“The friar burned my wine. I hid one bottle in my cell. Guess what else I hid.”',
  '“No wine, no kissing, no fun. These nuns ban everything I love. Smuggle it all in.”',
  '“The Mother Superior says desire leads to damnation. I asked her to show me the way down.”',
  '“They confiscated my blue vase AND my handcuffs. Tonight you get the blushing version.”',
  '“One last door between us, Joel. Beat the Cardinal — three hits to set me free!”',
];

/**
 * Generates 20 significantly longer, more dynamic, and harder levels.
 * Player flat jump reach: ~183px (vx=4.35, vy=-11.8, grav=0.56).
 * Max gap is strictly capped at 142px so every single jump is tough yet fair.
 */
export const LEVELS: LevelDef[] = Array.from({ length: 20 }, (_, k) => {
  const isForbidden = k >= 10;
  // Much longer courses across every single level!
  const N = isForbidden ? 18 + Math.floor((k - 10) * 0.45) : 14 + Math.floor(k * 0.45);
  const chunkW = 460;
  const g = Math.min(142, 86 + k * 3);
  const bossArenaW = k === 9 || k === 19 ? 540 : 380;
  const end = 520 + N * chunkW + bossArenaW;

  const s: [number, number][] = [[0, 520]];
  const p: PlatformDef[] = [];
  const allCollectibles: [number, number][] = [];
  const n: [number, number, number, number][] = [];
  const m: number[] = [];

  const clampPatrol = (x: number, aMin: number, bMax: number, kind: number): [number, number, number, number] => {
    const safeA = Math.min(aMin, bMax - 48);
    const safeB = Math.max(bMax, safeA + 48);
    const safeX = Math.max(safeA, Math.min(safeB, x));
    return [safeX, safeA, safeB, kind];
  };

  for (let i = 0; i < N; i++) {
    const a = 520 + i * chunkW;
    const solidStart = a + g;
    const solidEnd = a + chunkW;
    const solidSpan = solidEnd - solidStart;
    const t = (i * 5 + k * 3 + (i >> 1)) % 8;

    s.push([solidStart, solidEnd]);

    // Safe enemy patrol margin inside ground slab
    const pMin = solidStart + 22;
    const pMax = solidEnd - 44;

    if (t === 0) {
      // Sprint hazard gauntlet
      allCollectibles.push([solidStart + solidSpan * 0.55, 346]);
    } else if (t === 1) {
      // Elevated platform with patrolling ground guard underneath
      p.push([a + 220, 286]);
      allCollectibles.push([a + 258, 250]);
    } else if (t === 2) {
      // Stepped twin climb
      p.push([a + 145, 290], [a + 295, 206]);
      allCollectibles.push([a + 333, 170]);
    } else if (t === 3) {
      // Gap leap collectible
      allCollectibles.push([a + g / 2 - 16, 280]);
      if (solidSpan > 220) {
        p.push([a + 250, 276]);
      }
    } else if (t === 4) {
      // Spring vault high-risk reward
      const spX = Math.max(solidStart + 24, a + 210);
      m.push(spX);
      allCollectibles.push([spX + 4, 152]);
      p.push([Math.min(solidEnd - 120, spX + 90), 215]);
    } else if (t === 5) {
      // Faster horizontal moving lift
      const speedMul = 1.15 + Math.min(0.6, k * 0.03);
      p.push([a + 210, 282, 74, 'h', speedMul]);
      allCollectibles.push([a + 248, 200]);
    } else if (t === 6) {
      // Dynamic vertical elevator lift
      const speedMul = 1.05 + Math.min(0.55, k * 0.03);
      p.push([a + 215, 258, 56, 'v', speedMul]);
      allCollectibles.push([a + 253, 168]);
    } else {
      // Twin moving/static dynamic gauntlet
      const speedMul = 1.2 + Math.min(0.5, k * 0.025);
      p.push([a + 155, 296, 36, 'h', speedMul], [a + 305, 214, 42, 'v', speedMul]);
      allCollectibles.push([a + 340, 146]);
    }

    // Denser, tougher enemy roster with guaranteed valid ground patrol spans
    n.push(clampPatrol(pMax - 30, pMin, pMax, (i + k) % 2));

    // Dynamic aerial / swooping whip threats starting right away in denser cadence
    if (i % 2 === 1 && (k >= 1 || i >= 3)) {
      n.push(clampPatrol(a + 220, a + 95, a + chunkW - 45, 2));
    }

    // Second ground/hopping guard for extra intensity on harder chunks
    if ((k >= 2 && i % 3 === 0) || (k >= 8 && i % 2 === 0)) {
      n.push(clampPatrol(pMin + 40, pMin, pMax, (i + k + 1) % 2));
    }

    // Extra mid-late Forbidden World bouncing nun/friar pack
    if (k >= 12 && i % 4 === 2) {
      n.push(clampPatrol(pMin + solidSpan * 0.5, pMin, pMax, 1));
    }
  }

  // Levels 11-20 always have exactly 12 distinct Forbidden collectibles spread across the longer course
  let l: [number, number][];
  if (isForbidden) {
    l = Array.from({ length: 12 }, (_, idx) => {
      const pick = Math.round((idx * (allCollectibles.length - 1)) / 11);
      return allCollectibles[pick];
    });
  } else {
    l = allCollectibles;
  }

  const arenaStart = 520 + N * chunkW;
  s.push([arenaStart, end]);

  // Add subtle boss-arena helper platforms on Levels 10 & 20 for dynamic vertical evasion
  if (k === 9 || k === 19) {
    p.push([arenaStart + 80, 275, 48, 'h', 1.1]);
    p.push([arenaStart + 250, 260, 44, 'v', 1.0]);
  }

  // Place midpoint checkpoint safely on solid ground near midpoint
  const midIdx = Math.floor(N / 2);
  const cpGround = s[Math.min(s.length - 2, midIdx + 1)];
  const cp = cpGround ? cpGround[0] + 34 : arenaStart - 400;

  // Extra checkpoint closer to the boss on Levels 10 & 20 (indices 9 & 19)
  const cp2 = k === 9 || k === 19 ? arenaStart + 24 : undefined;

  return {
    s,
    p,
    l,
    n,
    m,
    end,
    cp,
    cp2,
  };
});

export function getSolids(lv: number, tick: number): Solid[] {
  const d = LEVELS[lv];

  const evalOffset = (q: PlatformDef, t: number): { dx: number; dy: number } => {
    if (!q[2]) return { dx: 0, dy: 0 };
    const amp = q[2];
    const axis = q[3] === 'v' ? 'v' : 'h';
    const spd = q[4] || 1;
    const wave = Math.sin((t * spd) / 42) * amp;
    return axis === 'v' ? { dx: 0, dy: wave } : { dx: wave, dy: 0 };
  };

  return d.s
    .map((s) => ({ x: s[0], y: 380, w: s[1] - s[0], h: 70 }))
    .concat(
      d.p.map((q) => {
        const cur = evalOffset(q, tick);
        const nxt = evalOffset(q, tick + 1);
        const axis: 'h' | 'v' | undefined = q[2] ? (q[3] === 'v' ? 'v' : 'h') : undefined;
        return {
          x: q[0] + cur.dx,
          y: q[1] + cur.dy,
          w: 110,
          h: 20,
          dx: nxt.dx - cur.dx,
          dy: nxt.dy - cur.dy,
          axis,
        };
      })
    );
}

export function getEnemyAltitude(e: Enemy, tick: number): number {
  if (e.f === 3 || e.f === 4) {
    return e.jumpY || 0;
  }
  return e.f === 1
    ? Math.abs(Math.sin(e.x / 23)) * 52
    : e.f === 2
      ? 78 + Math.sin(tick / 17 + (e.phase || 0)) * 38
      : 0;
}

export function getEnemyHeight(e: Enemy): number {
  return e.f === 3 || e.f === 4 ? 70 : 42;
}
