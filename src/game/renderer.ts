import {
  BLUE_VASE_SRC,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  Collectible,
  Enemy,
  FRASI,
  FloatingText,
  FollowerState,
  FriendClue,
  GameState,
  LEVELS,
  Particle,
  Player,
  PlayerShot,
  Shot,
  WorldId,
  getEnemyAltitude,
  getEnemyHeight,
  getSolids,
} from './data';

export interface RenderContextState {
  state: GameState;
  lv: number;
  lives: number;
  check: boolean;
  check2?: boolean;
  player: Player;
  enemies: Enemy[];
  collectibles: Collectible[];
  got: number;
  cam: number;
  safe: number;
  wait: number;
  dur: number;
  tick: number;
  shots: Shot[];
  playerShots: PlayerShot[];
  ammo: number;
  maxAmmo: number;
  levelDeaths: number;
  wineShield: boolean;
  hasDoubleJump: boolean;
  particles: Particle[];
  floatingTexts: FloatingText[];
  isFreed: boolean;
  isFinale: boolean;
  introWorld?: WorldId;
  introTime: number;
  endingWorld?: WorldId;
  endingTime: number;
  leadChar?: 'joel' | 'val';
  follower?: FollowerState | null;
  activeClue?: FriendClue;
  clueTime?: number;
}

export class GameRenderer {
  private blueVaseImg: HTMLImageElement;
  private blueVaseLoaded = false;
  private stonePattern: CanvasPattern | null = null;
  private kitchenWallCache: HTMLCanvasElement | null = null;
  private conventWallCache: HTMLCanvasElement | null = null;
  private brokenWallCache: HTMLCanvasElement | null = null;
  private dustMotes: { x: number; y: number; r: number; s: number; p: number }[];

  constructor() {
    this.blueVaseImg = new Image();
    this.blueVaseImg.decoding = 'async';
    this.blueVaseImg.onload = () => {
      this.blueVaseLoaded = true;
    };
    this.blueVaseImg.src = BLUE_VASE_SRC;

    this.dustMotes = Array.from({ length: 26 }, (_, i) => ({
      x: (i * 97) % 800,
      y: 40 + ((i * 61) % 330),
      r: 1 + (i % 3) * 0.55,
      s: 0.15 + (i % 4) * 0.08,
      p: i * 1.13,
    }));
  }

  private ensureStonePattern(ctx: CanvasRenderingContext2D): void {
    if (this.stonePattern) return;
    const off = document.createElement('canvas');
    off.width = 96;
    off.height = 96;
    const o = off.getContext('2d');
    if (!o) return;
    o.clearRect(0, 0, 96, 96);
    for (let i = 0; i < 420; i++) {
      const gx = (i * 37) % 96;
      const gy = (i * 53 + Math.floor(i / 3) * 7) % 96;
      const light = i % 2 === 0;
      o.fillStyle = light ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)';
      o.fillRect(gx, gy, (i % 3) + 1, 1);
    }
    this.stonePattern = ctx.createPattern(off, 'repeat');
  }

  private getKitchenWallCache(): HTMLCanvasElement {
    if (this.kitchenWallCache) return this.kitchenWallCache;
    const off = document.createElement('canvas');
    off.width = 960;
    off.height = 450;
    const c = off.getContext('2d');
    if (!c) return off;

    const wallGrad = c.createLinearGradient(0, 0, 0, 380);
    wallGrad.addColorStop(0, '#f0dec0');
    wallGrad.addColorStop(0.65, '#f6ebd5');
    wallGrad.addColorStop(1, '#e6d1b0');
    c.fillStyle = wallGrad;
    c.fillRect(0, 0, 960, 450);

    if (this.stonePattern) {
      c.fillStyle = this.stonePattern;
      c.fillRect(0, 0, 960, 380);
    }

    // Glazed ceramic subway backsplash tiles (seamless 140px period -> 960px repeats? No, keep tiles on exact 60/120 grid for seamless wrap)
    const tileW = 60;
    for (let r = 0; r < 4; r++) {
      const rowY = 278 + r * 26;
      const offset = (r % 2) * (tileW / 2);
      for (let col = -1; col < 17; col++) {
        const tx = col * tileW - offset;
        const tileGrad = c.createLinearGradient(tx, rowY, tx, rowY + 24);
        if (r % 2 === 0) {
          tileGrad.addColorStop(0, '#eaf4fa');
          tileGrad.addColorStop(1, '#cfe4f0');
        } else {
          tileGrad.addColorStop(0, '#c6dfee');
          tileGrad.addColorStop(1, '#a9cbe0');
        }
        c.fillStyle = tileGrad;
        c.fillRect(tx, rowY, tileW - 3, 23);
        c.fillStyle = 'rgba(255,255,255,0.45)';
        c.fillRect(tx + 2, rowY + 1, tileW - 7, 2);
        c.fillStyle = 'rgba(70,95,115,0.18)';
        c.fillRect(tx, rowY + 22, tileW - 3, 1.5);
      }
    }

    // Sunlit windows (3 across 960px = exact 320px repeat)
    for (let i = 0; i < 3; i++) {
      const wx = i * 320 + 60;
      const beamGrad = c.createLinearGradient(wx + 50, 80, wx + 180, 380);
      beamGrad.addColorStop(0, 'rgba(255, 240, 185, 0.24)');
      beamGrad.addColorStop(1, 'rgba(255, 240, 185, 0)');
      c.fillStyle = beamGrad;
      c.beginPath();
      c.moveTo(wx, 78);
      c.lineTo(wx + 102, 78);
      c.lineTo(wx + 230, 380);
      c.lineTo(wx + 60, 380);
      c.closePath();
      c.fill();

      c.fillStyle = 'rgba(80, 48, 20, 0.25)';
      c.fillRect(wx - 6, 72, 120, 124);

      const frameGrad = c.createLinearGradient(wx - 8, 70, wx + 108, 190);
      frameGrad.addColorStop(0, '#9a6635');
      frameGrad.addColorStop(0.5, '#7c4e24');
      frameGrad.addColorStop(1, '#643d1a');
      c.fillStyle = frameGrad;
      c.fillRect(wx - 8, 68, 116, 124);

      const skyGrad = c.createLinearGradient(wx, 76, wx, 182);
      skyGrad.addColorStop(0, '#6db6e2');
      skyGrad.addColorStop(0.6, '#b5e2f7');
      skyGrad.addColorStop(1, '#fef0c8');
      c.fillStyle = skyGrad;
      c.fillRect(wx, 76, 100, 106);

      const sunGrad = c.createRadialGradient(wx + 70, 102, 4, wx + 70, 102, 30);
      sunGrad.addColorStop(0, '#fff7cc');
      sunGrad.addColorStop(0.45, '#ffd452');
      sunGrad.addColorStop(1, 'rgba(255,212,82,0)');
      c.fillStyle = sunGrad;
      c.beginPath();
      c.arc(wx + 70, 102, 30, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = 'rgba(255,255,255,0.68)';
      c.beginPath();
      c.arc(wx + 24, 134, 13, 0, Math.PI * 2);
      c.arc(wx + 38, 130, 15, 0, Math.PI * 2);
      c.arc(wx + 54, 136, 11, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = '#7c4e24';
      c.fillRect(wx + 46, 76, 8, 106);
      c.fillRect(wx, 126, 100, 7);
      c.fillStyle = '#b4824d';
      c.fillRect(wx - 12, 186, 124, 8);
    }

    // Paneled oak cabinets
    for (let i = 0; i < 3; i++) {
      const cx = i * 320 + 188;
      c.fillStyle = 'rgba(70, 42, 18, 0.22)';
      c.fillRect(cx + 4, 62, 128, 92);
      const cabGrad = c.createLinearGradient(cx, 58, cx, 150);
      cabGrad.addColorStop(0, '#ab773c');
      cabGrad.addColorStop(1, '#7d5022');
      c.fillStyle = cabGrad;
      c.fillRect(cx, 58, 128, 92);
      c.fillStyle = '#633c18';
      c.fillRect(cx - 4, 54, 136, 9);
      c.fillStyle = '#bc894d';
      c.fillRect(cx - 2, 54, 132, 2);

      for (const dx of [cx + 7, cx + 67]) {
        c.fillStyle = '#8d5d2b';
        c.fillRect(dx, 69, 54, 72);
        c.strokeStyle = '#5e3916';
        c.lineWidth = 2;
        c.strokeRect(dx, 69, 54, 72);
      }
      for (const kx of [cx + 53, cx + 75]) {
        c.fillStyle = '#e5b83b';
        c.beginPath();
        c.arc(kx, 109, 4, 0, Math.PI * 2);
        c.fill();
      }
    }

    this.kitchenWallCache = off;
    return off;
  }

  private getConventWallCache(): HTMLCanvasElement {
    if (this.conventWallCache) return this.conventWallCache;
    const off = document.createElement('canvas');
    off.width = 900;
    off.height = 450;
    const c = off.getContext('2d');
    if (!c) return off;

    const bgGrad = c.createLinearGradient(0, 0, 0, 450);
    bgGrad.addColorStop(0, '#1c1824');
    bgGrad.addColorStop(0.55, '#251f30');
    bgGrad.addColorStop(1, '#18131f');
    c.fillStyle = bgGrad;
    c.fillRect(0, 0, 900, 450);

    // Ashlar masonry blocks (90px wide = exact 10 blocks across 900px for seamless scroll!)
    const bw = 90;
    for (let r = 0; r < 7; r++) {
      const by = r * 58;
      const offset = (r % 2) * (bw / 2);
      for (let col = -1; col < 12; col++) {
        const bx = col * bw - offset;
        const shade = ((r * 7 + col * 13) & 3) * 4;
        c.fillStyle = `rgb(${54 + shade}, ${44 + shade}, ${64 + shade})`;
        c.fillRect(bx + 2, by + 2, bw - 4, 53);
        c.fillStyle = 'rgba(255,245,255,0.06)';
        c.fillRect(bx + 2, by + 2, bw - 4, 2);
        c.fillStyle = 'rgba(10,6,16,0.38)';
        c.fillRect(bx + 2, by + 53, bw - 4, 2.5);
      }
    }

    if (this.stonePattern) {
      c.fillStyle = this.stonePattern;
      c.fillRect(0, 0, 900, 450);
    }

    // Subtle stone pilasters every 300px
    for (let i = 0; i < 3; i++) {
      const ax = i * 300 + 28;
      c.fillStyle = 'rgba(15, 11, 22, 0.44)';
      c.fillRect(ax - 12, 0, 24, 380);
      c.fillStyle = 'rgba(120, 102, 138, 0.09)';
      c.fillRect(ax - 12, 0, 3, 380);
    }

    // Gothic stained-glass lancet windows (3 across 900px = seamless 300px repeat)
    const panes = ['#d0253a', '#f2be38', '#2459c7', '#2b8a44', '#de7226', '#7658cc'];
    for (let i = 0; i < 3; i++) {
      const wx = i * 300 + 135;

      const shaft = c.createLinearGradient(wx + 35, 70, wx + 130, 380);
      shaft.addColorStop(0, i % 2 === 0 ? 'rgba(65,120,235,0.17)' : 'rgba(240,185,80,0.14)');
      shaft.addColorStop(1, 'rgba(65,120,235,0)');
      c.fillStyle = shaft;
      c.beginPath();
      c.moveTo(wx, 92);
      c.lineTo(wx + 74, 92);
      c.lineTo(wx + 190, 380);
      c.lineTo(wx + 24, 380);
      c.closePath();
      c.fill();

      c.fillStyle = '#120d1b';
      c.beginPath();
      c.moveTo(wx - 6, 206);
      c.lineTo(wx - 6, 90);
      c.quadraticCurveTo(wx + 37, 26, wx + 80, 90);
      c.lineTo(wx + 80, 206);
      c.closePath();
      c.fill();

      c.save();
      c.beginPath();
      c.moveTo(wx + 2, 198);
      c.lineTo(wx + 2, 92);
      c.quadraticCurveTo(wx + 37, 38, wx + 72, 92);
      c.lineTo(wx + 72, 198);
      c.closePath();
      c.clip();

      for (let r = 0; r < 3; r++) {
        for (let col = 0; col < 2; col++) {
          const pc = panes[(i * 2 + r * 2 + col) % panes.length];
          const px2 = wx + col * 36;
          const py2 = 48 + r * 52;
          const g = c.createLinearGradient(px2, py2, px2 + 34, py2 + 50);
          g.addColorStop(0, pc);
          g.addColorStop(1, '#1d1629');
          c.fillStyle = g;
          c.globalAlpha = 0.85;
          c.fillRect(px2, py2, 36, 52);
        }
      }
      c.globalAlpha = 1;
      c.restore();

      c.strokeStyle = '#33293e';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(wx + 2, 198);
      c.lineTo(wx + 2, 92);
      c.quadraticCurveTo(wx + 37, 38, wx + 72, 92);
      c.lineTo(wx + 72, 198);
      c.closePath();
      c.stroke();
      c.beginPath();
      c.moveTo(wx + 37, 50);
      c.lineTo(wx + 37, 198);
      c.moveTo(wx + 2, 146);
      c.lineTo(wx + 72, 146);
      c.moveTo(wx + 2, 100);
      c.lineTo(wx + 72, 100);
      c.stroke();

      c.fillStyle = '#4f435b';
      c.fillRect(wx - 10, 198, 94, 8);
    }

    this.conventWallCache = off;
    return off;
  }

  public draw(ctx: CanvasRenderingContext2D, view: RenderContextState): void {
    this.ensureStonePattern(ctx);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (view.state === 'intro') {
      this.drawIntroCutscene(ctx, view);
      return;
    }

    if (view.state === 'clue') {
      this.drawClueCutscene(ctx, view);
      return;
    }

    if (view.state === 'ending') {
      this.drawEndingCutscene(ctx, view);
      return;
    }

    const isBroken = view.lv >= 20;
    const isConvent = view.lv > 9 && view.lv < 20;

    // 1. Background & architecture (ALWAYS in full vibrant color — no grayscale anywhere!)
    const parallax = (view.cam || 0) * 0.3;
    if (isBroken) {
      this.drawBrokenBackdrop(ctx, parallax, view.tick);
    } else if (isConvent) {
      this.drawConventBackdrop(ctx, parallax, view.tick);
    } else {
      this.drawKitchenBackdrop(ctx, parallax, view.tick);
    }

    // Floating dust motes / sunlit kitchen specks / cyber particles
    this.drawAmbientMotes(ctx, isConvent, view.tick, isBroken);

    if (view.state !== 'start') {
      const d = LEVELS[view.lv];
      const E = d.end;
      const ok = view.got >= view.collectibles.length && view.isFreed;

      ctx.save();
      ctx.translate(-view.cam, 0);

      // Level 30 boss-arena cheering balcony with Val + all 4 friends cheering Joel on!
      if (view.lv === 29) {
        this.drawCheeringBalcony(ctx, E - 360, view.tick, true);
      }

      // Ground & platforms
      getSolids(view.lv, view.tick).forEach((s, idx) => {
        this.drawSolid(ctx, s.x, s.y, s.w, s.h, s.axis, isConvent, idx, isBroken);
      });

      // Bounce springs
      for (const m of d.m) {
        this.drawSpring(ctx, m, isConvent || isBroken);
      }

      // Checkpoint flags (midpoint + boss-arena checkpoint on levels 10, 20 & 30)
      this.drawCheckpoint(ctx, d.cp, view.check, view.tick);
      if (d.cp2) {
        this.drawCheckpoint(ctx, d.cp2, Boolean(view.check2), view.tick, true);
      }

      // Enemies
      for (const e of view.enemies) {
        if (!e.dead) {
          this.drawEnemy(ctx, e, view.lv, view.tick);
        }
      }

      // Enemy shots
      for (const s of view.shots) {
        this.drawShot(ctx, s, isConvent, isBroken);
      }

      // Player projectiles
      for (const ps of view.playerShots) {
        this.drawPlayerShot(ctx, ps);
      }

      // Portal when unlocked
      if (ok) {
        this.drawPortal(ctx, E - 80);
      }

      // Hostage Val (worlds 1 & 2) & duo hero/companion (world 3)
      ctx.save();
      if (view.state === 'entra') {
        const k = Math.max(0.1, view.wait / 50);
        ctx.translate(E - 80, 350);
        ctx.scale(k, k);
        ctx.translate(80 - E, -350);
      }
      if (view.state !== 'clear' && view.state !== 'win') {
        if (view.isFinale && !isBroken) {
          this.drawWoman(
            ctx,
            view.state === 'entra' ? view.player.x + 28 : E - 138,
            view
          );
        }

        // Draw companion slightly behind the leader in Broken World (21-30)
        // On Level 30 finale boss arena, Val cheers from the balcony instead!
        const valOnBalcony = view.lv === 29 && view.player.x > E - 640;
        if (isBroken && view.follower && !valOnBalcony) {
          ctx.save();
          ctx.globalAlpha = 0.94;
          const fp: Player = {
            x: view.follower.x,
            y: view.follower.y,
            vx: view.follower.moving ? view.follower.f * 3 : 0,
            vy: 0,
            g: view.follower.g,
            f: view.follower.f,
          };
          if (view.follower.isVal) {
            this.drawValHero(ctx, fp, view.tick);
          } else {
            this.drawHero(ctx, fp);
          }
          ctx.restore();
        }

        if (!(view.safe % 12 > 6)) {
          if (isBroken && view.leadChar === 'val') {
            this.drawValHero(ctx, view.player, view.tick);
          } else {
            this.drawHero(ctx, view.player);
          }
        }
        if (view.state === 'play' && view.wineShield) {
          this.drawWineShield(ctx, view.player, view.tick);
        }
        if (view.state === 'entra' && view.isFinale && !isBroken) {
          ctx.fillStyle = '#f2bd93';
          ctx.fillRect(view.player.x + 19, view.player.y + 34, 12, 5);
        }
      }
      ctx.restore();
      ctx.restore();
    }

    // 2. Collectibles & Particles rendered crisply in full color
    if (view.state !== 'start') {
      ctx.save();
      ctx.translate(-view.cam, 0);

      view.collectibles.forEach((item, i) => {
        if (!item.got) {
          const bob = Math.sin(view.tick / 15 + i * 1.1) * 3.2;
          this.drawCollectible(ctx, item.x, item.y + bob, i, view.lv, view.tick);
        }
      });

      this.drawParticles(ctx, view.particles);
      this.drawFloatingTexts(ctx, view.floatingTexts);
      ctx.restore();

      // Subtle atmospheric vignette for cinematic depth
      this.drawVignette(ctx, isConvent, isBroken);

      // HUD scrim and crisp typography
      this.drawHud(ctx, view);
    } else {
      this.drawStartOverlay(ctx, view.lv, view.tick);
    }

    if (view.state === 'clear') {
      this.drawClearOverlay(ctx, view.lv, view.wait);
    } else if (view.state === 'over') {
      this.drawGameOverOverlay(ctx, view.lv);
    } else if (view.state === 'win') {
      this.drawWinOverlay(ctx, view.endingWorld || 'broken');
    }
  }

  private drawVignette(ctx: CanvasRenderingContext2D, isConvent: boolean, isBroken = false): void {
    const grad = ctx.createRadialGradient(400, 225, 220, 400, 225, 520);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(
      1,
      isBroken
        ? 'rgba(4,12,24,0.44)'
        : isConvent
          ? 'rgba(10,6,18,0.46)'
          : 'rgba(30,18,10,0.22)'
    );
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  private drawAmbientMotes(
    ctx: CanvasRenderingContext2D,
    isConvent: boolean,
    tick: number,
    isBroken = false
  ): void {
    ctx.save();
    for (const m of this.dustMotes) {
      const mx = (m.x + tick * m.s * 0.45) % CANVAS_WIDTH;
      const my = m.y + Math.sin(tick * 0.025 + m.p) * 8;
      const alpha = (isBroken ? 0.34 : isConvent ? 0.24 : 0.32) * (0.5 + 0.5 * Math.sin(tick * 0.04 + m.p));
      ctx.fillStyle = isBroken
        ? m.p % 2 < 1
          ? `rgba(56, 189, 248, ${alpha.toFixed(3)})`
          : `rgba(34, 197, 94, ${alpha.toFixed(3)})`
        : isConvent
          ? `rgba(255, 220, 155, ${alpha.toFixed(3)})`
          : `rgba(255, 248, 220, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawKitchenBackdrop(ctx: CanvasRenderingContext2D, px: number, tick: number): void {
    const cache = this.getKitchenWallCache();
    const ox = -(px % 960);
    ctx.drawImage(cache, ox, 0);
    ctx.drawImage(cache, ox + 960, 0);

    // Lightweight animated hanging copper pans with seamless modular wrapping (zero edge popping)
    for (let i = 0; i < 4; i++) {
      const hx = ((i * 240 - (px % 960) + 960) % 960) - 80;
      const sway = Math.sin(tick * 0.02 + i * 1.7) * 1.5;
      ctx.strokeStyle = '#4c433c';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(hx, 0);
      ctx.lineTo(hx + sway, 40);
      ctx.stroke();

      ctx.fillStyle = '#b96532';
      ctx.beginPath();
      ctx.arc(hx + sway, 58, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2be91';
      ctx.beginPath();
      ctx.arc(hx + sway - 6, 51, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#3f3935';
      ctx.beginPath();
      ctx.arc(hx + sway, 58, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawConventBackdrop(ctx: CanvasRenderingContext2D, px: number, tick: number): void {
    const cache = this.getConventWallCache();
    const ox = -(px % 900);
    ctx.drawImage(cache, ox, 0);
    ctx.drawImage(cache, ox + 900, 0);

    // Animated wall sconces with seamless modular wrapping & flickering candle glow
    for (let i = 0; i < 4; i++) {
      const tx = ((i * 225 - (px % 900) + 900) % 900) - 50;
      const flicker = Math.sin(tick * 0.24 + i * 2.1) * 2 + Math.cos(tick * 0.13 + i) * 1.2;

      ctx.fillStyle = 'rgba(255, 165, 65, 0.16)';
      ctx.beginPath();
      ctx.arc(tx, 132, 54 + flicker * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 200, 100, 0.22)';
      ctx.beginPath();
      ctx.arc(tx, 132, 26 + flicker, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#241f27';
      ctx.fillRect(tx - 6, 142, 12, 5);
      ctx.fillStyle = '#523b26';
      ctx.fillRect(tx - 4, 144, 8, 36);

      ctx.fillStyle = '#ff7b1c';
      ctx.beginPath();
      ctx.moveTo(tx - 8, 141);
      ctx.quadraticCurveTo(tx + flicker * 0.6, 114, tx + 8, 141);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffd254';
      ctx.beginPath();
      ctx.moveTo(tx - 4.5, 141);
      ctx.quadraticCurveTo(tx + flicker * 0.4, 124, tx + 4.5, 141);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fff9d6';
      ctx.beginPath();
      ctx.arc(tx, 137, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private getBrokenWallCache(): HTMLCanvasElement {
    if (this.brokenWallCache) return this.brokenWallCache;
    const c = document.createElement('canvas');
    c.width = 960;
    c.height = CANVAS_HEIGHT;
    const g = c.getContext('2d');
    if (g) {
      // Rich cyber-trading floor navy/indigo sky
      const sky = g.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      sky.addColorStop(0, '#071326');
      sky.addColorStop(0.55, '#0d223d');
      sky.addColorStop(1, '#09182c');
      g.fillStyle = sky;
      g.fillRect(0, 0, 960, CANVAS_HEIGHT);

      // Subtle glowing terminal grid
      g.strokeStyle = 'rgba(56, 189, 248, 0.11)';
      g.lineWidth = 1;
      for (let x = 0; x <= 960; x += 48) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, CANVAS_HEIGHT);
        g.stroke();
      }
      for (let y = 0; y <= CANVAS_HEIGHT; y += 45) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(960, y);
        g.stroke();
      }

      // Stylized financial district towers & server racks
      const towers = [
        [20, 165, 92],
        [135, 118, 108],
        [270, 195, 86],
        [385, 105, 116],
        [530, 152, 98],
        [660, 128, 112],
        [800, 175, 104],
      ];
      for (const [tx, ty, tw] of towers) {
        const bg = g.createLinearGradient(tx, ty, tx, 385);
        bg.addColorStop(0, '#10294a');
        bg.addColorStop(1, '#081529');
        g.fillStyle = bg;
        g.fillRect(tx, ty, tw, 385 - ty);
        g.strokeStyle = 'rgba(56, 189, 248, 0.22)';
        g.strokeRect(tx, ty, tw, 385 - ty);

        // Glowing server LEDs / lit trading-office windows
        for (let wy = ty + 16; wy < 360; wy += 20) {
          for (let wx = tx + 10; wx < tx + tw - 12; wx += 18) {
            const on = (wx * 7 + wy * 3) % 5 !== 0;
            if (!on) continue;
            g.fillStyle =
              (wx + wy) % 7 === 0
                ? 'rgba(34, 197, 94, 0.45)'
                : (wx + wy) % 11 === 0
                  ? 'rgba(244, 63, 94, 0.4)'
                  : 'rgba(125, 211, 252, 0.26)';
            g.fillRect(wx, wy, 9, 5);
          }
        }
      }

      // Giant wall-mounted trading chart candlestick backdrop
      const candles: [number, number, number, boolean][] = [
        [80, 210, 46, true],
        [120, 190, 62, true],
        [160, 224, 42, false],
        [200, 198, 55, true],
        [240, 172, 68, true],
        [280, 215, 58, false],
        [320, 240, 40, false],
        [360, 185, 74, true],
        [400, 160, 56, true],
        [440, 182, 48, false],
        [480, 148, 66, true],
        [520, 170, 52, true],
        [560, 204, 44, false],
        [600, 162, 60, true],
        [640, 196, 54, false],
        [680, 144, 70, true],
        [720, 176, 48, true],
        [760, 212, 50, false],
        [800, 168, 62, true],
        [840, 148, 58, true],
        [880, 192, 46, false],
        [920, 158, 62, true],
      ];
      for (const [cx, cy, ch, bull] of candles) {
        g.strokeStyle = bull ? 'rgba(34, 197, 94, 0.55)' : 'rgba(244, 63, 94, 0.55)';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(cx, cy - 16);
        g.lineTo(cx, cy + ch + 16);
        g.stroke();
        g.fillStyle = bull ? 'rgba(34, 197, 94, 0.36)' : 'rgba(244, 63, 94, 0.36)';
        g.fillRect(cx - 8, cy, 16, ch);
      }

      // Glowing circuit line trace near lower wall
      g.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(0, 326);
      for (let x = 0; x <= 960; x += 60) {
        g.lineTo(x + 20, 326);
        g.lineTo(x + 34, x % 120 === 0 ? 302 : 344);
        g.lineTo(x + 60, x % 120 === 0 ? 302 : 344);
      }
      g.stroke();

      // Trend curve overlay
      g.strokeStyle = 'rgba(52, 211, 153, 0.72)';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(0, 270);
      for (let x = 0; x <= 960; x += 80) {
        const y = 215 + Math.sin(x * 0.015) * 48 - (x / 960) * 42;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    this.brokenWallCache = c;
    return c;
  }

  private drawBrokenBackdrop(ctx: CanvasRenderingContext2D, px: number, tick: number): void {
    const cache = this.getBrokenWallCache();
    const ox = -(px % 960);
    ctx.drawImage(cache, ox, 0);
    if (ox + 960 < CANVAS_WIDTH) {
      ctx.drawImage(cache, ox + 960, 0);
    }

    // Live scrolling stock ticker ribbon along top-ish horizon
    const tickerY = 92;
    ctx.fillStyle = 'rgba(6, 18, 36, 0.78)';
    ctx.fillRect(0, tickerY, CANVAS_WIDTH, 22);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.fillRect(0, tickerY, CANVAS_WIDTH, 1.5);
    ctx.fillRect(0, tickerY + 21, CANVAS_WIDTH, 1.5);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, tickerY, CANVAS_WIDTH, 22);
    ctx.clip();
    ctx.font = '700 11px "Plus Jakarta Sans", monospace';
    ctx.textAlign = 'left';
    const items = [
      { t: 'TOOPSTEEP ▼ -12.4%', c: '#fb7185' },
      { t: 'JOEL+VAL ▲ +99.9%', c: '#4ade80' },
      { t: 'CPU ▲ +4.2%', c: '#38bdf8' },
      { t: 'RAM ▲ +7.1%', c: '#4ade80' },
      { t: 'SPY ALERT !', c: '#facc15' },
      { t: 'CARBONARA ▲ +8.8%', c: '#fde047' },
    ];
    const loopW = items.length * 165;
    const shift = (tick * 1.15) % loopW;
    for (let rep = -1; rep <= 1; rep++) {
      items.forEach((it, idx) => {
        const x = rep * loopW + idx * 165 - shift;
        ctx.fillStyle = it.c;
        ctx.fillText(it.t, x + 12, tickerY + 15);
      });
    }
    ctx.restore();
  }

  private drawCheeringBalcony(
    ctx: CanvasRenderingContext2D,
    centerX: number,
    tick: number,
    active: boolean
  ): void {
    const bx = centerX - 150;
    const bw = 300;
    const floorY = 178;

    // Support pillars down to floor behind arena
    ctx.fillStyle = 'rgba(14, 30, 52, 0.72)';
    ctx.fillRect(bx + 12, floorY, 12, 202);
    ctx.fillRect(bx + bw - 24, floorY, 12, 202);

    // Balcony glowing glass deck
    const deck = ctx.createLinearGradient(bx, floorY, bx, floorY + 16);
    deck.addColorStop(0, '#38bdf8');
    deck.addColorStop(1, '#0f2947');
    ctx.fillStyle = deck;
    ctx.fillRect(bx, floorY, bw, 16);

    // Railing
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.75)';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, floorY - 22, bw, 22);

    // Val + 4 Friends (Marco, Elena, Luca, Sofia) cheering Joel on!
    const crew: { x: number; isVal?: boolean; hair: string; suit: string; accent: string; sign?: string; glasses?: boolean }[] = [
      { x: bx + 42, hair: '#4a3222', suit: '#233247', accent: '#38bdf8', glasses: true, sign: 'GO!' },
      { x: bx + 98, hair: '#8a3428', suit: '#1f2937', accent: '#22c55e' },
      { x: bx + 150, isVal: true, hair: '#caa154', suit: '#ec3b7a', accent: '#ff99bb', sign: 'GO JOEL!' },
      { x: bx + 202, hair: '#201e26', suit: '#2b2433', accent: '#f59e0b' },
      { x: bx + 256, hair: '#1f1924', suit: '#1b2b34', accent: '#f43f5e', glasses: true, sign: 'WIN!' },
    ];

    crew.forEach((c, i) => {
      const hop = active ? Math.abs(Math.sin(tick * 0.14 + i * 1.15)) * 8 : 0;
      const py = floorY - 52 - hop;
      ctx.save();
      ctx.translate(c.x, py);
      if (c.isVal) {
        this.drawMiniVal(ctx, tick, i);
      } else {
        this.drawMiniFriend(ctx, c.hair, c.suit, c.accent, Boolean(c.glasses), tick + i * 9);
      }
      if (c.sign && active) {
        ctx.fillStyle = '#fef9c3';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(-24, -22, 48, 17, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.font = '800 9px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(c.sign, 0, -10);
      }
      ctx.restore();
    });
  }

  private drawMiniVal(ctx: CanvasRenderingContext2D, tick: number, idx: number): void {
    const wave = Math.sin(tick * 0.25 + idx) * 6;
    ctx.strokeStyle = '#f2bd93';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-7, 26);
    ctx.lineTo(-14, 10 + wave);
    ctx.moveTo(7, 26);
    ctx.lineTo(14, 10 - wave);
    ctx.stroke();

    ctx.fillStyle = '#ec3b7a';
    ctx.beginPath();
    ctx.moveTo(-7, 22);
    ctx.lineTo(7, 22);
    ctx.lineTo(12, 44);
    ctx.lineTo(-12, 44);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#caa154';
    ctx.beginPath();
    ctx.arc(0, 10, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2bd93';
    ctx.beginPath();
    ctx.arc(0, 13, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.fillRect(-4, 11, 2.2, 2.2);
    ctx.fillRect(2, 11, 2.2, 2.2);
  }

  private drawMiniFriend(
    ctx: CanvasRenderingContext2D,
    hair: string,
    suit: string,
    accent: string,
    glasses: boolean,
    t: number
  ): void {
    const wave = Math.sin(t * 0.22) * 5;
    ctx.strokeStyle = suit;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-7, 25);
    ctx.lineTo(-13, 12 + wave);
    ctx.moveTo(7, 25);
    ctx.lineTo(13, 12 - wave);
    ctx.stroke();

    ctx.fillStyle = suit;
    ctx.beginPath();
    ctx.roundRect(-9, 21, 18, 23, 4);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(-2, 22, 4, 14);

    ctx.fillStyle = '#efc099';
    ctx.beginPath();
    ctx.arc(0, 12, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(0, 9, 9, Math.PI, 0);
    ctx.fill();

    if (glasses) {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-5.5, 10, 4.5, 3.5);
      ctx.strokeRect(1, 10, 4.5, 3.5);
    } else {
      ctx.fillStyle = '#111';
      ctx.fillRect(-4, 11, 2, 2);
      ctx.fillRect(2, 11, 2, 2);
    }
  }

  private drawSolid(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    axis: 'h' | 'v' | undefined,
    isConvent: boolean,
    idx = 0,
    isBroken = false
  ): void {
    if (isBroken) {
      // Sleek cyber-finance circuit platforms with glowing emerald/cyan/amber neon trim
      const isVertical = axis === 'v';
      const bodyGrad = ctx.createLinearGradient(x, y, x, y + h);
      bodyGrad.addColorStop(0, '#162c4a');
      bodyGrad.addColorStop(0.55, '#0c1b30');
      bodyGrad.addColorStop(1, '#060e1c');
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(x, y, w, h);

      // Subtle glowing PCB traces
      ctx.fillStyle = isVertical ? 'rgba(250,204,21,0.22)' : 'rgba(56,189,248,0.2)';
      for (let bx = x + 28; bx < x + w - 12; bx += 42) {
        ctx.fillRect(bx, y + 12, 2, Math.max(4, h - 16));
      }
      if (h > 36) {
        ctx.fillRect(x + 8, y + 32, w - 16, 2);
      }

      const lip = ctx.createLinearGradient(x, y, x, y + 10);
      if (isVertical) {
        lip.addColorStop(0, '#fde047');
        lip.addColorStop(1, '#ca8a04');
      } else if (axis === 'h') {
        lip.addColorStop(0, '#38bdf8');
        lip.addColorStop(1, '#0284c7');
      } else {
        lip.addColorStop(0, '#4ade80');
        lip.addColorStop(1, '#15803d');
      }
      ctx.fillStyle = lip;
      ctx.fillRect(x, y, w, 9);
      ctx.fillStyle = 'rgba(255,255,255,0.48)';
      ctx.fillRect(x, y, w, 1.8);
      return;
    }

    if (axis) {
      const isVertical = axis === 'v';
      if (isConvent) {
        // Forbidden moving lift: glossy obsidian black & crimson red (rose-gold trim for vertical elevators)
        const g = ctx.createLinearGradient(x, y, x, y + h);
        g.addColorStop(0, isVertical ? '#3a0a1b' : '#2a090f');
        g.addColorStop(0.55, '#120f14');
        g.addColorStop(1, '#070609');
        ctx.fillStyle = g;
        ctx.fillRect(x, y, w, h);

        const top = ctx.createLinearGradient(x, y, x, y + 7);
        top.addColorStop(0, isVertical ? '#ff6f8f' : '#ff334b');
        top.addColorStop(1, isVertical ? '#c9184a' : '#a60f22');
        ctx.fillStyle = top;
        ctx.fillRect(x, y, w, 7);

        // Alternating black/red chevron dashes
        ctx.fillStyle = '#0d0b10';
        for (let tx = x + 8; tx < x + w - 4; tx += 18) {
          ctx.fillRect(tx, y + 1, 7, 5);
        }
        ctx.fillStyle = 'rgba(255,160,175,0.5)';
        ctx.fillRect(x + 2, y + 7, w - 4, 1.5);
        ctx.fillStyle = isVertical ? '#ffd166' : '#e01e37';
        for (const rx of [x + 7, x + w - 7]) {
          ctx.beginPath();
          ctx.arc(rx, y + 13, 2, 0, Math.PI * 2);
          ctx.fill();
        }
        return;
      }

      // Kitchen moving platform: riveted brushed steel (gold stripe horizontal, teal-amber stripe vertical)
      const g = ctx.createLinearGradient(x, y, x, y + h);
      g.addColorStop(0, '#a8b0bc');
      g.addColorStop(1, '#636a76');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = isVertical ? '#3ec5c0' : '#f5c736';
      ctx.fillRect(x, y, w, 6);
      ctx.fillStyle = 'rgba(20,20,25,0.45)';
      for (let tx = x + 6; tx < x + w - 4; tx += 16) {
        ctx.fillRect(tx, y, 7, 6);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(x + 2, y + 7, w - 4, 1.5);
      ctx.fillStyle = '#2b2e36';
      for (const rx of [x + 6, x + w - 6]) {
        ctx.beginPath();
        ctx.arc(rx, y + 13, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    if (isConvent) {
      // Forbidden platforms (levels 11-20): deep glossy black underneath & bold crimson red on top (with subtle alternating blocks)
      const isAlt = h <= 24 && idx % 2 === 1;
      const bodyGrad = ctx.createLinearGradient(x, y, x, y + h);
      if (isAlt) {
        // Alternate elevated slab: rich crimson band with black edge trim
        bodyGrad.addColorStop(0, '#8f0f20');
        bodyGrad.addColorStop(0.55, '#450a12');
        bodyGrad.addColorStop(1, '#0d0b10');
      } else {
        // Primary: obsidian black underneath
        bodyGrad.addColorStop(0, '#1f1b24');
        bodyGrad.addColorStop(0.45, '#121016');
        bodyGrad.addColorStop(1, '#070609');
      }
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(x, y, w, h);

      // Subtle alternating stone block seam lines
      ctx.fillStyle = isAlt ? 'rgba(0,0,0,0.45)' : 'rgba(210,24,48,0.16)';
      for (let bx = x + 46; bx < x + w - 6; bx += 46) {
        ctx.fillRect(bx, y + 10, 2, h - 10);
      }
      if (h > 40) {
        ctx.fillStyle = 'rgba(210,24,48,0.22)';
        ctx.fillRect(x, y + 34, w, 2);
      }

      // Bold crimson red top surface with sharp glossy edge highlight
      const lip = ctx.createLinearGradient(x, y, x, y + 11);
      lip.addColorStop(0, '#ff354e');
      lip.addColorStop(0.55, '#cf172e');
      lip.addColorStop(1, '#7a0918');
      ctx.fillStyle = lip;
      ctx.fillRect(x, y, w, 11);

      // Subtle alternating black & red inlaid pattern along the ledge trim on long ground sections
      if (w > 160) {
        ctx.fillStyle = '#0e0b11';
        for (let sx = x + 28; sx < x + w - 24; sx += 56) {
          ctx.fillRect(sx, y + 2, 18, 7);
        }
      }

      ctx.fillStyle = 'rgba(255,195,205,0.45)';
      ctx.fillRect(x, y, w, 2);
    } else {
      // Warm terracotta & oak ground with fresh basil-green herb trim
      const eg = ctx.createLinearGradient(x, y, x, y + h);
      eg.addColorStop(0, '#a86230');
      eg.addColorStop(1, '#613315');
      ctx.fillStyle = eg;
      ctx.fillRect(x, y, w, h);

      // Subtle brickwork texture
      ctx.fillStyle = 'rgba(50,24,8,0.24)';
      for (let bx = x + 36; bx < x + w - 4; bx += 36) {
        ctx.fillRect(bx, y + 10, 2, h - 10);
      }
      if (h > 40) {
        ctx.fillRect(x, y + 36, w, 2);
      }

      const topGrad = ctx.createLinearGradient(x, y, x, y + 11);
      topGrad.addColorStop(0, '#59cc52');
      topGrad.addColorStop(1, '#2f8a2b');
      ctx.fillStyle = topGrad;
      ctx.fillRect(x, y, w, 10);
      ctx.fillStyle = 'rgba(220,255,205,0.45)';
      ctx.fillRect(x, y, w, 2);
    }
  }

  private drawSpring(ctx: CanvasRenderingContext2D, m: number, isConvent: boolean): void {
    // Coiled metal base
    ctx.strokeStyle = isConvent ? '#9ea3b0' : '#70757f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(m + 6, 380);
    ctx.lineTo(m + 28, 376);
    ctx.lineTo(m + 6, 372);
    ctx.lineTo(m + 28, 368);
    ctx.stroke();

    // Glossy crimson bounce pad
    const pg = ctx.createLinearGradient(m, 362, m, 371);
    pg.addColorStop(0, '#ff5f57');
    pg.addColorStop(0.5, '#d92820');
    pg.addColorStop(1, '#8c140e');
    ctx.fillStyle = pg;
    ctx.fillRect(m - 1, 363, 36, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(m + 2, 364, 30, 2);
  }

  private drawCheckpoint(
    ctx: CanvasRenderingContext2D,
    cp: number,
    active: boolean,
    tick: number,
    isBossCp = false
  ): void {
    // Steel pole
    const pole = ctx.createLinearGradient(cp, 308, cp + 6, 308);
    pole.addColorStop(0, '#8d929c');
    pole.addColorStop(0.5, '#e2e6ed');
    pole.addColorStop(1, '#4b4f58');
    ctx.fillStyle = pole;
    ctx.fillRect(cp, 308, 5, 72);
    ctx.fillStyle = isBossCp ? '#ff6b6b' : '#d4a63a';
    ctx.beginPath();
    ctx.arc(cp + 2.5, 307, 4, 0, Math.PI * 2);
    ctx.fill();

    // Waving pennant flag
    const wave = Math.sin(tick * 0.14) * 3;
    ctx.fillStyle = active ? '#28b84c' : isBossCp ? '#ffd452' : '#e8e4dc';
    ctx.beginPath();
    ctx.moveTo(cp + 5, 310);
    ctx.quadraticCurveTo(cp + 20, 310 + wave, cp + 36, 312 + wave * 0.6);
    ctx.lineTo(cp + 36, 330 + wave * 0.6);
    ctx.quadraticCurveTo(cp + 20, 330 + wave, cp + 5, 330);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = active ? '#156b2a' : isBossCp ? '#9e6b0f' : '#8c877f';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  private drawCollectible(
    ctx: CanvasRenderingContext2D,
    a: number,
    y: number,
    i: number,
    lv: number,
    tick: number
  ): void {
    if (lv >= 20) {
      this.drawPcPart(ctx, a, y, i, tick);
      return;
    }
    if (lv < 10) {
      this.drawLasagna(ctx, a, y, tick, i);
      return;
    }

    const kind = i % 5;
    if (kind === 0) {
      this.drawBluePineconeVase(ctx, a, y, tick, i);
    } else if (kind === 1) {
      this.drawHandcuffs(ctx, a, y, tick, i);
    } else if (kind === 2) {
      this.drawChiliPepper(ctx, a, y, tick, i);
    } else if (kind === 3) {
      this.drawPinkDoubleSphereVase(ctx, a, y, tick, i);
    } else {
      this.drawPinkTwinCircleEmblem(ctx, a, y, tick, i);
    }
  }

  private drawPcPart(
    ctx: CanvasRenderingContext2D,
    a: number,
    y: number,
    i: number,
    tick: number
  ): void {
    const cx = a + 17;
    const cy = y + 12;
    const kind = i % 4;
    const glowColor = ['#38bdf8', '#22c55e', '#facc15', '#c084fc'][kind];

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(tick * 0.05 + i) * 0.08);

    // Subtle neon halo
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
    halo.addColorStop(0, glowColor + '66');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();

    if (kind === 0) {
      // Glowing CPU microchip with golden pins
      ctx.fillStyle = '#facc15';
      for (let p = -9; p <= 9; p += 6) {
        ctx.fillRect(p - 1.5, -15, 3, 30);
        ctx.fillRect(-15, p - 1.5, 30, 3);
      }
      ctx.fillStyle = '#0f3d2e';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-11, -11, 22, 22, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-5, -5, 10, 10);
    } else if (kind === 1) {
      // RAM stick with gold contacts
      ctx.fillStyle = '#15803d';
      ctx.strokeStyle = '#86efac';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(-16, -7, 32, 13, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-12, -4, 6, 6);
      ctx.fillRect(-3, -4, 6, 6);
      ctx.fillRect(6, -4, 6, 6);
      ctx.fillStyle = '#facc15';
      for (let tx = -13; tx <= 11; tx += 4) {
        ctx.fillRect(tx, 6, 2.5, 3);
      }
    } else if (kind === 2) {
      // Cracked glowing laptop screen shard
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-13, -10);
      ctx.lineTo(13, -12);
      ctx.lineTo(11, 9);
      ctx.lineTo(-10, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(-9, -7, 17, 14);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-4, -7);
      ctx.lineTo(1, 0);
      ctx.lineTo(-2, 7);
      ctx.stroke();
    } else {
      // SSD / GPU module card
      ctx.fillStyle = '#1e1b2e';
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-15, -10, 30, 20, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(-5, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-5, 0, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(5, -5, 6, 10);
    }

    ctx.restore();
  }

  /**
   * Renders the 5th Forbidden World collectible:
   * two glossy pink spheres side-by-side, a smaller slightly darker pink circle right above them,
   * and a medium-pink dot (blend of light and dark pink) inside the paired circles.
   */
  private drawPinkTwinCircleEmblem(
    ctx: CanvasRenderingContext2D,
    a: number,
    y: number,
    tick: number,
    i: number
  ): void {
    const cx = a + 17;
    const cy = y + 12;
    const sway = Math.sin(tick * 0.06 + i * 1.7) * 0.04;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(sway);

    // Subtle soft rose aura
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
    glow.addColorStop(0, 'rgba(255, 130, 185, 0.36)');
    glow.addColorStop(1, 'rgba(215, 70, 135, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();

    // Floating ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 20, 15, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Two glossy light-pink spheres close together side-by-side
    for (const sx of [-10, 10]) {
      const sph = ctx.createRadialGradient(sx - 3, -3, 1.5, sx, 2, 10.6);
      sph.addColorStop(0, '#ffe3f1');
      sph.addColorStop(0.5, '#ffaad2');
      sph.addColorStop(1, '#f07eb4');

      ctx.fillStyle = sph;
      ctx.beginPath();
      ctx.arc(sx, 2, 9.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(130, 32, 78, 0.36)';
      ctx.lineWidth = 0.85;
      ctx.stroke();

      // Smaller circle inside each sphere in a slightly darker pink
      ctx.fillStyle = '#c4467e';
      ctx.beginPath();
      ctx.arc(sx, 2, 4.7, 0, Math.PI * 2);
      ctx.fill();

      // Medium-pink dot inside each darker circle (blend of light and dark pink)
      ctx.fillStyle = '#e376a8';
      ctx.beginPath();
      ctx.arc(sx, 2, 2.0, 0, Math.PI * 2);
      ctx.fill();

      // Crisp specular highlight on the outer sphere rim
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.ellipse(sx - 4.2, -3.2, 2.1, 1.2, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Renders the EXACT Sicilian cobalt-blue ceramic pinecone vase (`pigna siciliana`)
   * extracted cleanly from the user's attached photograph (`/assets/blue-vase-exact.png`),
   * slightly smaller and tilted at a graceful slant.
   */
  private drawBluePineconeVase(
    ctx: CanvasRenderingContext2D,
    a: number,
    y: number,
    tick: number,
    i: number
  ): void {
    // Aspect ratio of trimmed photo sprite is 190x380 (1:2).
    // Compact size with a gentle tilted angle as requested.
    const w = 27;
    const h = 54;
    const cx = a + 17;
    const cy = y + 24 - h / 2;
    const tilt = -0.2 + Math.sin(tick * 0.05 + i) * 0.035;

    ctx.save();
    // Subtle cobalt backlight aura
    const aura = ctx.createRadialGradient(cx, cy, 3, cx, cy, 28);
    aura.addColorStop(0, 'rgba(62, 128, 255, 0.44)');
    aura.addColorStop(0.55, 'rgba(28, 72, 185, 0.16)');
    aura.addColorStop(1, 'rgba(20, 50, 140, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, 28, 0, Math.PI * 2);
    ctx.fill();

    // Soft floating shadow ellipse
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.ellipse(cx, y + 26, 12, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Slightly tilted exact ceramic pinecone photo sprite
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);

    if (this.blueVaseLoaded) {
      ctx.drawImage(this.blueVaseImg, -w / 2, -h / 2, w, h);
    } else {
      ctx.fillStyle = '#0e2d96';
      ctx.beginPath();
      ctx.ellipse(0, -4, 11, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gentle animated ceramic glaze sparkle glint
    const glintPhase = (tick * 0.08 + i * 1.9) % (Math.PI * 2);
    if (Math.sin(glintPhase) > 0.72) {
      const s = (Math.sin(glintPhase) - 0.72) / 0.28;
      const gx = -1;
      const gy = -h * 0.16;
      ctx.strokeStyle = `rgba(255, 255, 255, ${(s * 0.92).toFixed(2)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(gx - 4 * s, gy);
      ctx.lineTo(gx + 4 * s, gy);
      ctx.moveTo(gx, gy - 4 * s);
      ctx.lineTo(gx, gy + 4 * s);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  /**
   * Renders a glossy pink glazed ceramic vase with two rounded spheres at the base
   * and a smooth central cylinder rising between them, closing gently in a curved dome.
   */
  private drawPinkDoubleSphereVase(
    ctx: CanvasRenderingContext2D,
    a: number,
    y: number,
    tick: number,
    i: number
  ): void {
    const cx = a + 17;
    const baseY = y + 17;
    const sway = Math.sin(tick * 0.055 + i * 1.4) * 0.05;

    ctx.save();
    ctx.translate(cx, baseY - 12);
    ctx.rotate(sway);

    // Subtle warm rose aura against dark black-and-red stone
    const glow = ctx.createRadialGradient(0, -2, 3, 0, -2, 29);
    glow.addColorStop(0, 'rgba(255, 118, 178, 0.36)');
    glow.addColorStop(1, 'rgba(220, 60, 128, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -2, 29, 0, Math.PI * 2);
    ctx.fill();

    // Soft floating shadow ellipse
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 22, 15, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Central smooth pink glazed cylinder with gently rounded curved closed top
    const cylGrad = ctx.createLinearGradient(-7, -26, 7, 10);
    cylGrad.addColorStop(0, '#c84b84');
    cylGrad.addColorStop(0.28, '#ffa8cf');
    cylGrad.addColorStop(0.55, '#f26ea9');
    cylGrad.addColorStop(1, '#9e2e62');

    ctx.fillStyle = cylGrad;
    ctx.beginPath();
    ctx.moveTo(-6.2, 12);
    ctx.lineTo(-6.2, -16);
    // Smooth curved closed dome top
    ctx.bezierCurveTo(-6.2, -26, 6.2, -26, 6.2, -16);
    ctx.lineTo(6.2, 12);
    ctx.closePath();
    ctx.fill();

    // Delicate glossy collar contour near dome curve
    ctx.strokeStyle = 'rgba(130, 32, 78, 0.45)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-6.1, -15.5);
    ctx.quadraticCurveTo(0, -13.5, 6.1, -15.5);
    ctx.stroke();

    // Vertical ceramic specular streak on cylinder
    ctx.strokeStyle = 'rgba(255, 240, 248, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2.6, -15);
    ctx.lineTo(-2.6, 8);
    ctx.stroke();

    // Two glossy pink glazed spheres side-by-side at the base
    for (const sx of [-7.8, 7.8]) {
      const sphGrad = ctx.createRadialGradient(sx - 2.6, 8.2, 1.1, sx, 11.5, 9.2);
      sphGrad.addColorStop(0, '#ffe3f0');
      sphGrad.addColorStop(0.32, '#ff8fc2');
      sphGrad.addColorStop(0.74, '#e34c91');
      sphGrad.addColorStop(1, '#8c2254');

      ctx.fillStyle = sphGrad;
      ctx.beginPath();
      ctx.arc(sx, 11.5, 8.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(92, 16, 52, 0.42)';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // Tiny bright ceramic highlight dot on each sphere
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.beginPath();
      ctx.ellipse(sx - 2.6, 8.2, 2.2, 1.3, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft dome highlight glint
    ctx.fillStyle = 'rgba(255, 250, 252, 0.75)';
    ctx.beginPath();
    ctx.ellipse(-2, -19.5, 2, 1.1, -0.4, 0, Math.PI * 2);
    ctx.fill();

    // Subtle animated sparkle
    const phase = (tick * 0.08 + i * 2.1) % (Math.PI * 2);
    if (Math.sin(phase) > 0.76) {
      const s = (Math.sin(phase) - 0.76) / 0.24;
      const gx = 3;
      const gy = -20;
      ctx.strokeStyle = `rgba(255, 255, 255, ${(s * 0.9).toFixed(2)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(gx - 3.5 * s, gy);
      ctx.lineTo(gx + 3.5 * s, gy);
      ctx.moveTo(gx, gy - 3.5 * s);
      ctx.lineTo(gx, gy + 3.5 * s);
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Renders gleaming, realistic forged-steel chrome handcuffs (`manette`)
   * with open circular shackles, double-bar lock housing, keyholes, ratchet teeth, and linked chain.
   */
  private drawHandcuffs(
    ctx: CanvasRenderingContext2D,
    a: number,
    y: number,
    tick: number,
    i: number
  ): void {
    const cx = a + 17;
    const cy = y + 8;
    const sway = Math.sin(tick * 0.06 + i * 1.3) * 0.06;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(sway);

    // Subtle cool silver rim glow against dark stone
    const glow = ctx.createRadialGradient(0, 2, 2, 0, 2, 30);
    glow.addColorStop(0, 'rgba(220, 232, 255, 0.28)');
    glow.addColorStop(1, 'rgba(180, 200, 235, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 2, 30, 0, Math.PI * 2);
    ctx.fill();

    // Soft floating shadow underneath
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 22, 17, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    const drawSingleCuff = (side: -1 | 1) => {
      ctx.save();
      ctx.translate(side * 12.5, 4);
      ctx.rotate(side * 0.34);

      // Ring metallic gradient (true hollow ring via evenodd!)
      const ringGrad = ctx.createLinearGradient(-11, -11, 11, 11);
      ringGrad.addColorStop(0, '#f4f7fc');
      ringGrad.addColorStop(0.28, '#9aa3b2');
      ringGrad.addColorStop(0.58, '#4a5260');
      ringGrad.addColorStop(0.84, '#d8e0ec');
      ringGrad.addColorStop(1, '#687182');

      ctx.beginPath();
      ctx.arc(0, 3, 10.6, 0, Math.PI * 2);
      ctx.arc(0, 3, 7.2, 0, Math.PI * 2, true);
      ctx.fillStyle = ringGrad;
      ctx.fill('evenodd');

      // Dark crisp outer/inner contour for realistic machined steel edge
      ctx.strokeStyle = '#1b2029';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(0, 3, 10.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 3, 7.2, 0, Math.PI * 2);
      ctx.stroke();

      // Specular chrome arc highlight on outer lower rim
      ctx.strokeStyle = 'rgba(255,255,255,0.82)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(0, 3, 9.2, Math.PI * 0.65, Math.PI * 1.12);
      ctx.stroke();

      // Micro ratchet teeth along upper inner jaw
      ctx.strokeStyle = '#2a303c';
      ctx.lineWidth = 1;
      for (let t = -2; t <= 2; t++) {
        const ang = -Math.PI / 2 + t * 0.24;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * 7.2, 3 + Math.sin(ang) * 7.2);
        ctx.lineTo(Math.cos(ang) * 8.6, 3 + Math.sin(ang) * 8.6);
        ctx.stroke();
      }

      // Hinged double-bar lock cheek casing at top of cuff
      const lockGrad = ctx.createLinearGradient(-6, -12, 6, -3);
      lockGrad.addColorStop(0, '#eef2f9');
      lockGrad.addColorStop(0.5, '#8f98a8');
      lockGrad.addColorStop(1, '#414957');
      ctx.fillStyle = lockGrad;
      ctx.beginPath();
      ctx.roundRect(-5.4, -10.6, 10.8, 7.2, 2);
      ctx.fill();
      ctx.strokeStyle = '#1a1f28';
      ctx.lineWidth = 0.85;
      ctx.stroke();

      // Keyhole slot & corner steel rivets
      ctx.fillStyle = '#161a21';
      ctx.beginPath();
      ctx.arc(0, -7.2, 1.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-0.55, -6.4, 1.1, 2.0);

      ctx.fillStyle = '#d9e1ee';
      for (const rx of [-3.6, 3.6]) {
        ctx.beginPath();
        ctx.arc(rx, -7.1, 0.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Top swivel eyelet attaching to the connecting chain
      ctx.fillStyle = '#bfc8d8';
      ctx.strokeStyle = '#1a1f28';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(0, -12.6, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    };

    // Draw both forged cuffs
    drawSingleCuff(-1);
    drawSingleCuff(1);

    // Draw interlocking steel chain links bridging the two top swivels
    const chainLinks: [number, number, number][] = [
      [-6.2, -10.2, -0.35],
      [0, -11.4, 0],
      [6.2, -10.2, 0.35],
    ];
    for (const [lx, ly, rot] of chainLinks) {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      ctx.strokeStyle = '#1c212a';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.1, 2.0, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#d4dce8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.1, 2.0, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.ellipse(0, -0.4, 3.1, 1.0, 0, Math.PI, Math.PI * 1.9);
      ctx.stroke();
      ctx.restore();
    }

    // Brief sweeping metallic sparkle
    const phase = (tick * 0.09 + i * 2.3) % (Math.PI * 2);
    if (Math.sin(phase) > 0.78) {
      const s = (Math.sin(phase) - 0.78) / 0.22;
      ctx.strokeStyle = `rgba(255,255,255,${(s * 0.95).toFixed(2)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-14 - 4 * s, -3);
      ctx.lineTo(-14 + 4 * s, -3);
      ctx.moveTo(-14, -3 - 4 * s);
      ctx.lineTo(-14, -3 + 4 * s);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawChiliPepper(
    ctx: CanvasRenderingContext2D,
    a: number,
    y: number,
    tick: number,
    i: number
  ): void {
    const cx = a + 17;
    const cy = y + 12;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(tick * 0.05 + i) * 0.08 - 0.1);

    // Subtle warm crimson halo
    const glow = ctx.createRadialGradient(0, 2, 2, 0, 2, 24);
    glow.addColorStop(0, 'rgba(235, 50, 50, 0.26)');
    glow.addColorStop(1, 'rgba(200, 20, 20, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 2, 24, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted curved cayenne pod
    const chiliGrad = ctx.createLinearGradient(-12, -10, 14, 14);
    chiliGrad.addColorStop(0, '#ff4d4d');
    chiliGrad.addColorStop(0.45, '#d61c22');
    chiliGrad.addColorStop(1, '#7a0a10');
    ctx.fillStyle = chiliGrad;
    ctx.beginPath();
    ctx.moveTo(-8, -8);
    ctx.bezierCurveTo(-15, 2, -6, 15, 16, 12);
    ctx.bezierCurveTo(6, 7, 2, -1, 0, -9);
    ctx.closePath();
    ctx.fill();

    // Glossy specular highlight streak
    ctx.strokeStyle = 'rgba(255, 215, 215, 0.72)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-7, -3);
    ctx.quadraticCurveTo(-5, 6, 6, 10);
    ctx.stroke();

    // Green calyx & curved stem
    ctx.fillStyle = '#2c7d36';
    ctx.beginPath();
    ctx.ellipse(-4, -9, 5.5, 2.8, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3b9b42';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-4, -10);
    ctx.quadraticCurveTo(-7, -17, -1, -18);
    ctx.stroke();

    ctx.restore();
  }

  private drawLasagna(
    ctx: CanvasRenderingContext2D,
    a: number,
    y: number,
    tick: number,
    i: number
  ): void {
    ctx.save();
    // Rising steam wisps
    ctx.strokeStyle = 'rgba(255, 250, 240, 0.45)';
    ctx.lineWidth = 1.6;
    for (let s = 0; s < 2; s++) {
      const sx = a + 10 + s * 14;
      const offset = Math.sin(tick * 0.08 + i + s * 2) * 3;
      ctx.beginPath();
      ctx.moveTo(sx, y - 3);
      ctx.quadraticCurveTo(sx + offset, y - 10, sx - offset * 0.5, y - 17);
      ctx.stroke();
    }

    // White porcelain baking dish rim
    ctx.fillStyle = '#f8f4ec';
    ctx.fillRect(a - 4, y + 18, 42, 6);
    ctx.fillStyle = '#dcd4c4';
    ctx.fillRect(a - 2, y + 23, 38, 2);

    // Rich pasta, ragù, and béchamel layers
    for (let j = 0; j < 4; j++) {
      ctx.fillStyle = j % 2 === 0 ? '#b82c18' : '#f2c657';
      ctx.fillRect(a, y + 3 + j * 4, 34, 4);
    }

    // Bubbly golden baked mozzarella crust
    const crust = ctx.createLinearGradient(a, y - 2, a, y + 6);
    crust.addColorStop(0, '#ffe89c');
    crust.addColorStop(0.6, '#e39a2b');
    crust.addColorStop(1, '#a95c14');
    ctx.fillStyle = crust;
    ctx.beginPath();
    ctx.roundRect(a + 1, y - 1, 32, 6, 3);
    ctx.fill();

    // Fresh basil leaf
    ctx.fillStyle = '#2d943c';
    ctx.beginPath();
    ctx.ellipse(a + 17, y, 4.5, 2.3, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawHero(ctx: CanvasRenderingContext2D, p: Player): void {
    ctx.save();
    // Cast ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x + 14, p.y + 60, 14, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(p.x + 14, p.y);
    ctx.scale(p.f, 1);
    const w = p.vx && p.g ? Math.sin(p.x / 10) * 5.5 : 0;

    // Joel's elegant tailored trousers
    const trousers = ctx.createLinearGradient(-10, 42, 10, 60);
    trousers.addColorStop(0, '#232b3d');
    trousers.addColorStop(1, '#11151f');
    ctx.fillStyle = trousers;
    ctx.fillRect(-10 + w, 44, 9, 13);
    ctx.fillRect(1 - w, 44, 9, 13);

    // Polished black leather dress shoes with crisp shine
    ctx.fillStyle = '#0c0d12';
    ctx.fillRect(-10 + w, 56, 11, 4);
    ctx.fillRect(1 - w, 56, 11, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(-6 + w, 56.5, 5, 1.2);
    ctx.fillRect(5 - w, 56.5, 5, 1.2);

    // Tailored charcoal-navy suit jacket
    const jacket = ctx.createLinearGradient(-13, 23, 13, 47);
    jacket.addColorStop(0, '#2a3347');
    jacket.addColorStop(0.55, '#19202e');
    jacket.addColorStop(1, '#0e131c');
    ctx.fillStyle = jacket;
    ctx.beginPath();
    ctx.roundRect(-13, 23, 26, 23, 4);
    ctx.fill();

    // Crisp white dress shirt V-front
    ctx.fillStyle = '#f8f9fc';
    ctx.beginPath();
    ctx.moveTo(-4.5, 23);
    ctx.lineTo(6.5, 23);
    ctx.lineTo(2, 36);
    ctx.closePath();
    ctx.fill();

    // Slim burgundy silk tie & silver tie bar
    ctx.fillStyle = '#b01e36';
    ctx.beginPath();
    ctx.moveTo(0.2, 24);
    ctx.lineTo(3.0, 24);
    ctx.lineTo(3.6, 35.5);
    ctx.lineTo(1.6, 38.5);
    ctx.lineTo(-0.4, 35.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e6eaf2';
    ctx.fillRect(0.2, 31.5, 3, 1.1);

    // Tailored jacket lapel highlights & pocket square
    ctx.strokeStyle = 'rgba(180,196,228,0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-4.8, 23.5);
    ctx.lineTo(1.5, 37);
    ctx.moveTo(6.8, 23.5);
    ctx.lineTo(2.2, 37);
    ctx.stroke();

    ctx.fillStyle = '#f4f5f8';
    ctx.beginPath();
    ctx.moveTo(-10.5, 31.5);
    ctx.lineTo(-5.5, 31.5);
    ctx.lineTo(-7, 29);
    ctx.closePath();
    ctx.fill();

    // Subtle brass jacket button
    ctx.fillStyle = '#d4b472';
    ctx.beginPath();
    ctx.arc(1.6, 41.5, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Warm peach shaded head
    const skin = ctx.createRadialGradient(-2, 12, 2, 0, 15, 13);
    skin.addColorStop(0, '#fcd6b3');
    skin.addColorStop(1, '#dda072');
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(0, 15, 12, 0, Math.PI * 2);
    ctx.fill();

    // Textured auburn hair
    const hair = ctx.createLinearGradient(-12, 0, 12, 14);
    hair.addColorStop(0, '#ff9c3b');
    hair.addColorStop(0.55, '#e8680a');
    hair.addColorStop(1, '#a63f06');
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(-2, 6, 10, 0, Math.PI * 2);
    ctx.arc(7, 5, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-13, 5, 8, 13);

    // Expressive eye & confident smile
    ctx.fillStyle = '#141418';
    ctx.fillRect(4, 12, 3, 4);
    ctx.fillStyle = '#fff';
    ctx.fillRect(4.5, 12.5, 1.2, 1.2);
    ctx.fillStyle = '#a4452c';
    ctx.fillRect(2, 20, 8, 2);

    ctx.restore();
  }

  private drawValHero(ctx: CanvasRenderingContext2D, p: Player, tick: number): void {
    const moving = Math.abs(p.vx) > 0.25 && p.g;
    const stride = moving ? Math.sin(tick * 0.32) * 5.2 : 0;

    ctx.save();
    ctx.translate(p.x + 14, p.y);
    ctx.scale(p.f >= 0 ? 1 : -1, 1);

    // Subtle ground shadow when standing
    if (p.g) {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 60, 12, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Boots & legs
    ctx.fillStyle = '#c99a7a';
    ctx.fillRect(-6 - stride * 0.4, 46, 5, 11);
    ctx.fillRect(2 + stride * 0.4, 46, 5, 11);
    ctx.fillStyle = '#1b1622';
    ctx.fillRect(-7 - stride * 0.4, 55, 8, 5);
    ctx.fillRect(1 + stride * 0.4, 55, 8, 5);

    // Stylish crimson-rose jacket dress
    const dress = ctx.createLinearGradient(-14, 24, 14, 50);
    dress.addColorStop(0, '#ec3b7a');
    dress.addColorStop(1, '#9c1b47');
    ctx.fillStyle = dress;
    ctx.beginPath();
    ctx.moveTo(-7, 24);
    ctx.lineTo(7, 24);
    ctx.lineTo(14, 49);
    ctx.lineTo(-14, 49);
    ctx.closePath();
    ctx.fill();

    // Flowing blonde hair
    const hair = ctx.createLinearGradient(-13, 4, 13, 32);
    hair.addColorStop(0, '#e3ba68');
    hair.addColorStop(1, '#9c732e');
    ctx.fillStyle = hair;
    ctx.fillRect(-13, 8, 22, 24);
    ctx.beginPath();
    ctx.arc(0, 10, 12.5, 0, Math.PI * 2);
    ctx.fill();

    // Face
    ctx.fillStyle = '#f2bd93';
    ctx.beginPath();
    ctx.arc(2, 16, 9.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b98f42';
    ctx.fillRect(-10, 4, 20, 7);
    ctx.fillStyle = '#141418';
    ctx.fillRect(5, 13, 2.8, 3.2);
    ctx.fillStyle = '#c0203c';
    ctx.fillRect(4.5, 19.8, 5.5, 2.4);

    // Soft rose arm forward
    ctx.fillStyle = '#f2bd93';
    ctx.fillRect(4, 28, 8, 4.5);

    ctx.restore();
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, lv: number, tick: number): void {
    const a = e.x;
    const q = getEnemyAltitude(e, tick);
    const y = 338 - q;

    // Ground shadow
    if (e.f !== 2 && e.f !== 7) {
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.beginPath();
      const isBoss = e.f === 3 || e.f === 4 || e.f === 8;
      ctx.ellipse(a + (isBoss ? 22 : 15), 380, isBoss ? 21 : 13, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Broken World finance/tech enemies (f = 5, 6, 7) and TOOPSTEEP Spy Boss (f = 8)
    if (e.f >= 5) {
      const hitFlash = Boolean(e.i && Math.floor(e.i / 4) % 2 === 0);
      ctx.save();
      if (hitFlash) ctx.globalAlpha = 0.55;

      if (e.f === 5) {
        // Red Candlestick Bear Bot
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.roundRect(a + 2, y + 6, 26, 30, 6);
        ctx.fill();
        ctx.fillStyle = '#e11d48';
        ctx.fillRect(a + 5, y + 10, 20, 18);
        // Candlestick wick horns
        ctx.fillStyle = '#fb7185';
        ctx.fillRect(a + 7, y - 3, 4, 10);
        ctx.fillRect(a + 19, y - 3, 4, 10);
        // Glowing eyes
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(a + 8, y + 15, 4, 4);
        ctx.fillRect(a + 18, y + 15, 4, 4);
        // Wheels/legs
        ctx.fillStyle = '#475569';
        ctx.fillRect(a + 5, y + 36, 7, 6);
        ctx.fillRect(a + 18, y + 36, 7, 6);
      } else if (e.f === 6) {
        // Hopping Glitch Virus Bug
        const blink = Math.sin(tick * 0.25) > 0;
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(a + 4, y + 26);
        ctx.lineTo(a - 2, y + 36);
        ctx.moveTo(a + 26, y + 26);
        ctx.lineTo(a + 32, y + 36);
        ctx.stroke();

        ctx.fillStyle = '#4c1d95';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(a + 15, y + 22, 13, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = blink ? '#f43f5e' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(a + 10, y + 20, 3, 0, Math.PI * 2);
        ctx.arc(a + 20, y + 20, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.f === 7) {
        // Hovering Firewall Drone
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(a - 4, y + 14, 38, 4);
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(a + 15, y + 16, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(a + 15, y + 16, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.f === 8) {
        // Boss: TOOPSTEEP Spy (Altar Boy disguise torn open to reveal cyber-spy suit!)
        const by = 380 - 72 - q;
        if (e.enraged) {
          ctx.fillStyle = 'rgba(244, 63, 94, 0.28)';
          ctx.beginPath();
          ctx.ellipse(a + 23, by + 36, 34, 42, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // Dark spy trousers & shoes
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(a + 9, by + 56, 11, 16);
        ctx.fillRect(a + 26, by + 56, 11, 16);

        // Torn crimson altar-boy robe framing sleek black corporate spy suit
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.moveTo(a + 2, by + 22);
        ctx.lineTo(a + 44, by + 22);
        ctx.lineTo(a + 48, by + 62);
        ctx.lineTo(a - 2, by + 62);
        ctx.closePath();
        ctx.fill();
        // Exposed black spy vest & glowing TOOPSTEEP badge!
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(a + 12, by + 22, 22, 38);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(a + 12, by + 28, 22, 6);
        ctx.fillStyle = '#020617';
        ctx.font = '800 4.2px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('TOOPSTEEP', a + 23, by + 32.5);

        // Head & glowing cyber visor
        ctx.fillStyle = '#f2bd93';
        ctx.beginPath();
        ctx.arc(a + 23, by + 13, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#261b18';
        ctx.beginPath();
        ctx.arc(a + 23, by + 9, 12.5, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = e.enraged ? '#ff2a5f' : '#38bdf8';
        ctx.fillRect(a + 12, by + 10, 22, 5.5);

        this.drawEnemyHpPips(ctx, a + 23, by - 12, e);
      }
      ctx.restore();
      return;
    }

    if (e.f === 2 && lv > 9) {
      // Animated braided leather whip / scourge
      ctx.save();
      ctx.strokeStyle = '#4f2814';
      ctx.lineCap = 'round';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(a + 2, y + 40);
      ctx.lineTo(a + 12, y + 26);
      ctx.stroke();

      ctx.strokeStyle = '#753d1e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(a + 12, y + 26);
      ctx.bezierCurveTo(
        a + 40,
        y - 8,
        a - 12,
        y - 4 + Math.sin(tick / 6) * 8,
        a + 14,
        y + 14
      );
      ctx.quadraticCurveTo(a + 28, y + 32, a + 34, y + 22 + Math.sin(tick / 5) * 12);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (e.f === 2) {
      // Winged milk carton
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(a, y + 10);
      ctx.lineTo(a - 17, y - 2 + Math.sin(tick / 4) * 5);
      ctx.lineTo(a - 2, y + 24);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(a + 30, y + 10);
      ctx.lineTo(a + 47, y - 2 + Math.sin(tick / 4) * 5);
      ctx.lineTo(a + 32, y + 24);
      ctx.closePath();
      ctx.fill();

      const carton = ctx.createLinearGradient(a + 3, y + 6, a + 27, y + 42);
      carton.addColorStop(0, '#fffdf5');
      carton.addColorStop(1, '#e8dfc6');
      ctx.fillStyle = carton;
      ctx.fillRect(a + 3, y + 6, 24, 36);
      ctx.fillStyle = '#2957c4';
      ctx.fillRect(a + 3, y + 20, 24, 11);
      ctx.fillStyle = '#111';
      ctx.fillRect(a + 9, y + 11, 3, 4);
      ctx.fillRect(a + 19, y + 11, 3, 4);
      return;
    }

    if (e.f === 3 || e.f === 4) {
      if ((e.i || 0) % 10 > 5) return;
      const isCard = e.f === 4;
      // Sync sprite position accurately with jumping boss altitude (fixes old hitbox-sprite mismatch!)
      const dy = -q;
      ctx.save();
      ctx.translate(0, dy);

      if (e.enraged) {
        const aura = ctx.createRadialGradient(a + 22, 344, 6, a + 22, 344, 46 + Math.sin(tick * 0.25) * 4);
        aura.addColorStop(0, isCard ? 'rgba(255, 70, 95, 0.45)' : 'rgba(255, 195, 70, 0.42)');
        aura.addColorStop(1, 'rgba(255, 50, 50, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(a + 22, 344, 50, 0, Math.PI * 2);
        ctx.fill();
      }

      const robeGrad = ctx.createLinearGradient(a + 4, 336, a + 40, 380);
      if (isCard) {
        robeGrad.addColorStop(0, '#d92847');
        robeGrad.addColorStop(1, '#7a0d22');
      } else {
        robeGrad.addColorStop(0, '#ffffff');
        robeGrad.addColorStop(1, '#d8d2c6');
      }
      ctx.fillStyle = robeGrad;
      ctx.beginPath();
      ctx.roundRect(a + 4, 336, 36, 44, 4);
      ctx.fill();

      // Head
      ctx.fillStyle = '#f2bd93';
      ctx.beginPath();
      ctx.arc(a + 22, 328, 13, 0, Math.PI * 2);
      ctx.fill();

      if (isCard) {
        ctx.fillStyle = '#c0203c';
        ctx.fillRect(a + 14, 300, 16, 20);
        ctx.beginPath();
        ctx.moveTo(a + 12, 296);
        ctx.lineTo(a + 32, 296);
        ctx.lineTo(a + 22, 278);
        ctx.closePath();
        ctx.fill();
      } else {
        // Pleated chef toque hat
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(a + 10, 296, 24, 24);
        ctx.beginPath();
        ctx.arc(a + 12, 298, 10, 0, Math.PI * 2);
        ctx.arc(a + 32, 298, 10, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = e.enraged ? '#ff2a4b' : '#111';
      ctx.fillRect(a + 14, 325, 4, 4);
      ctx.fillRect(a + 26, 325, 4, 4);
      // Angry sloped brows when enraged
      ctx.strokeStyle = '#3a2618';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(a + 12, e.enraged ? 321 : 323);
      ctx.lineTo(a + 19, 324);
      ctx.moveTo(a + 32, e.enraged ? 321 : 323);
      ctx.lineTo(a + 25, 324);
      ctx.stroke();

      ctx.fillStyle = '#3a2618';
      ctx.fillRect(a + 12, 334, 20, 4);
      ctx.fillStyle = isCard ? '#ffd23f' : '#f7f0dc';
      ctx.fillRect(a - 10, 344, 14, 20);

      // Boss HP hearts above head
      this.drawOutlinedText(ctx, '♥'.repeat(Math.max(1, e.hp)), a + 22, 270, 15, 'center', '#ff4d6d');
      ctx.restore();
      return;
    }

    if (lv > 9) {
      if ((e.i || 0) % 8 > 4) return;
      // Slightly more realistic Friar or hopping Nun (keeping the beloved nun bounce!)
      const suora = e.f === 1;
      const sway = Math.sin(tick * 0.14 + a * 0.08) * (suora ? 2 : 0.8);

      // Tiny shoes / strapped sandals peeking below hem
      if (suora) {
        ctx.fillStyle = '#18181f';
        ctx.fillRect(a + 8, y + 40, 5, 3);
        ctx.fillRect(a + 17, y + 40, 5, 3);
      } else {
        ctx.fillStyle = '#3d2412';
        ctx.fillRect(a + 7, y + 40, 6, 3);
        ctx.fillRect(a + 17, y + 40, 6, 3);
      }

      // Draped wool habit / Franciscan tunic with shading folds
      const robe = ctx.createLinearGradient(a, y + 14, a + 30, y + 42);
      if (suora) {
        robe.addColorStop(0, '#2c2b35');
        robe.addColorStop(0.55, '#191820');
        robe.addColorStop(1, '#0d0c12');
      } else {
        robe.addColorStop(0, '#966941');
        robe.addColorStop(0.55, '#6e4a2b');
        robe.addColorStop(1, '#422a16');
      }
      ctx.fillStyle = robe;
      ctx.beginPath();
      ctx.moveTo(a + 8, y + 14);
      ctx.lineTo(a + 22, y + 14);
      ctx.lineTo(a + 30 + sway * 0.4, y + 41);
      ctx.lineTo(a + sway * 0.4, y + 41);
      ctx.closePath();
      ctx.fill();

      // Vertical fabric fold shadows for realism
      ctx.strokeStyle = suora ? 'rgba(255,255,255,0.08)' : 'rgba(40,22,10,0.28)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(a + 11, y + 19);
      ctx.lineTo(a + 8, y + 40);
      ctx.moveTo(a + 19, y + 19);
      ctx.lineTo(a + 22, y + 40);
      ctx.stroke();

      if (suora) {
        // Fluttering black veil
        ctx.fillStyle = '#15141c';
        ctx.beginPath();
        ctx.moveTo(a + 3, y + 8);
        ctx.quadraticCurveTo(a + 15, y - 5, a + 27, y + 8);
        ctx.lineTo(a + 29 - sway * 0.8, y + 25);
        ctx.quadraticCurveTo(a + 15, y + 20, a + 1 - sway * 0.8, y + 25);
        ctx.closePath();
        ctx.fill();

        // Starched white guimpe bib & crisp headband wimple
        ctx.fillStyle = '#f6f4ef';
        ctx.beginPath();
        ctx.moveTo(a + 7, y + 16);
        ctx.lineTo(a + 23, y + 16);
        ctx.quadraticCurveTo(a + 15, y + 26, a + 7, y + 16);
        ctx.fill();

        ctx.beginPath();
        ctx.ellipse(a + 15, y + 11, 9.2, 8.6, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Franciscan cowl hood collar
        ctx.fillStyle = '#5e3d21';
        ctx.beginPath();
        ctx.moveTo(a + 5, y + 15);
        ctx.quadraticCurveTo(a + 15, y + 23, a + 25, y + 15);
        ctx.lineTo(a + 22, y + 12);
        ctx.lineTo(a + 8, y + 12);
        ctx.closePath();
        ctx.fill();

        // Hair ring & realistic rounded tonsure
        ctx.fillStyle = '#52341b';
        ctx.beginPath();
        ctx.arc(a + 15, y + 10, 9.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ebc098';
        ctx.beginPath();
        ctx.ellipse(a + 15, y + 4.5, 5.2, 2.8, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Shaded warm face
      const face = ctx.createRadialGradient(a + 13.5, y + 11, 1.5, a + 15, y + 12.5, 8);
      face.addColorStop(0, '#fae0c4');
      face.addColorStop(1, '#d9a176');
      ctx.fillStyle = face;
      ctx.beginPath();
      ctx.ellipse(a + 15, y + 12.5, 7, 6.8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rosy cheeks & shaded eyebrows/eyes
      ctx.fillStyle = 'rgba(218, 105, 105, 0.34)';
      ctx.beginPath();
      ctx.arc(a + 10.6, y + 14.3, 1.7, 0, Math.PI * 2);
      ctx.arc(a + 19.4, y + 14.3, 1.7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#241a15';
      ctx.fillRect(a + 11, y + 10.2, 3, 1);
      ctx.fillRect(a + 16.5, y + 10.2, 3, 1);
      ctx.fillStyle = '#111';
      ctx.fillRect(a + 11.4, y + 11.6, 2, 2.6);
      ctx.fillRect(a + 17.2, y + 11.6, 2, 2.6);

      // Subtle nose bridge & mouth
      ctx.fillStyle = '#b97b55';
      ctx.fillRect(a + 14.5, y + 12.8, 1.3, 2);
      ctx.fillStyle = '#8c4b3b';
      ctx.fillRect(a + 13, y + 16.2, 4.2, 1.1);

      if (suora) {
        // Silver cross on delicate chain
        ctx.strokeStyle = '#d4d8e2';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(a + 11.5, y + 18);
        ctx.lineTo(a + 15, y + 23);
        ctx.lineTo(a + 18.5, y + 18);
        ctx.stroke();

        ctx.fillStyle = '#e8ecf4';
        ctx.fillRect(a + 14.2, y + 22.8, 1.6, 8);
        ctx.fillRect(a + 12.2, y + 25, 5.6, 1.5);
      } else {
        // Braided white Franciscan rope cincture belt with hanging knot tassel
        ctx.fillStyle = '#ede4d0';
        ctx.fillRect(a + 6.5, y + 27.5, 17, 2.3);
        ctx.fillRect(a + 18, y + 28, 2.1, 10);
        ctx.beginPath();
        ctx.arc(a + 19, y + 33, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      this.drawEnemyHpPips(ctx, a + 15, y - 6, e);
      return;
    }

    if (e.f === 1) {
      if ((e.i || 0) % 8 > 4) return;
      // Bouncing kitchen utensils (whisk, wooden ladle, or chef's spatula) replacing old pink beans
      const cx = a + 15;
      const cy = 359 - q;
      const utensilKind = Math.abs(Math.round(e.a)) % 3;
      const tilt = Math.sin(tick * 0.14 + e.a) * 0.18;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);

      if (utensilKind === 0) {
        // Gleaming stainless steel balloon whisk
        const hGrad = ctx.createLinearGradient(-4, 4, 4, 21);
        hGrad.addColorStop(0, '#c78c52');
        hGrad.addColorStop(1, '#754721');
        ctx.fillStyle = hGrad;
        ctx.beginPath();
        ctx.roundRect(-3.6, 4, 7.2, 17, 3);
        ctx.fill();
        ctx.fillStyle = '#cfd5df';
        ctx.fillRect(-4.2, 2, 8.4, 3);

        // Wire balloon loops
        ctx.strokeStyle = '#d9e0ea';
        ctx.lineWidth = 1.8;
        for (const spread of [-10, -5, 0, 5, 10]) {
          ctx.beginPath();
          ctx.moveTo(0, 2);
          ctx.bezierCurveTo(spread * 1.4, -12, spread * 0.9, -21, 0, -21);
          ctx.stroke();
        }
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(0, 1);
        ctx.bezierCurveTo(-11, -12, -7, -19, 0, -20);
        ctx.stroke();
      } else if (utensilKind === 1) {
        // Classic copper & wood kitchen soup ladle
        const sGrad = ctx.createLinearGradient(-3, -18, 3, 18);
        sGrad.addColorStop(0, '#e2e8f2');
        sGrad.addColorStop(0.5, '#9ea6b3');
        sGrad.addColorStop(1, '#585f6b');
        ctx.fillStyle = sGrad;
        ctx.beginPath();
        ctx.roundRect(-2.5, -20, 5, 32, 2);
        ctx.fill();
        // Hanging loop
        ctx.strokeStyle = '#cfd5df';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, -20, 3, 0, Math.PI * 2);
        ctx.stroke();
        // Deep rounded bowl
        const bGrad = ctx.createRadialGradient(-3, 11, 2, 0, 14, 12);
        bGrad.addColorStop(0, '#ffd4b0');
        bGrad.addColorStop(0.45, '#c9713b');
        bGrad.addColorStop(1, '#612d13');
        ctx.fillStyle = bGrad;
        ctx.beginPath();
        ctx.ellipse(0, 14, 11.5, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3b2416';
        ctx.beginPath();
        ctx.ellipse(0, 11.5, 9, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Slotted stainless spatula with red handle
        const hGrad = ctx.createLinearGradient(-3.5, 4, 3.5, 21);
        hGrad.addColorStop(0, '#f03e4d');
        hGrad.addColorStop(1, '#991522');
        ctx.fillStyle = hGrad;
        ctx.beginPath();
        ctx.roundRect(-3.6, 5, 7.2, 16, 3);
        ctx.fill();
        ctx.fillStyle = '#cfd5df';
        ctx.fillRect(-1.8, -4, 3.6, 10);
        // Slotted paddle blade
        const blade = ctx.createLinearGradient(-11, -22, 11, -3);
        blade.addColorStop(0, '#eef2f7');
        blade.addColorStop(1, '#8c94a3');
        ctx.fillStyle = blade;
        ctx.beginPath();
        ctx.roundRect(-10.5, -21, 21, 17, 2.5);
        ctx.fill();
        ctx.fillStyle = '#3d434f';
        for (const sx of [-5.5, 0, 5.5]) {
          ctx.fillRect(sx - 1.1, -18, 2.2, 11);
        }
      }

      ctx.restore();
      this.drawEnemyHpPips(ctx, a + 15, y - 8, e);
      return;
    }

    // Garden gnome
    if ((e.i || 0) % 8 > 4) return;
    const gy = 338;
    ctx.fillStyle = '#3a2618';
    ctx.fillRect(a + 2, gy + 36, 11, 6);
    ctx.fillRect(a + 17, gy + 36, 11, 6);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#fff' : '#d0202e';
      ctx.fillRect(a + 2, gy + 22 + i * 3, 26, 3);
    }
    ctx.fillStyle = '#1c3f94';
    ctx.fillRect(a + 2, gy + 22, 12, 9);
    ctx.fillStyle = '#f2bd93';
    ctx.beginPath();
    ctx.arc(a + 15, gy + 16, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(a + 6, gy + 18);
    ctx.lineTo(a + 24, gy + 18);
    ctx.lineTo(a + 15, gy + 32);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1c3f94';
    ctx.beginPath();
    ctx.moveTo(a + 4, gy + 12);
    ctx.lineTo(a + 26, gy + 12);
    ctx.lineTo(a + 15, gy - 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d0202e';
    ctx.fillRect(a + 5, gy + 9, 20, 4);
    ctx.fillStyle = e.aggro ? '#ff2a4b' : '#111';
    ctx.fillRect(a + 11, gy + 14, 2, 3);
    ctx.fillRect(a + 18, gy + 14, 2, 3);
    this.drawEnemyHpPips(ctx, a + 15, gy - 14, e);
  }

  private drawEnemyHpPips(ctx: CanvasRenderingContext2D, cx: number, topY: number, e: Enemy): void {
    if (e.maxHp <= 1) return;
    const pipW = 6;
    const gap = 3;
    const totalW = e.maxHp * pipW + (e.maxHp - 1) * gap;
    const startX = cx - totalW / 2;
    for (let i = 0; i < e.maxHp; i++) {
      const px = startX + i * (pipW + gap);
      ctx.fillStyle = 'rgba(12,10,18,0.75)';
      ctx.fillRect(px - 1, topY - 1, pipW + 2, 5);
      ctx.fillStyle = i < e.hp ? (e.aggro ? '#ff4d6d' : '#ffd166') : 'rgba(255,255,255,0.22)';
      ctx.fillRect(px, topY, pipW, 3);
    }
  }

  private drawShot(
    ctx: CanvasRenderingContext2D,
    s: Shot,
    isConvent: boolean,
    isBroken = false
  ): void {
    if (s.kind === 'shock') {
      // Sweeping ground shockwave ring
      const sg = ctx.createRadialGradient(s.x, s.y, 2, s.x, s.y, s.r + 6);
      sg.addColorStop(0, '#fff7cc');
      sg.addColorStop(0.5, isBroken ? '#38bdf8' : isConvent ? '#ff4d6d' : '#ffb703');
      sg.addColorStop(1, 'rgba(255,100,60,0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(s.x, s.y + 4, s.r + 6, s.r * 0.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.x, s.y + 2, s.r * 0.65, Math.PI, Math.PI * 2);
      ctx.stroke();
      return;
    }

    if (s.kind === 'error') {
      const r = s.r || 9;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#f43f5e';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.6;
      ctx.fillRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44);
      ctx.strokeRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44);
      ctx.restore();
      return;
    }

    const r = s.r || 10;
    const g = ctx.createRadialGradient(s.x - 2, s.y - 2, 1, s.x, s.y, r + 2);
    g.addColorStop(0, '#fff');
    g.addColorStop(1, s.kind === 'bolt' || isConvent ? '#ffbe44' : '#dce6f7');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(s.x - Math.sign(s.v || 1) * (r * 0.6), s.y + 1, Math.max(3, r * 0.45), 0, Math.PI * 2);
    ctx.fill();
  }

  private drawPlayerShot(ctx: CanvasRenderingContext2D, ps: PlayerShot): void {
    const dir = Math.sign(ps.v || 1);
    ctx.save();
    // Bright tracer streak
    const trail = ctx.createLinearGradient(ps.x - dir * 24, ps.y, ps.x, ps.y);
    trail.addColorStop(0, 'rgba(255, 220, 120, 0)');
    trail.addColorStop(1, 'rgba(255, 232, 140, 0.85)');
    ctx.strokeStyle = trail;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ps.x - dir * 24, ps.y);
    ctx.lineTo(ps.x, ps.y);
    ctx.stroke();

    // Glowing golden bolt head
    const g = ctx.createRadialGradient(ps.x, ps.y, 1, ps.x, ps.y, ps.r + 4);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, '#ffd452');
    g.addColorStop(1, 'rgba(255, 130, 40, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(ps.x, ps.y, ps.r + 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff9d6';
    ctx.beginPath();
    ctx.arc(ps.x, ps.y, ps.r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawWoman(ctx: CanvasRenderingContext2D, a: number, view: RenderContextState): void {
    ctx.save();
    ctx.translate(a, 320);
    if (view.state === 'entra') ctx.scale(-1, 1);

    ctx.fillStyle = '#c99a7a';
    ctx.fillRect(-7, 48, 5, 12);
    ctx.fillRect(3, 48, 5, 12);

    const dress = ctx.createLinearGradient(-15, 24, 15, 50);
    dress.addColorStop(0, '#ec3b7a');
    dress.addColorStop(1, '#9c1b47');
    ctx.fillStyle = dress;
    ctx.beginPath();
    ctx.moveTo(-7, 24);
    ctx.lineTo(7, 24);
    ctx.lineTo(15, 50);
    ctx.lineTo(-15, 50);
    ctx.closePath();
    ctx.fill();

    // Blonde hair
    const hair = ctx.createLinearGradient(-13, 4, 13, 32);
    hair.addColorStop(0, '#caa154');
    hair.addColorStop(1, '#8c692a');
    ctx.fillStyle = hair;
    ctx.fillRect(-13, 8, 26, 24);
    ctx.beginPath();
    ctx.arc(0, 10, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f2bd93';
    ctx.beginPath();
    ctx.arc(-1, 16, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#a8823f';
    ctx.fillRect(-11, 4, 21, 7);
    ctx.fillStyle = '#111';
    ctx.fillRect(-7, 13, 3, 3);
    ctx.fillStyle = '#c0203c';
    ctx.fillRect(-10, 20, 6, 3);
    ctx.restore();

    // Wrought-iron prison bars while captive
    if (!view.isFreed) {
      for (let i = -24; i <= 24; i += 12) {
        const bg = ctx.createLinearGradient(a + i, 296, a + i + 4, 296);
        bg.addColorStop(0, '#222');
        bg.addColorStop(0.5, '#686e7a');
        bg.addColorStop(1, '#1a1a1f');
        ctx.fillStyle = bg;
        ctx.fillRect(a + i, 296, 4, 84);
      }
    }
  }

  private drawPortal(ctx: CanvasRenderingContext2D, a: number): void {
    const t = performance.now() / 1000;
    ctx.save();
    ctx.translate(a, 325);
    ctx.scale(0.8, 1);

    const glow = ctx.createRadialGradient(0, 0, 12, 0, 0, 74);
    glow.addColorStop(0, 'rgba(255,255,255,0.4)');
    glow.addColorStop(1, 'rgba(80,120,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.fill();

    for (let r = 60 + ((t * 24) % 16); r > 0; r -= 8) {
      ctx.fillStyle = Math.floor((r - ((t * 24) % 16)) / 8) % 2 ? '#111118' : '#ffffff';
      ctx.beginPath();
      ctx.arc(
        Math.sin(t * 3 + r / 14) * 4,
        Math.cos(t * 3 + r / 14) * 4,
        r,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();
  }

  private drawWineShield(ctx: CanvasRenderingContext2D, p: Player, tick: number): void {
    const side = p.f >= 0 ? -1 : 1;
    const gx = p.x + 14 + side * 24;
    const gy = p.y + 8 + Math.sin(tick * 0.08) * 5;
    const tilt = side * 0.14 + Math.sin(tick * 0.05) * 0.07;

    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(tilt);

    // Subtle protective ruby-gold shimmer halo
    const aura = ctx.createRadialGradient(0, -2, 2, 0, -2, 20);
    aura.addColorStop(0, 'rgba(255, 95, 130, 0.36)');
    aura.addColorStop(0.55, 'rgba(255, 220, 140, 0.16)');
    aura.addColorStop(1, 'rgba(255, 80, 110, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -2, 20, 0, Math.PI * 2);
    ctx.fill();

    // Slender crystal base & stem
    ctx.strokeStyle = 'rgba(235, 244, 255, 0.9)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(0, 13);
    ctx.stroke();

    ctx.fillStyle = 'rgba(230, 242, 255, 0.85)';
    ctx.beginPath();
    ctx.ellipse(0, 13.5, 5.5, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Outer crystal bowl glass silhouette
    ctx.fillStyle = 'rgba(235, 245, 255, 0.32)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-6.2, -10.5);
    ctx.lineTo(6.2, -10.5);
    ctx.bezierCurveTo(7.4, -2, 5.8, 4.5, 0, 4.8);
    ctx.bezierCurveTo(-5.8, 4.5, -7.4, -2, -6.2, -10.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Deep ruby red wine inside bowl
    const wineGrad = ctx.createLinearGradient(0, -4, 0, 4.4);
    wineGrad.addColorStop(0, '#ff2e63');
    wineGrad.addColorStop(0.55, '#b80c36');
    wineGrad.addColorStop(1, '#61041b');
    ctx.fillStyle = wineGrad;
    ctx.beginPath();
    ctx.moveTo(-5.7, -3.2);
    ctx.quadraticCurveTo(0, -2.0 + Math.sin(tick * 0.1) * 0.6, 5.7, -3.2);
    ctx.bezierCurveTo(5.6, 1.8, 4.4, 4.1, 0, 4.3);
    ctx.bezierCurveTo(-4.4, 4.1, -5.6, 1.8, -5.7, -3.2);
    ctx.closePath();
    ctx.fill();

    // Crisp rim specular highlight on crystal glass
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.86)';
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3.8, -8);
    ctx.quadraticCurveTo(-4.5, -2.2, -2.4, 2);
    ctx.stroke();

    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
    for (const pt of particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * alpha + 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D, texts: FloatingText[]): void {
    for (const ft of texts) {
      const alpha = Math.max(0, Math.min(1, (ft.life / ft.maxLife) * 1.35));
      ctx.save();
      ctx.globalAlpha = alpha;
      this.drawOutlinedText(ctx, ft.text, ft.x, ft.y, ft.size || 15, 'center', ft.color);
      ctx.restore();
    }
  }

  private drawSkullIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, color: string): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(10, 8, 14, 0.72)';
    ctx.lineWidth = 1.2;

    // Rounded cranium
    ctx.beginPath();
    ctx.arc(0, -1, 5.6, Math.PI * 0.85, Math.PI * 0.15, false);
    ctx.lineTo(3.6, 4.4);
    ctx.quadraticCurveTo(3.6, 6, 2, 6);
    ctx.lineTo(-2, 6);
    ctx.quadraticCurveTo(-3.6, 6, -3.6, 4.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Eye sockets & nose notch
    ctx.fillStyle = '#1b1420';
    ctx.beginPath();
    ctx.arc(-2.1, -0.6, 1.55, 0, Math.PI * 2);
    ctx.arc(2.1, -0.6, 1.55, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, 1.1);
    ctx.lineTo(-0.95, 2.7);
    ctx.lineTo(0.95, 2.7);
    ctx.closePath();
    ctx.fill();

    // Subtle teeth dividers
    ctx.fillStyle = 'rgba(27, 20, 32, 0.75)';
    ctx.fillRect(-1.5, 4.1, 0.9, 1.7);
    ctx.fillRect(0.6, 4.1, 0.9, 1.7);
    ctx.restore();
  }

  private drawHud(ctx: CanvasRenderingContext2D, view: RenderContextState): void {
    const grad = ctx.createLinearGradient(0, 0, 0, 84);
    grad.addColorStop(0, 'rgba(10, 8, 14, 0.8)');
    grad.addColorStop(1, 'rgba(10, 8, 14, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, 84);

    const isBroken = view.lv >= 20;
    const isForbidden = view.lv > 9 && view.lv < 20;
    const itemLabel = isBroken ? 'PC Parts' : isForbidden ? 'Contraband' : 'Lasagna';
    this.drawOutlinedText(
      ctx,
      `${itemLabel} ${view.got}/${view.collectibles.length}`,
      20,
      30,
      19,
      'left'
    );
    this.drawOutlinedText(ctx, `Level ${view.lv + 1}/30`, 400, 30, 19, 'center');
    this.drawOutlinedText(ctx, `Lives ${view.lives}`, 780, 30, 19, 'right');

    // Compact Ammo pips under left HUD
    ctx.save();
    ctx.font = '700 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffe69a';
    ctx.fillText(`Ammo ${view.ammo}/${view.maxAmmo}`, 20, 52);
    for (let i = 0; i < view.maxAmmo; i++) {
      const bx = 94 + i * 11;
      ctx.fillStyle = i < view.ammo ? '#ffd452' : 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.roundRect(bx, 42, 7, 11, 2);
      ctx.fill();
    }

    // Active level perk & lead character badge
    if (view.state === 'play') {
      ctx.textAlign = 'left';
      ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
      const leadTag = isBroken ? (view.leadChar === 'val' ? ' · Val' : ' · Joel') : '';
      if (view.wineShield) {
        ctx.fillStyle = '#ff99bb';
        ctx.fillText(`Wine Shield${leadTag}`, 158, 52);
      } else if (view.hasDoubleJump) {
        ctx.fillStyle = '#ffe08a';
        ctx.fillText(`2x Jump${leadTag}`, 158, 52);
      } else if (isBroken) {
        ctx.fillStyle = '#7dd3fc';
        ctx.fillText(view.leadChar === 'val' ? 'Val leads' : 'Joel leads', 158, 52);
      }
    }

    // Level progress percentage bar (centered beneath Level X/30)
    const levelDef = LEVELS[view.lv];
    const E = levelDef.end;
    const startX = 40;
    const span = Math.max(1, E - startX);
    const rawPct =
      view.state === 'clear' || view.state === 'clue' || view.state === 'ending' || view.state === 'win'
        ? 1
        : Math.max(0, Math.min(1, (view.player.x - startX) / span));
    const pctNum = Math.round(rawPct * 100);
    const progW = 148;
    const progH = 10;
    const progX = 310;
    const progY = 42;

    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.strokeStyle = 'rgba(255,255,255,0.26)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(progX, progY, progW, progH, 5);
    ctx.fill();
    ctx.stroke();

    if (rawPct > 0) {
      const pg = ctx.createLinearGradient(progX, progY, progX + progW, progY);
      if (isBroken) {
        pg.addColorStop(0, '#38bdf8');
        pg.addColorStop(1, '#4ade80');
      } else if (isForbidden) {
        pg.addColorStop(0, '#ff4d6d');
        pg.addColorStop(1, '#ff99bb');
      } else {
        pg.addColorStop(0, '#f59e0b');
        pg.addColorStop(1, '#ffe08a');
      }
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.roundRect(progX, progY, Math.max(6, progW * rawPct), progH, 5);
      ctx.fill();
    }

    // Checkpoint tick marks inside the progress bar
    const cpRatios: { r: number; reached: boolean }[] = [
      { r: Math.max(0, Math.min(1, (levelDef.cp - startX) / span)), reached: view.check },
    ];
    if (levelDef.cp2) {
      cpRatios.push({
        r: Math.max(0, Math.min(1, (levelDef.cp2 - startX) / span)),
        reached: Boolean(view.check2),
      });
    }
    for (const cp of cpRatios) {
      const cx = progX + cp.r * progW;
      ctx.fillStyle = cp.reached ? '#ffe08a' : 'rgba(255,255,255,0.58)';
      ctx.fillRect(cx - 1, progY - 1, 2, progH + 2);
    }

    // Progress percentage readout beside bar
    ctx.textAlign = 'left';
    ctx.font = '700 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = pctNum >= 100 ? '#ffe08a' : '#f7f4ef';
    ctx.fillText(`${pctNum}%`, progX + progW + 8, 51);

    // Compact skull icon + level death count under right HUD
    const deathText = String(view.levelDeaths);
    ctx.font = '700 14px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = view.levelDeaths > 0 ? '#ff9db0' : '#ece8f0';
    ctx.fillText(deathText, 780, 52);
    const numW = ctx.measureText(deathText).width;
    this.drawSkullIcon(ctx, 780 - numW - 14, 46, view.levelDeaths > 0 ? '#f8e6ea' : '#e6e2ea');
    ctx.restore();

    const boss = view.enemies.find((e) => (e.f === 3 || e.f === 4 || e.f === 8) && !e.dead);
    if (view.state === 'play' && boss && Math.abs(view.player.x - boss.x) < 620) {
      const bw = 280;
      const bx = 400 - bw / 2;
      const by = 78;
      const pct = Math.max(0, boss.hp / boss.maxHp);
      ctx.fillStyle = 'rgba(12, 8, 18, 0.8)';
      ctx.beginPath();
      ctx.roundRect(bx - 3, by - 3, bw + 6, 16, 8);
      ctx.fill();
      const bg = ctx.createLinearGradient(bx, by, bx + bw, by);
      if (boss.f === 8) {
        bg.addColorStop(0, '#38bdf8');
        bg.addColorStop(1, '#f43f5e');
      } else {
        bg.addColorStop(0, boss.f === 4 ? '#ff2a5f' : '#ff9f1c');
        bg.addColorStop(1, boss.f === 4 ? '#a4133c' : '#e71d36');
      }
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw * pct, 10, 5);
      ctx.fill();
      this.drawOutlinedText(
        ctx,
        boss.f === 8
          ? 'TOOPSTEEP Spy — Disguised Altar Boy'
          : boss.f === 4
            ? 'Cardinal — Guardian of the Forbidden'
            : 'The Chef — Cream Heretic',
        400,
        72,
        13,
        'center',
        boss.f === 8 ? '#7dd3fc' : '#ffe08a'
      );
      return;
    }

    if (view.state === 'play' && view.player.x > E - 540) {
      if (view.got < view.collectibles.length) {
        this.drawOutlinedText(
          ctx,
          `Go back: ${view.collectibles.length - view.got} missing`,
          400,
          78,
          19,
          'center',
          '#ffe08a'
        );
      } else if (!view.isFreed) {
        const prompt =
          view.lv === 9
            ? 'Defeat the Chef (3 hits)!'
            : view.lv === 19
              ? 'Defeat the Cardinal (3 hits)!'
              : view.lv === 29
                ? 'Defeat the TOOPSTEEP Spy (3 hits)!'
                : 'Defeat the guards to free Val!';
        this.drawOutlinedText(ctx, prompt, 400, 78, 19, 'center', '#ffe08a');
      }
    }
  }

  private drawSpeechBubble(
    ctx: CanvasRenderingContext2D,
    bx: number,
    by: number,
    text: string,
    tailDir = 1,
    speaker?: string
  ): void {
    ctx.save();
    ctx.font = '700 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
    const maxW = 290;
    const words = text.split(' ');
    const lines: string[] = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);

    const bw = Math.min(320, Math.max(120, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 26));
    const lineH = 16;
    const headerH = speaker ? 13 : 0;
    const bh = lines.length * lineH + headerH + 14;
    const rx = Math.max(14, Math.min(CANVAS_WIDTH - bw - 14, bx - bw / 2));
    const ry = Math.max(46, by - bh - 10);

    ctx.fillStyle = 'rgba(255, 252, 245, 0.97)';
    ctx.strokeStyle = '#18141f';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(rx, ry, bw, bh, 11);
    ctx.fill();
    ctx.stroke();

    // Tail triangle
    const tx = Math.max(rx + 18, Math.min(rx + bw - 18, bx));
    ctx.beginPath();
    ctx.moveTo(tx - 6, ry + bh - 1);
    ctx.lineTo(tx + tailDir * 6, ry + bh + 9);
    ctx.lineTo(tx + 8, ry + bh - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (speaker) {
      ctx.font = '800 10px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = '#0369a1';
      ctx.fillText(speaker.toUpperCase(), rx + bw / 2, ry + 11);
    }
    ctx.font = '700 12.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#16121d';
    lines.forEach((l, idx) => {
      ctx.fillText(l, rx + bw / 2, ry + headerH + 14 + idx * lineH);
    });
    ctx.restore();
  }

  private drawClueCutscene(ctx: CanvasRenderingContext2D, view: RenderContextState): void {
    const clue = view.activeClue;
    if (!clue) return;
    const t = view.clueTime || 0;

    this.drawBrokenBackdrop(ctx, t * 10, view.tick);
    this.drawSolid(ctx, 0, 380, 800, 70, undefined, false, 0, true);
    this.drawAmbientMotes(ctx, false, view.tick, true);

    // Letterbox bars
    ctx.fillStyle = 'rgba(6, 12, 24, 0.82)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, 42);
    ctx.fillRect(0, CANVAS_HEIGHT - 84, CANVAS_WIDTH, 84);

    // Draw Joel, Val & the colleague/friend
    ctx.save();
    ctx.translate(210, 320);
    this.drawHeroBody(ctx, false, t);
    ctx.restore();

    ctx.save();
    ctx.translate(310, 320);
    this.drawEndingWoman(ctx, false, false);
    ctx.restore();

    ctx.save();
    ctx.translate(545, 324);
    ctx.scale(1.15, 1.15);
    this.drawMiniFriend(ctx, clue.hair, clue.suit, clue.accent, Boolean(clue.glasses), view.tick * 0.4);
    ctx.restore();

    // Crisp comic dialogue sequence
    if (t < 4.5) {
      this.drawSpeechBubble(ctx, 535, 305, clue.line, -1, `${clue.name} · ${clue.role}`);
    } else {
      this.drawSpeechBubble(ctx, 310, 302, clue.valLine, 1, 'Val');
    }

    // Header & footer text
    ctx.textAlign = 'left';
    ctx.font = '700 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`Broken World · Clue from ${clue.name}`, 22, 26);

    this.drawOutlinedText(
      ctx,
      t < 4.5
        ? `${clue.name} shares a secret clue about the altar boy!`
        : 'Another piece of the TOOPSTEEP conspiracy clicks into place…',
      400,
      410,
      18,
      'center',
      '#ffffff'
    );
    ctx.font = '500 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.fillText('Tap or press Enter to continue to the next level', 400, 434);
  }

  private drawBrokenIntroCutscene(ctx: CanvasRenderingContext2D, view: RenderContextState): void {
    const t = view.introTime;
    const isCyberPhase = t >= 7.0;

    ctx.save();
    if (t > 4.35 && t < 4.95) {
      const sh = (1 - (t - 4.35) / 0.6) * 8;
      ctx.translate(Math.sin(t * 95) * sh, Math.cos(t * 78) * sh);
    }

    if (isCyberPhase) {
      this.drawBrokenBackdrop(ctx, (t - 7) * 14, view.tick);
      this.drawSolid(ctx, 0, 380, 800, 70, undefined, false, 0, true);
      this.drawAmbientMotes(ctx, false, view.tick, true);
    } else {
      this.drawConventBackdrop(ctx, t * 12, view.tick);
      this.drawSolid(ctx, 0, 380, 800, 70, undefined, true, 0, false);
      this.drawAmbientMotes(ctx, true, view.tick, false);
      // Solid brick wall on the right for the altar boy to crash into!
      ctx.fillStyle = '#3b1520';
      ctx.fillRect(685, 130, 115, 250);
      ctx.strokeStyle = '#ff4d6d';
      ctx.lineWidth = 3;
      ctx.strokeRect(685, 130, 115, 250);
    }

    // Letterbox bars
    ctx.fillStyle = 'rgba(8, 6, 16, 0.78)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, 42);
    ctx.fillRect(0, CANVAS_HEIGHT - 84, CANVAS_WIDTH, 84);

    if (!isCyberPhase) {
      // Joel & Val together just after escaping the Cardinal
      ctx.save();
      ctx.translate(185, 320);
      this.drawHeroBody(ctx, false, t);
      ctx.restore();

      ctx.save();
      ctx.translate(255, 320);
      this.drawEndingWoman(ctx, false, false);
      ctx.restore();

      // Altar boy steals Joel's glowing laptop and crashes into the wall!
      let boyX = 120;
      let boyY = 328;
      let hasLaptop = true;
      if (t < 2.2) {
        boyX = 90 + (t / 2.2) * 115;
      } else if (t < 4.4) {
        boyX = 205 + ((t - 2.2) / 2.2) * 455;
      } else {
        boyX = 648;
        boyY = 342;
        hasLaptop = false;
      }

      // Draw altar boy in red cassock + white surplice
      ctx.save();
      ctx.translate(boyX, boyY);
      if (t >= 4.4) ctx.rotate(-0.45);
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.moveTo(-11, 14);
      ctx.lineTo(11, 14);
      ctx.lineTo(15, 52);
      ctx.lineTo(-15, 52);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-11, 14, 22, 16);
      ctx.fillStyle = '#f2bd93';
      ctx.beginPath();
      ctx.arc(0, 8, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#291d19';
      ctx.beginPath();
      ctx.arc(0, 5, 9, Math.PI, 0);
      ctx.fill();

      if (hasLaptop && t >= 1.9) {
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.fillRect(6, 18, 22, 15);
        ctx.strokeRect(6, 18, 22, 15);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(9, 21, 16, 9);
      }
      ctx.restore();

      // Shattered flying PC pieces exploding off the wall!
      if (t >= 4.4) {
        const dt = t - 4.4;
        for (let i = 0; i < 8; i++) {
          const ang = Math.PI * 0.65 + (i / 7) * Math.PI * 0.85;
          const spd = 120 + (i % 3) * 55;
          const px = 665 + Math.cos(ang) * spd * dt;
          const py = 330 + Math.sin(ang) * spd * dt - 80 * dt + 140 * dt * dt;
          this.drawPcPart(ctx, px - 17, Math.min(360, py), i, view.tick);
        }
        if (dt < 0.7) {
          this.drawOutlinedText(ctx, 'CRASH!', 650, 260, 32, 'center', '#facc15');
        }
      }

      if (t >= 2.2 && t < 4.4) {
        this.drawSpeechBubble(ctx, 205, 300, 'HEY! That altar boy stole my laptop!', 1, 'Joel');
      } else if (t >= 4.8) {
        this.drawSpeechBubble(ctx, 255, 298, 'It shattered everywhere! We have to recover every piece!', 1, 'Val');
      }
    } else {
      // Iconic comic speech bubble exchange inside the Broken World!
      ctx.save();
      ctx.translate(290, 320);
      this.drawHeroBody(ctx, false, t);
      ctx.restore();

      ctx.save();
      ctx.translate(455, 320);
      ctx.scale(-1, 1);
      this.drawEndingWoman(ctx, false, false);
      ctx.restore();

      if (t < 10.6) {
        this.drawSpeechBubble(
          ctx,
          460,
          298,
          'If he was an altar boy, why does everything look like this?',
          -1,
          'Val'
        );
      } else {
        this.drawSpeechBubble(ctx, 295, 298, 'Let’s find out.', 1, 'Joel');
      }
    }

    ctx.restore();

    // Header & captions
    ctx.textAlign = 'left';
    ctx.font = '700 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('Broken World · Opening Scene', 22, 26);

    let caption = '';
    if (t < 2.2) caption = 'While Joel saved Val, one of the Cardinal’s altar boys swiped Joel’s PC!';
    else if (t < 4.4) caption = 'He bolted through the hall with Joel’s priceless laptop…';
    else if (t < 7.0) caption = 'BAM! He slammed into the wall — the PC shattered into glowing pieces!';
    else if (t < 10.6) caption = 'Joel & Val stepped into a strange world of charts, servers, and trading bots.';
    else caption = 'Val leads first — alternating with Joel every floor to recover every part!';

    this.drawOutlinedText(ctx, caption, 400, 412, 17, 'center', '#ffffff');
    ctx.font = '500 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.fillText('Press Enter or click Skip intro to start immediately', 400, 434);
  }

  private drawBrokenEndingCutscene(ctx: CanvasRenderingContext2D, view: RenderContextState): void {
    const t = view.endingTime;

    this.drawBrokenBackdrop(ctx, t * 8, view.tick);
    this.drawCheeringBalcony(ctx, 400, view.tick, t < 3.6);
    this.drawSolid(ctx, 0, 380, 800, 70, undefined, false, 0, true);
    this.drawAmbientMotes(ctx, false, view.tick, true);

    // Letterbox bars
    ctx.fillStyle = 'rgba(6, 12, 24, 0.78)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, 42);
    ctx.fillRect(0, CANVAS_HEIGHT - 84, CANVAS_WIDTH, 84);

    // Defeated TOOPSTEEP Spy lying busted on the right
    ctx.save();
    ctx.translate(615, 360);
    ctx.rotate(1.42);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-16, -24, 24, 48);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-12, -10, 16, 6);
    ctx.restore();
    this.drawOutlinedText(ctx, 'BUSTED!', 618, 326, 15, 'center', '#fb7185');

    // Joel triumphantly in the center
    ctx.save();
    ctx.translate(390, 320);
    this.drawHeroBody(ctx, false, t);
    // Reassembled glowing laptop appears at 3.8s!
    if (t >= 3.8) {
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.2;
      ctx.fillRect(-14, 18, 28, 18);
      ctx.strokeRect(-14, 18, 28, 18);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-10, 21, 20, 12);
    }
    ctx.restore();

    // Shattered PC pieces spiraling back together into Joel's laptop!
    if (t < 4.0) {
      const pull = Math.max(0, 1 - t / 4.0);
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + t * 2.5;
        const rad = 20 + pull * 135;
        this.drawPcPart(
          ctx,
          390 + Math.cos(ang) * rad - 17,
          320 + Math.sin(ang) * rad * 0.65,
          i,
          view.tick
        );
      }
    }

    // Val + friends join Joel on the floor once PC is restored!
    if (t >= 3.6) {
      const slide = Math.min(1, (t - 3.6) / 1.4);
      const valX = 280 + slide * 52;
      ctx.save();
      ctx.translate(valX, 320);
      this.drawEndingWoman(ctx, false, false);
      ctx.restore();

      const crew = [
        { x: 165, hair: '#4a3222', suit: '#233247', accent: '#38bdf8', glasses: true },
        { x: 225, hair: '#8a3428', suit: '#1f2937', accent: '#22c55e' },
        { x: 470, hair: '#201e26', suit: '#2b2433', accent: '#f59e0b' },
        { x: 525, hair: '#1f1924', suit: '#1b2b34', accent: '#f43f5e', glasses: true },
      ];
      crew.forEach((c, idx) => {
        const hop = Math.abs(Math.sin(view.tick * 0.14 + idx)) * 9;
        ctx.save();
        ctx.translate(c.x, 328 - hop);
        ctx.scale(1.12, 1.12);
        this.drawMiniFriend(ctx, c.hair, c.suit, c.accent, Boolean(c.glasses), view.tick + idx * 8);
        ctx.restore();
      });

      // Celebratory confetti bursts!
      for (let i = 0; i < 24; i++) {
        const cx = (i * 41 + view.tick * 1.6) % 800;
        const cy = 60 + ((i * 53 + view.tick * 2.1) % 300);
        ctx.fillStyle = ['#38bdf8', '#4ade80', '#facc15', '#f43f5e', '#c084fc'][i % 5];
        ctx.fillRect(cx, cy, 6, 4);
      }

      if (t >= 4.4 && t < 8.5) {
        this.drawSpeechBubble(ctx, 340, 296, 'You beat TOOPSTEEP and saved the PC!', 1, 'Val');
      } else if (t >= 8.5) {
        this.drawSpeechBubble(ctx, 390, 296, 'Couldn’t have done it without you and the team!', 1, 'Joel');
      }
    }

    ctx.textAlign = 'left';
    ctx.font = '700 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#4ade80';
    ctx.fillText('Broken World · Grand Finale', 22, 26);

    const caption =
      t < 3.6
        ? 'The TOOPSTEEP spy is busted! Joel’s shattered laptop pieces fly back together…'
        : t < 8.4
          ? 'Val and all the friends rush down from the balcony to cheer Joel on!'
          : 'Best of Both Worlds — every world conquered together!';
    this.drawOutlinedText(ctx, caption, 400, 412, 17, 'center', '#ffffff');
    ctx.font = '500 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.fillText('Press Enter or click Continue to proceed', 400, 434);
  }

  private drawIntroCutscene(ctx: CanvasRenderingContext2D, view: RenderContextState): void {
    const world = view.introWorld || 'kitchen';
    if (world === 'broken') {
      this.drawBrokenIntroCutscene(ctx, view);
      return;
    }
    const isForbidden = world === 'forbidden';
    const t = view.introTime; // seconds elapsed in cutscene (0..10.5)

    // Full-color world stage backdrop
    if (isForbidden) {
      this.drawConventBackdrop(ctx, t * 14, view.tick);
      this.drawSolid(ctx, 0, 380, 800, 70, undefined, true, 0);
    } else {
      this.drawKitchenBackdrop(ctx, t * 14, view.tick);
      this.drawSolid(ctx, 0, 380, 800, 70, undefined, false, 0);
    }
    this.drawAmbientMotes(ctx, isForbidden, view.tick);

    // Subtle cinematic top & bottom letterbox bars
    ctx.fillStyle = 'rgba(8, 6, 12, 0.72)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, 42);
    ctx.fillRect(0, CANVAS_HEIGHT - 84, CANVAS_WIDTH, 84);

    // Kitchen scene has an extended back-and-forth argument (grab at 8.5s, ends 12.4s)
    // Forbidden scene grabs at 5.0s, ends 9.6s
    const grabAt = isForbidden ? 5.0 : 8.5;
    const chaseAt = isForbidden ? 7.6 : 10.6;

    // Dramatic grab camera shake
    ctx.save();
    if (t > grabAt && t < grabAt + 0.6) {
      const sh = (1 - (t - grabAt) / 0.6) * 5;
      ctx.translate(Math.sin(t * 90) * sh, Math.cos(t * 70) * sh);
    }

    // Determine animated character positions
    const joelX = t < chaseAt ? 185 : Math.min(370, 185 + (t - chaseAt) * 140);
    const joelY =
      t > chaseAt + 0.45 && t < chaseAt + 1.05
        ? 320 - Math.sin(((t - (chaseAt + 0.45)) / 0.6) * Math.PI) * 32
        : 320;
    let womanX = 278;
    let villainX = 560;

    if (t < 1.9) {
      villainX = 760 - (t / 1.9) * 290;
    } else if (t < grabAt) {
      // Lively heated gesturing during the argument!
      const argAmp = isForbidden ? 6 : 12;
      villainX = 470 + Math.sin(t * 5) * (isForbidden ? 6 : 10);
      womanX = 290 + Math.sin(t * 7) * argAmp * 0.55;
    } else if (t < chaseAt) {
      const k = (t - grabAt) / (chaseAt - grabAt);
      villainX = 470 + k * 255;
      womanX = 395 + k * 270;
    } else {
      villainX = 900;
      womanX = 900;
    }

    // Portal glows open as villain escapes
    if (t > grabAt - 0.25 && t < chaseAt + 0.6) {
      this.drawPortal(ctx, 710);
    }

    // Kitchen prop: bubbling carbonara pot on wooden table
    if (!isForbidden) {
      ctx.fillStyle = '#6f4620';
      ctx.fillRect(352, 344, 62, 36);
      ctx.fillStyle = '#474c58';
      ctx.beginPath();
      ctx.roundRect(361, 326, 44, 22, 4);
      ctx.fill();
      ctx.fillStyle = '#ffe082';
      ctx.beginPath();
      ctx.ellipse(383, 326, 18, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (t < 2.6) {
      // Soft floating romantic hearts between Joel and the woman before Cardinal bursts in
      for (let i = 0; i < 3; i++) {
        const hy = 308 - ((t * 28 + i * 24) % 72);
        const hx = 228 + i * 16 + Math.sin(t * 3 + i) * 5;
        ctx.fillStyle = '#ff4d84';
        ctx.beginPath();
        ctx.arc(hx - 3.5, hy, 4, 0, Math.PI * 2);
        ctx.arc(hx + 3.5, hy, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(hx - 7.5, hy + 1.5);
        ctx.lineTo(hx + 7.5, hy + 1.5);
        ctx.lineTo(hx, hy + 10);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Draw Joel in his sharp tailored suit
    this.drawHero(ctx, { x: joelX, y: joelY, vx: t > chaseAt ? 4 : 0, vy: 0, g: true, f: 1 });

    // Draw the woman (facing Joel on grab shout, facing villain during argument)
    if (womanX < 840) {
      ctx.save();
      ctx.translate(womanX, 320);
      if (t >= grabAt && t < chaseAt) ctx.scale(-1, 1);
      ctx.fillStyle = '#c99a7a';
      ctx.fillRect(-7, 48, 5, 12);
      ctx.fillRect(3, 48, 5, 12);
      const dress = ctx.createLinearGradient(-15, 24, 15, 50);
      dress.addColorStop(0, '#ec3b7a');
      dress.addColorStop(1, '#9c1b47');
      ctx.fillStyle = dress;
      ctx.beginPath();
      ctx.moveTo(-7, 24);
      ctx.lineTo(7, 24);
      ctx.lineTo(15, 50);
      ctx.lineTo(-15, 50);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#a8823f';
      ctx.fillRect(-13, 8, 26, 24);
      ctx.beginPath();
      ctx.arc(0, 10, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2bd93';
      ctx.beginPath();
      ctx.arc(1, 16, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a8823f';
      ctx.fillRect(-10, 4, 21, 7);
      ctx.fillStyle = '#111';
      ctx.fillRect(4, 13, 3, 3);
      ctx.fillStyle = '#c0203c';
      ctx.fillRect(3, 20, 6, 3);
      ctx.restore();
    }

    // Draw the kidnapper (Chef w/ cream carton OR Cardinal)
    if (villainX < 840) {
      this.drawEnemy(
        ctx,
        { x: villainX, a: villainX, b: villainX, f: isForbidden ? 4 : 3, v: 0, hp: 3, maxHp: 3 },
        isForbidden ? 10 : 0,
        view.tick
      );
      if (!isForbidden && t >= 1.8 && t < grabAt) {
        // Oversized carton of CREAM being brandished toward the carbonara!
        ctx.save();
        ctx.translate(villainX - 18, 326);
        ctx.rotate(-0.45 + Math.sin(t * 5) * 0.14);
        ctx.fillStyle = '#f8f5ec';
        ctx.fillRect(-10, -14, 20, 28);
        ctx.fillStyle = '#2457c9';
        ctx.fillRect(-10, -2, 20, 10);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(-16, 14, 4, 18, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Comic speech bubbles
    const drawBubble = (bx: number, by: number, text: string, tailDir: -1 | 1) => {
      ctx.save();
      ctx.font = '700 13.5px "Plus Jakarta Sans", system-ui, sans-serif';
      const padX = 12;
      const bw = Math.min(330, Math.max(120, ctx.measureText(text).width + padX * 2));
      const bh = 36;
      const rx = Math.max(18, Math.min(CANVAS_WIDTH - bw - 18, bx - bw / 2));
      const ry = by - bh;

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#18141f';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(rx, ry, bw, bh, 12);
      ctx.fill();
      ctx.stroke();

      // Tail
      ctx.beginPath();
      ctx.moveTo(bx - 6, by);
      ctx.lineTo(bx + tailDir * 6, by + 10);
      ctx.lineTo(bx + 8, by);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#16121d';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, rx + bw / 2, ry + bh / 2);
      ctx.restore();
    };

    if (!isForbidden) {
      if (t >= 1.9 && t < 3.55) {
        drawBubble(285, 294, 'HEY! Put that cream DOWN!', -1);
      } else if (t >= 3.55 && t < 5.2) {
        drawBubble(495, 266, 'Cream makes carbonara silky smooth!', 1);
      } else if (t >= 5.2 && t < 6.9) {
        drawBubble(285, 294, 'Eggs & pecorino ONLY! That is a crime!', -1);
      } else if (t >= 6.9 && t < 8.5) {
        drawBubble(495, 266, 'Then come to my kitchen and learn!', 1);
      } else if (t >= 8.5 && t < 10.6) {
        drawBubble(Math.min(540, womanX), 292, 'JOEL! We have a problem!', -1);
      } else if (t >= 10.6) {
        drawBubble(joelX + 24, joelY - 12, 'Hold on — I am coming!', 1);
      }
    } else {
      if (t >= 2.2 && t < 4.9) {
        drawBubble(490, 264, 'You & Joel do forbidden things!', 1);
      } else if (t >= 5.0 && t < 7.6) {
        drawBubble(Math.min(540, womanX), 292, 'JOEL! We have a problem!', -1);
      } else if (t >= 7.6) {
        drawBubble(joelX + 24, joelY - 12, 'Not on my watch!', 1);
      }
    }

    ctx.restore();

    // Subtitle bar & header label
    ctx.textAlign = 'left';
    ctx.font = '600 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = isForbidden ? '#ff99aa' : '#ffe08a';
    ctx.fillText(isForbidden ? 'Forbidden World · Opening Scene' : 'Kitchen World · Opening Scene', 22, 26);

    let caption = '';
    if (!isForbidden) {
      if (t < 1.9) caption = 'Joel and Val were cooking a classic Roman carbonara…';
      else if (t < 5.2) caption = 'The chef reached for a carton of cream — Val exploded!';
      else if (t < 8.5) caption = 'The argument heated up until the furious chef lost his temper!';
      else if (t < 10.6) caption = '“JOEL! We have a problem! He took me to his kitchen!”';
      else caption = 'Joel adjusts his suit and races to rescue Val!';
    } else {
      if (t < 2.2) caption = 'Beneath the stained-glass arches, Joel and Val stole a moment…';
      else if (t < 5.0) caption = '“STOP! You and Joel are doing things you must NOT do!”';
      else if (t < 7.6) caption = '“JOEL! We have a problem! The Cardinal took me away!”';
      else caption = 'Joel straightens his tie and storms into the Forbidden World!';
    }

    this.drawOutlinedText(ctx, caption, 400, 412, 18, 'center', '#ffffff');
    ctx.font = '500 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.fillText('Press Enter or click Skip intro to start immediately', 400, 434);
  }

  /**
   * Dedicated animated Ending Cutscenes:
   * - Kitchen World (after defeating the Chef): Joel frees her, they reunite and HUG warmly.
   * - Forbidden World (after defeating the Cardinal): Joel sweeps her into a dip and they KISS passionately.
   */
  private drawEndingCutscene(ctx: CanvasRenderingContext2D, view: RenderContextState): void {
    const endWorld = view.endingWorld || 'kitchen';
    if (endWorld === 'broken') {
      this.drawBrokenEndingCutscene(ctx, view);
      return;
    }
    const isForbidden = endWorld === 'forbidden';
    const t = view.endingTime;

    // Backdrop with slow romantic pan & cinematic zoom during climax
    const climaxAt = isForbidden ? 4.4 : 4.2;
    const zoomProgress = Math.max(0, Math.min(1, (t - (climaxAt - 1.2)) / 3.8));
    const zoom = 1 + zoomProgress * (isForbidden ? 0.22 : 0.14);

    ctx.save();
    ctx.translate(400, 310);
    ctx.scale(zoom, zoom);
    ctx.translate(-400, -310);

    if (isForbidden) {
      this.drawConventBackdrop(ctx, t * 8, view.tick);
      this.drawSolid(ctx, 0, 380, 800, 70, undefined, true, 0);
    } else {
      this.drawKitchenBackdrop(ctx, t * 8, view.tick);
      this.drawSolid(ctx, 0, 380, 800, 70, undefined, false, 0);
    }
    this.drawAmbientMotes(ctx, isForbidden, view.tick);

    // Warm radiant spotlight halo behind the reunited couple
    const haloAlpha = 0.18 + Math.max(0, Math.min(0.45, (t - 2.6) * 0.15));
    const halo = ctx.createRadialGradient(400, 326, 10, 400, 326, 175);
    if (isForbidden) {
      halo.addColorStop(0, `rgba(255, 115, 160, ${haloAlpha.toFixed(2)})`);
      halo.addColorStop(0.55, `rgba(215, 40, 85, ${(haloAlpha * 0.45).toFixed(2)})`);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else {
      halo.addColorStop(0, `rgba(255, 232, 155, ${haloAlpha.toFixed(2)})`);
      halo.addColorStop(0.55, `rgba(255, 185, 85, ${(haloAlpha * 0.4).toFixed(2)})`);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    }
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Escaping defeated villain flees off right in first 2 seconds
    if (t < 2.2) {
      const villainX = 560 + t * 145;
      this.drawEnemy(
        ctx,
        {
          x: villainX,
          a: villainX,
          b: villainX,
          f: isForbidden ? 4 : 3,
          v: 0,
          hp: 1,
          maxHp: 1,
        },
        isForbidden ? 19 : 9,
        view.tick
      );
    }

    // Dissolving prison bars fading open around the woman
    if (t < 2.0) {
      const fade = Math.max(0, 1 - t / 1.8);
      ctx.save();
      ctx.globalAlpha = fade;
      for (let i = -24; i <= 24; i += 12) {
        ctx.fillStyle = '#4e5563';
        ctx.fillRect(465 + i, 296 - (1 - fade) * 40, 4, 84);
      }
      ctx.restore();
    }

    const approach = Math.max(0, Math.min(1, (t - 1.3) / 2.2));
    const ease = 1 - (1 - approach) * (1 - approach);
    const embraceT = Math.max(0, Math.min(1, (t - climaxAt) / 0.8));

    if (!isForbidden) {
      // --- KITCHEN WORLD FINALE: WARM REUNION & TIGHT HUG ---
      const joelX = 240 + ease * 148;
      const womanX = 465 - ease * 63;
      const sway = embraceT > 0 ? Math.sin(t * 2.8) * 3.5 * embraceT : 0;

      // Ground contact shadow beneath both
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(396, 380, embraceT > 0 ? 28 : 40, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Joel in suit stepping in to hug her
      ctx.save();
      ctx.translate(joelX + sway * 0.5, 320);
      ctx.rotate(embraceT * 0.08);
      this.drawHeroBody(ctx, approach > 0 && approach < 1, t);
      ctx.restore();

      // Woman happily leaping into his arms
      ctx.save();
      const hop = approach > 0.35 && approach < 0.95 ? Math.sin(((approach - 0.35) / 0.6) * Math.PI) * 14 : 0;
      ctx.translate(womanX + sway * 0.5, 320 - hop);
      ctx.rotate(-embraceT * 0.1);
      ctx.scale(-1, 1);
      this.drawEndingWoman(ctx, embraceT > 0.4, false);
      ctx.restore();

      // Intertwined hugging arms wrapped warmly around shoulders & waist!
      if (embraceT > 0.15) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, (embraceT - 0.15) * 1.6);
        // Joel's tailored suit sleeve wrapping gently around her back
        ctx.strokeStyle = '#1b2232';
        ctx.lineWidth = 7.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(joelX + sway * 0.5 + 2, 349);
        ctx.quadraticCurveTo(398 + sway * 0.5, 345, womanX + sway * 0.5 + 9, 351);
        ctx.stroke();
        // Woman's arm hugging around Joel's neck/shoulders
        ctx.strokeStyle = '#f2bd93';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(womanX + sway * 0.5 - 2, 346);
        ctx.quadraticCurveTo(395 + sway * 0.5, 336, joelX + sway * 0.5 - 8, 344);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      // --- FORBIDDEN WORLD FINALE: ROMANTIC DIP & PASSIONATE KISS ---
      const joelX = 250 + ease * 138;
      const womanX = 465 - ease * 62;
      const dip = embraceT;
      const kissPulse = dip > 0.85 ? Math.sin(t * 4.5) * 1.4 : 0;

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.ellipse(396, 380, 32, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Joel leans in tenderly supporting her back
      ctx.save();
      ctx.translate(joelX + dip * 7, 320 + dip * 2);
      ctx.rotate(dip * 0.22 + kissPulse * 0.01);
      this.drawHeroBody(ctx, approach > 0 && approach < 1, t);
      ctx.restore();

      // Woman dipped gracefully in his arms, leaning up into a passionate kiss!
      ctx.save();
      ctx.translate(womanX - dip * 8, 320 + dip * 5);
      ctx.rotate(dip * 0.34 - kissPulse * 0.015);
      ctx.scale(-1, 1);
      this.drawEndingWoman(ctx, true, dip > 0.45);
      ctx.restore();

      // Passionate embrace arms wrapping around each other
      if (dip > 0.1) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, dip * 1.4);
        // Joel's arm supporting her waist in the dip
        ctx.strokeStyle = '#1b2232';
        ctx.lineWidth = 7.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(joelX + dip * 7, 351);
        ctx.quadraticCurveTo(398, 360, womanX - dip * 4 + 8, 356);
        ctx.stroke();
        // Woman's arm draped passionately behind Joel's neck
        ctx.strokeStyle = '#f2bd93';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(womanX - dip * 8, 349);
        ctx.quadraticCurveTo(396, 333, joelX + dip * 7 - 6, 337);
        ctx.stroke();

        // Delicate sparkling glow right where their lips meet
        if (dip > 0.55) {
          const lx = 398;
          const ly = 335;
          const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, 22 + Math.sin(t * 6) * 4);
          lg.addColorStop(0, 'rgba(255, 195, 220, 0.72)');
          lg.addColorStop(1, 'rgba(255, 70, 120, 0)');
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.arc(lx, ly, 26, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // Floating hearts & rose petals / golden sparkles during embrace / passionate kiss
    if (embraceT > 0.25) {
      const count = isForbidden ? 24 : 12;
      for (let i = 0; i < count; i++) {
        const speed = isForbidden ? 34 + (i % 4) * 8 : 26 + (i % 3) * 7;
        const life = (t * speed + i * 29) % 240;
        const hy = 342 - life;
        const hx = 398 + Math.sin(t * 1.9 + i * 1.7) * (38 + (i % 5) * 14) + ((i % 7) - 3) * 16;
        const alpha = Math.max(0, Math.min(1, 1 - life / 240));
        ctx.save();
        ctx.globalAlpha = alpha * 0.92;
        if (isForbidden && i % 2 === 1) {
          // Cascading crimson rose petal
          ctx.translate(hx, hy);
          ctx.rotate(t * 1.4 + i);
          ctx.fillStyle = i % 4 === 1 ? '#ff3366' : '#c9184a';
          ctx.beginPath();
          ctx.ellipse(0, 0, 5.5, 3.2, 0.3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Floating heart
          ctx.fillStyle = isForbidden ? (i % 3 === 0 ? '#ff2a6d' : '#ff6b9e') : '#ff5c8a';
          const s = isForbidden ? 4.8 + (i % 3) * 1.1 : 4.2;
          ctx.beginPath();
          ctx.arc(hx - s * 0.75, hy, s, 0, Math.PI * 2);
          ctx.arc(hx + s * 0.75, hy, s, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(hx - s * 1.7, hy + s * 0.3);
          ctx.lineTo(hx + s * 1.7, hy + s * 0.3);
          ctx.lineTo(hx, hy + s * 2.2);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    }

    ctx.restore();

    // Cinematic letterbox bars
    ctx.fillStyle = 'rgba(8, 6, 12, 0.74)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, 42);
    ctx.fillRect(0, CANVAS_HEIGHT - 84, CANVAS_WIDTH, 84);

    // Speech bubbles synced to story beats
    const drawBubble = (bx: number, by: number, text: string, tailDir: -1 | 1) => {
      ctx.save();
      ctx.font = '700 13.5px "Plus Jakarta Sans", system-ui, sans-serif';
      const bw = Math.min(340, Math.max(125, ctx.measureText(text).width + 24));
      const bh = 36;
      const rx = Math.max(18, Math.min(CANVAS_WIDTH - bw - 18, bx - bw / 2));
      const ry = by - bh;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#18141f';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(rx, ry, bw, bh, 12);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx - 6, by);
      ctx.lineTo(bx + tailDir * 6, by + 10);
      ctx.lineTo(bx + 8, by);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#16121d';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, rx + bw / 2, ry + bh / 2);
      ctx.restore();
    };

    if (!isForbidden) {
      if (t >= 1.6 && t < 4.0) {
        drawBubble(455, 286, 'JOEL! You saved me!', -1);
      } else if (t >= 4.4 && t < 7.0) {
        drawBubble(396, 266, 'No more cream in carbonara — ever!', -1);
      } else if (t >= 7.2 && t < 9.6) {
        drawBubble(404, 266, 'Come here, my hero!', 1);
      }
    } else {
      if (t >= 1.6 && t < 4.1) {
        drawBubble(455, 286, 'You came for me, Joel...', -1);
      } else if (t >= 4.3 && t < 7.2) {
        drawBubble(396, 256, 'Nothing can keep us apart.', 1);
      } else if (t >= 7.4 && t < 10.6) {
        drawBubble(402, 256, 'Best of both worlds.', -1);
      }
    }

    // Header label & caption text
    ctx.textAlign = 'left';
    ctx.font = '600 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = isForbidden ? '#ff99aa' : '#ffe08a';
    ctx.fillText(
      isForbidden ? 'Forbidden World · Ending Scene' : 'Kitchen World · Ending Scene',
      22,
      26
    );

    let caption = '';
    if (!isForbidden) {
      if (t < 2.2) caption = 'The defeated Chef fled — his iron bars crumbled apart!';
      else if (t < 4.2) caption = 'Val spotted Joel and ran straight into his arms…';
      else if (t < 7.8) caption = 'Joel and Val reunited in a warm, joyful embrace!';
      else caption = 'Wait… the convent next door was watching. Forbidden World awaits!';
    } else {
      if (t < 2.2) caption = 'The Cardinal retreated as the crimson hall opened wide!';
      else if (t < 4.4) caption = 'Beneath the stained-glass light, Joel swept Val close…';
      else if (t < 8.4) caption = 'Joel & Val shared a passionate kiss — then an altar boy spied Joel’s laptop!';
      else caption = 'Broken World (21–30) awaits!';
    }

    this.drawOutlinedText(ctx, caption, 400, 412, 18, 'center', '#ffffff');
    ctx.font = '500 12px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.fillText('Press Enter or click Continue to proceed', 400, 434);
  }

  private drawHeroBody(ctx: CanvasRenderingContext2D, walking: boolean, t: number): void {
    const w = walking ? Math.sin(t * 14) * 5.2 : 0;
    const trousers = ctx.createLinearGradient(-10, 42, 10, 60);
    trousers.addColorStop(0, '#232b3d');
    trousers.addColorStop(1, '#11151f');
    ctx.fillStyle = trousers;
    ctx.fillRect(-10 + w, 44, 9, 13);
    ctx.fillRect(1 - w, 44, 9, 13);
    ctx.fillStyle = '#0c0d12';
    ctx.fillRect(-10 + w, 56, 11, 4);
    ctx.fillRect(1 - w, 56, 11, 4);

    const jacket = ctx.createLinearGradient(-13, 23, 13, 47);
    jacket.addColorStop(0, '#2a3347');
    jacket.addColorStop(0.55, '#19202e');
    jacket.addColorStop(1, '#0e131c');
    ctx.fillStyle = jacket;
    ctx.beginPath();
    ctx.roundRect(-13, 23, 26, 23, 4);
    ctx.fill();

    ctx.fillStyle = '#f8f9fc';
    ctx.beginPath();
    ctx.moveTo(-4.5, 23);
    ctx.lineTo(6.5, 23);
    ctx.lineTo(2, 36);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#b01e36';
    ctx.beginPath();
    ctx.moveTo(0.2, 24);
    ctx.lineTo(3.0, 24);
    ctx.lineTo(3.6, 35.5);
    ctx.lineTo(1.6, 38.5);
    ctx.lineTo(-0.4, 35.5);
    ctx.closePath();
    ctx.fill();

    const skin = ctx.createRadialGradient(-2, 12, 2, 0, 15, 13);
    skin.addColorStop(0, '#fcd6b3');
    skin.addColorStop(1, '#dda072');
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(0, 15, 12, 0, Math.PI * 2);
    ctx.fill();

    const hair = ctx.createLinearGradient(-12, 0, 12, 14);
    hair.addColorStop(0, '#ff9c3b');
    hair.addColorStop(0.55, '#e8680a');
    hair.addColorStop(1, '#a63f06');
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(-2, 6, 10, 0, Math.PI * 2);
    ctx.arc(7, 5, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-13, 5, 8, 13);

    // Closed serene eye during kiss/hug
    ctx.fillStyle = '#141418';
    ctx.fillRect(4, 13, 3.5, 1.8);
    ctx.fillStyle = '#a4452c';
    ctx.fillRect(4, 19.5, 6.5, 1.8);
  }

  private drawEndingWoman(ctx: CanvasRenderingContext2D, eyesClosed: boolean, kissing: boolean): void {
    ctx.fillStyle = '#c99a7a';
    ctx.fillRect(-7, 48, 5, 12);
    ctx.fillRect(3, 48, 5, 12);
    const dress = ctx.createLinearGradient(-15, 24, 15, 50);
    dress.addColorStop(0, '#ec3b7a');
    dress.addColorStop(1, '#9c1b47');
    ctx.fillStyle = dress;
    ctx.beginPath();
    ctx.moveTo(-7, 24);
    ctx.lineTo(7, 24);
    ctx.lineTo(15, 50);
    ctx.lineTo(-15, 50);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#caa154';
    ctx.fillRect(-13, 8, 26, 24);
    ctx.beginPath();
    ctx.arc(0, 10, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f2bd93';
    ctx.beginPath();
    ctx.arc(1, 16, 10, 0, Math.PI * 2);
    ctx.fill();

    // Soft romantic blush
    ctx.fillStyle = 'rgba(235, 85, 120, 0.34)';
    ctx.beginPath();
    ctx.arc(3.5, 18.2, 2.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#a8823f';
    ctx.fillRect(-10, 4, 21, 7);

    if (eyesClosed) {
      ctx.fillStyle = '#1b1418';
      ctx.fillRect(3.5, 13.5, 4, 1.6);
    } else {
      ctx.fillStyle = '#111';
      ctx.fillRect(4, 12.5, 3, 3.2);
    }

    ctx.fillStyle = '#c0203c';
    if (kissing) {
      ctx.beginPath();
      ctx.arc(8.5, 19.5, 2.1, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(3.5, 19.5, 6, 2.5);
    }
  }

  private drawStartOverlay(ctx: CanvasRenderingContext2D, _lv: number, tick: number): void {
    ctx.fillStyle = 'rgba(10, 8, 14, 0.44)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    this.drawOutlinedText(ctx, 'Best of Both Worlds', 400, 142, 46, 'center', '#ffe69a');
    this.drawOutlinedText(ctx, '“Joel! We have a problem!”', 400, 186, 22, 'center', '#ffccd8');
    this.drawWrappedText(
      ctx,
      'Choose a world below to watch the story unfold and begin the rescue.',
      232,
      20
    );
    const pulse = 0.74 + Math.sin(tick * 0.08) * 0.26;
    ctx.save();
    ctx.globalAlpha = pulse;
    this.drawOutlinedText(
      ctx,
      'Kitchen (1–10)  ·  Forbidden (11–20)  ·  Broken (21–30)',
      400,
      334,
      17,
      'center',
      '#ffffff'
    );
    ctx.restore();
  }

  private drawClearOverlay(ctx: CanvasRenderingContext2D, lv: number, wait: number): void {
    ctx.fillStyle = 'rgba(8, 6, 12, 0.78)';
    ctx.fillRect(40, 70, 720, 300);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(40, 70, 720, 300);

    this.drawOutlinedText(ctx, 'Level complete!', 400, 124, 34, 'center', '#ffd97d');
    this.drawWrappedText(ctx, FRASI[lv] || '', 186, 25);
    if (wait <= 0) {
      this.drawOutlinedText(ctx, 'Tap to continue', 400, 340, 21, 'center');
    }
  }

  private drawGameOverOverlay(ctx: CanvasRenderingContext2D, lv: number): void {
    ctx.fillStyle = 'rgba(8, 6, 12, 0.72)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    this.drawOutlinedText(ctx, 'Game over', 400, 200, 48, 'center', '#ff6b6b');
    this.drawOutlinedText(ctx, `Tap to retry level ${lv + 1}`, 400, 254, 24, 'center');
  }

  private drawWinOverlay(ctx: CanvasRenderingContext2D, world: WorldId): void {
    const isForbidden = world === 'forbidden';
    const isBroken = world === 'broken';
    ctx.fillStyle = 'rgba(8, 6, 12, 0.72)';
    ctx.fillRect(40, 68, 720, 210);
    ctx.strokeStyle = isBroken
      ? 'rgba(56,189,248,0.55)'
      : isForbidden
        ? 'rgba(255,100,130,0.45)'
        : 'rgba(255,220,120,0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(40, 68, 720, 210);

    this.drawOutlinedText(
      ctx,
      isBroken
        ? 'TOOPSTEEP Busted!'
        : isForbidden
          ? 'Forbidden World Cleared!'
          : 'Kitchen World Cleared!',
      400,
      126,
      40,
      'center',
      isBroken ? '#7dd3fc' : isForbidden ? '#ff99b8' : '#ffd97d'
    );
    this.drawWrappedText(
      ctx,
      isBroken
        ? 'Joel’s laptop is restored, Val and the whole team cheered from the balcony, and TOOPSTEEP is finished!'
        : isForbidden
          ? 'Joel & Val shared a passionate kiss… wait, an altar boy just stole Joel’s laptop! Enter Broken World.'
          : 'Reunited in a warm embrace! No more cream in carbonara… now brave the Forbidden World.',
      188,
      23
    );
  }

  private drawOutlinedText(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    size: number,
    align: CanvasTextAlign = 'center',
    color = '#ffffff'
  ): void {
    ctx.font = `700 ${size}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textAlign = align;
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(10, 8, 14, 0.9)';
    ctx.lineJoin = 'round';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  private drawWrappedText(ctx: CanvasRenderingContext2D, text: string, startY: number, size: number): void {
    let line = '';
    let y = startY;
    for (const word of text.split(' ')) {
      if ((line + word).length > 44) {
        this.drawOutlinedText(ctx, line.trim(), 400, y, size, 'center');
        y += size + 12;
        line = '';
      }
      line += word + ' ';
    }
    if (line.trim()) {
      this.drawOutlinedText(ctx, line.trim(), 400, y, size, 'center');
    }
  }
}

export { getEnemyHeight };
