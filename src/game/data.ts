export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 450;
export const STORAGE_KEY = 'caccia-lasagne';
export const BLUE_VASE_SRC = '/assets/blue-vase-exact.png';

export type GameState =
  | 'start'
  | 'intro'
  | 'play'
  | 'clear'
  | 'clue'
  | 'ending'
  | 'entra'
  | 'over'
  | 'win';

export type WorldId = 'kitchen' | 'forbidden' | 'broken';

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: boolean;
  f: number;
}

export interface FollowerState {
  x: number;
  y: number;
  f: number;
  g: boolean;
  moving: boolean;
  isVal: boolean;
}

export interface FriendClue {
  name: string;
  role: string;
  line: string;
  valLine: string;
  hair: string;
  suit: string;
  accent: string;
  glasses?: boolean;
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
  kind: 'cream' | 'bolt' | 'shock' | 'error';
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
  introWorld?: WorldId;
  endingWorld?: WorldId;
  leadChar?: 'joel' | 'val';
  activeClue?: FriendClue;
}

export const BROKEN_CLUES: Record<number, FriendClue> = {
  21: {
    name: 'Marco',
    role: 'Trading Analyst',
    line: 'Wait — I saw that altar boy near our server racks! Those aren’t prayer beads… that’s a hardware keylogger!',
    valLine: 'No wonder my charts went crazy when he ran past!',
    hair: '#4a3222',
    suit: '#233247',
    accent: '#38bdf8',
    glasses: true,
  },
  23: {
    name: 'Elena',
    role: 'Quant Developer',
    line: 'I traced your laptop’s broken SSD signal. It routed straight to a secret shell office owned by TOOPSTEEP!',
    valLine: 'TOOPSTEEP?! Our biggest rival firm is behind this?!',
    hair: '#8a3428',
    suit: '#1f2937',
    accent: '#22c55e',
  },
  25: {
    name: 'Luca',
    role: 'Floor Trader',
    line: 'No way he’s from the church! On the ticker camera I saw a glowing TOOPSTEEP badge hidden under his red robe!',
    valLine: 'So the altar boy disguise was just a cover!',
    hair: '#201e26',
    suit: '#2b2433',
    accent: '#f59e0b',
  },
  27: {
    name: 'Sofia',
    role: 'Cybersecurity Lead',
    line: 'He’s TOOPSTEEP’s top corporate spy! He’s waiting on the rooftop floor to upload Joel’s code — stop him, Joel!',
    valLine: 'We’ll be cheering from the balcony. Go get him, Joel!',
    hair: '#1f1924',
    suit: '#1b2b34',
    accent: '#f43f5e',
    glasses: true,
  },
};

export const FRASI: string[] = [
  'A note on the floor: “The chef took Val. She said cream in carbonara is a crime.”',
  'Witness: “Val yelled EGGS AND PECORINO! He reached for the cream.”',
  'Val’s text: “Locked in his kitchen. It smells of cream. Send help.”',
  'The chef: “A splash of panna never hurt anyone!” Val begs to differ.',
  'Val threw the cream away. He bought twelve more cartons.',
  'Rome has been informed. Rome is furious.',
  'Val whispers: “Save me, and I’ll make you a real carbonara.”',
  'The chef is now adding cream to amatriciana. Hurry!',
  'Next stop: his kitchen. Hit him three times — watch his leap slam!',
  'Free at last! Joel & Val’s embrace shook the pantry… but the convent watched.',
  'The convent took Val: “Public displays of desire are a sin!” Val winked: “Then punish me later.”',
  'Sister Agnes: “Confess your sins!” Val texted: “I’d rather commit a few more with Joel first.”',
  'The Bishop declared Val “dangerously seductive.” She took it as a compliment.',
  'Val: “They made me kneel and pray. I thought of you, Joel, the whole time. It helped.”',
  'Val: “The friar burned my wine. I hid one bottle in my cell. Guess what else I hid.”',
  'Val: “No wine, no kissing, no fun. These nuns ban everything I love. Smuggle it all in.”',
  'Val: “The Mother Superior says desire leads to damnation. I asked her to show me the way down.”',
  'Val: “They confiscated my blue vase AND my handcuffs. Tonight you get the blushing version.”',
  'Val: “One last door between us, Joel. Beat the Cardinal — three hits to set me free!”',
  'Joel saved Val… but an altar boy snatched Joel’s laptop and shattered it! Broken World awaits.',
  'Val: “Got the first CPU chips! Let’s hand the lead to Joel for the next floor.”',
  'Marco spotted the altar boy near the servers… that wasn’t a rosary, it was a keylogger!',
  'Val: “Whoa, trading bots everywhere! This whole building runs on stolen algorithms.”',
  'Elena traced the shattered PC signal straight to TOOPSTEEP’s downtown shell office!',
  'Val: “Stay close, Joel — keep grabbing every RAM stick and circuit board!”',
  'Luca caught a glowing TOOPSTEEP badge under that altar boy’s robe on the ticker cams!',
  'Val: “Only a couple floors left before we confront that sneaky spy!”',
  'Sofia locked in the rooftop coordinates. Joel, Val, and the whole team are ready!',
  'Val: “You’ve got this, Joel! Me and the crew will cheer from the balcony — take him down!”',
];

/**
 * Generates 30 dynamic levels across 3 worlds:
 * - Kitchen World (1-10, indices 0-9)
 * - Forbidden World (11-20, indices 10-19)
 * - Broken World (21-30, indices 20-29) — Joel & Val tag-team, finance/tech theme!
 * Player flat jump reach: ~183px (vx=4.35, vy=-11.8, grav=0.56).
 * Max gap is strictly capped at 142px so every single jump is tough yet fair.
 */
export const LEVELS: LevelDef[] = Array.from({ length: 30 }, (_, k) => {
  const isForbidden = k >= 10 && k < 20;
  const isBroken = k >= 20;
  // Longer courses across every world!
  const N = isBroken
    ? 17 + Math.floor((k - 20) * 0.45)
    : isForbidden
      ? 18 + Math.floor((k - 10) * 0.45)
      : 14 + Math.floor(k * 0.45);
  const chunkW = 460;
  const g = Math.min(126, 78 + Math.min(k, 19) * 2.4);
  const bossArenaW = k === 29 ? 580 : k === 9 || k === 19 ? 540 : 380;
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
      // Smooth horizontal moving lift
      const speedMul = 0.92 + Math.min(0.4, k * 0.018);
      p.push([a + 210, 282, 74, 'h', speedMul]);
      allCollectibles.push([a + 248, 200]);
    } else if (t === 6) {
      // Smooth vertical elevator lift
      const speedMul = 0.88 + Math.min(0.38, k * 0.018);
      p.push([a + 215, 258, 56, 'v', speedMul]);
      allCollectibles.push([a + 253, 168]);
    } else {
      // Twin moving/static gauntlet
      const speedMul = 0.92 + Math.min(0.35, k * 0.016);
      p.push([a + 155, 296, 36, 'h', speedMul], [a + 305, 214, 42, 'v', speedMul]);
      allCollectibles.push([a + 340, 146]);
    }

    // Strictly cap enemies at MAX 2 per platform chunk (NEVER 3 on a single platform!)
    let chunkEnemies = 0;
    const baseGroundKind = isBroken ? 5 + ((i + k) % 2) : (i + k) % 2;
    const flyKind = isBroken ? 7 : 2;

    // Leave occasional calm breather chunks on earlier levels
    const hasGroundEnemy = !(i === 0 && k < 5) && (i % 3 !== 2 || k >= 6);
    if (hasGroundEnemy) {
      n.push(clampPatrol(pMax - 30, pMin, pMax, baseGroundKind));
      chunkEnemies++;
    }

    // Optional aerial threat (at most 1, and only if chunk still has room)
    if (chunkEnemies < 2 && i % 2 === 1 && (k >= 1 || i >= 3)) {
      n.push(clampPatrol(a + 220, a + 95, a + chunkW - 45, flyKind));
      chunkEnemies++;
    }

    // Occasional second ground guard ONLY if there is NO aerial enemy (keeps max strictly <= 2)
    if (chunkEnemies < 2 && ((k >= 4 && i % 3 === 0) || (k >= 12 && i % 4 === 0))) {
      const altKind = isBroken ? 5 + ((i + k + 1) % 2) : (i + k + 1) % 2;
      n.push(clampPatrol(pMin + 40, pMin, pMax, altKind));
      chunkEnemies++;
    }
  }

  // Forbidden (11-20) & Broken (21-30) always have 12 distinct collectibles spread across the course
  let l: [number, number][];
  if (isForbidden || isBroken) {
    l = Array.from({ length: 12 }, (_, idx) => {
      const pick = Math.round((idx * (allCollectibles.length - 1)) / 11);
      return allCollectibles[pick];
    });
  } else {
    l = allCollectibles;
  }

  const arenaStart = 520 + N * chunkW;
  s.push([arenaStart, end]);

  // Boss-arena helper platforms on Levels 10, 20 & 30 for dynamic vertical evasion
  if (k === 9 || k === 19 || k === 29) {
    p.push([arenaStart + 80, 275, 48, 'h', 1.1]);
    p.push([arenaStart + 250, 260, 44, 'v', 1.0]);
  }

  // Place midpoint checkpoint safely on solid ground near midpoint
  const midIdx = Math.floor(N / 2);
  const cpGround = s[Math.min(s.length - 2, midIdx + 1)];
  const cp = cpGround ? cpGround[0] + 34 : arenaStart - 400;

  // Extra checkpoint closer to the boss on Levels 10, 20 & 30 (indices 9, 19 & 29)
  const cp2 = k === 9 || k === 19 || k === 29 ? arenaStart + 24 : undefined;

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
  if (e.f === 3 || e.f === 4 || e.f === 8) {
    return e.jumpY || 0;
  }
  if (e.f === 1 || e.f === 6) {
    return Math.abs(Math.sin(e.x / 23)) * (e.f === 6 ? 46 : 52);
  }
  if (e.f === 2 || e.f === 7) {
    return 78 + Math.sin(tick / 17 + (e.phase || 0)) * 38;
  }
  return 0;
}

export function getEnemyHeight(e: Enemy): number {
  return e.f === 3 || e.f === 4 || e.f === 8 ? 72 : 42;
}
