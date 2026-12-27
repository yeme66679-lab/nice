import { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Skull, Volume2, VolumeX } from 'lucide-react';
import { GameSnapshot, WorldId } from './game/data';
import { ControlKey, LasagnaGameEngine } from './game/engine';

const KEY_MAP: Record<string, ControlKey> = {
  ArrowLeft: 'l',
  KeyA: 'l',
  ArrowRight: 'r',
  KeyD: 'r',
  Space: 'j',
  ArrowUp: 'j',
  KeyW: 'j',
  KeyE: 's',
  KeyZ: 's',
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<LasagnaGameEngine | null>(null);
  const lastTapRef = useRef<number>(0);

  const [snapshot, setSnapshot] = useState<GameSnapshot>({
    state: 'start',
    lv: 0,
    lives: 3,
    got: 0,
    total: 0,
    ammo: 5,
    maxAmmo: 5,
    levelDeaths: 0,
    wineShield: false,
    hasDoubleJump: true,
    muted: false,
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [fitScreen, setFitScreen] = useState(false);
  const [dataCode, setDataCode] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const dataBoxRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new LasagnaGameEngine(canvas, (snap) => {
      setSnapshot(snap);
    });
    engineRef.current = engine;
    engine.startLoop();

    const syncSize = () => {
      engine.resizeCanvas();
    };
    const onOrientationChange = () => {
      syncSize();
      window.setTimeout(syncSize, 120);
      window.setTimeout(syncSize, 320);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
      if (e.code === 'Enter') {
        engine.go();
        return;
      }
      if (e.code === 'KeyE' || e.code === 'KeyZ') {
        if (!e.repeat) {
          engine.shoot();
        }
        e.preventDefault();
        return;
      }
      const mapped = KEY_MAP[e.code];
      if (mapped) {
        engine.setKey(mapped, true);
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const mapped = KEY_MAP[e.code];
      if (mapped) {
        engine.setKey(mapped, false);
      }
    };
    const onBlur = () => engine.clearKeys();

    const unlockAudio = () => {
      engine.unlockAudio();
    };
    const onVisibilityChange = () => {
      if (!document.hidden) {
        engine.unlockAudio();
      }
    };

    window.addEventListener('resize', syncSize);
    window.addEventListener('orientationchange', onOrientationChange);
    window.visualViewport?.addEventListener('resize', syncSize);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('touchstart', unlockAudio, { passive: true });
    window.addEventListener('touchend', unlockAudio, { passive: true });
    window.addEventListener('pointerdown', unlockAudio, { passive: true });
    window.addEventListener('click', unlockAudio, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('resize', syncSize);
      window.removeEventListener('orientationchange', onOrientationChange);
      window.visualViewport?.removeEventListener('resize', syncSize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('touchstart', unlockAudio);
      window.removeEventListener('touchend', unlockAudio);
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('click', unlockAudio);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Re-sync canvas resolution whenever Fit-to-Screen mode toggles
  useEffect(() => {
    const id = window.setTimeout(() => {
      engineRef.current?.resizeCanvas();
    }, 60);
    return () => window.clearTimeout(id);
  }, [fitScreen]);

  const toggleMenu = (open: boolean) => {
    setMenuOpen(open);
    setStatusMsg('');
    engineRef.current?.setMenuOpen(open);
  };

  const handleSave = () => {
    const res = engineRef.current?.saveToStorage();
    if (res) setStatusMsg(res.message);
  };

  const handleLoad = () => {
    if (engineRef.current?.loadFromStorage()) {
      toggleMenu(false);
    } else {
      setStatusMsg('No saved game found.');
    }
  };

  const handleExport = () => {
    const data = engineRef.current?.serialize();
    if (!data) {
      setStatusMsg('Start a game before exporting.');
      return;
    }
    setDataCode(data);
    setStatusMsg('Copy the code and keep it.');
    window.setTimeout(() => dataBoxRef.current?.select(), 20);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(data).then(
        () => setStatusMsg('Code copied.'),
        () => {}
      );
    }
  };

  const handleImport = () => {
    if (engineRef.current?.applySave(dataCode)) {
      toggleMenu(false);
    } else {
      setStatusMsg('Paste a valid code in the box.');
    }
  };

  const handleNewGame = () => {
    engineRef.current?.newGame();
    toggleMenu(false);
  };

  const handleStartWorld = (world: WorldId) => {
    engineRef.current?.startWorld(world);
    toggleMenu(false);
  };

  const handleCanvasPointerDown = () => {
    const now = performance.now();
    if (now - lastTapRef.current < 320) {
      // Double-tap anywhere on the canvas toggles Fit-to-Screen mode cleanly
      setFitScreen((prev) => !prev);
      lastTapRef.current = 0;
      return;
    }
    lastTapRef.current = now;
    if (snapshot.state !== 'start') {
      engineRef.current?.go();
    }
  };

  const bindTouchKey = (key: ControlKey) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore on browsers that reject synthetic pointer capture
      }
      if (snapshot.state === 'clear' || snapshot.state === 'over') {
        engineRef.current?.go();
      }
      engineRef.current?.setKey(key, true);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
      engineRef.current?.setKey(key, false);
    },
    onPointerCancel: () => engineRef.current?.setKey(key, false),
  });

  const isBroken = snapshot.lv >= 20;
  const isConvent = snapshot.lv > 9 && snapshot.lv < 20;
  const worldLabel = isBroken ? 'Broken World' : isConvent ? 'Forbidden World' : 'Kitchen World';
  const perkLabel = snapshot.wineShield
    ? 'Wine Shield active'
    : snapshot.hasDoubleJump
      ? 'Double Jump active'
      : 'Shield used';

  // Reusable ergonomic controller bar: large side-by-side arrows on left, Jump over Shoot on right
  const renderControls = (overlayMode: boolean) => (
    <div
      className={
        overlayMode
          ? 'absolute inset-x-0 bottom-0 z-30 flex items-end justify-between gap-3 px-3 pb-3 pt-2 pointer-events-none'
          : 'flex items-stretch justify-between gap-3 pt-1'
      }
    >
      {/* Left side: BIG thumb-friendly side-by-side Left / Right buttons */}
      <div
        className={`pointer-events-auto grid grid-cols-2 gap-2.5 ${
          overlayMode ? 'w-[196px] sm:w-[224px]' : 'flex-[1.35]'
        }`}
      >
        <button
          type="button"
          aria-label="Left"
          {...bindTouchKey('l')}
          className={`flex items-center justify-center rounded-2xl border font-bold transition-colors touch-none cursor-pointer ${
            overlayMode
              ? 'min-h-[86px] sm:min-h-[76px] text-4xl border-white/30 bg-[#141218]/72 backdrop-blur-sm active:bg-[#f3f1ee] active:text-[#141218]'
              : 'min-h-[116px] sm:min-h-[88px] text-5xl sm:text-4xl border-white/25 bg-white/[0.08] hover:bg-white/[0.14] active:bg-[#f3f1ee] active:text-[#141218]'
          }`}
        >
          ◀
        </button>
        <button
          type="button"
          aria-label="Right"
          {...bindTouchKey('r')}
          className={`flex items-center justify-center rounded-2xl border font-bold transition-colors touch-none cursor-pointer ${
            overlayMode
              ? 'min-h-[86px] sm:min-h-[76px] text-4xl border-white/30 bg-[#141218]/72 backdrop-blur-sm active:bg-[#f3f1ee] active:text-[#141218]'
              : 'min-h-[116px] sm:min-h-[88px] text-5xl sm:text-4xl border-white/25 bg-white/[0.08] hover:bg-white/[0.14] active:bg-[#f3f1ee] active:text-[#141218]'
          }`}
        >
          ▶
        </button>
      </div>

      {/* Right side: BIG Jump on top, BIG Shoot directly below Jump */}
      <div
        className={`pointer-events-auto flex flex-col gap-2 ${
          overlayMode ? 'w-[156px] sm:w-[186px]' : 'flex-1 max-w-[320px]'
        }`}
      >
        <button
          type="button"
          {...bindTouchKey('j')}
          className={`w-full rounded-2xl border font-bold transition-colors touch-none cursor-pointer ${
            overlayMode
              ? 'min-h-[62px] sm:min-h-[54px] text-xl border-white/30 bg-[#141218]/74 backdrop-blur-sm active:bg-[#f3f1ee] active:text-[#141218]'
              : 'min-h-[64px] sm:min-h-[52px] text-2xl sm:text-xl border-white/28 bg-white/[0.11] hover:bg-white/[0.18] active:bg-[#f3f1ee] active:text-[#141218]'
          }`}
        >
          Jump
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            engineRef.current?.shoot();
          }}
          className={`w-full rounded-2xl border font-bold transition-colors touch-none cursor-pointer flex items-center justify-center gap-2 ${
            overlayMode ? 'min-h-[50px] sm:min-h-[44px] text-base backdrop-blur-sm' : 'min-h-[52px] sm:min-h-[42px] text-lg sm:text-base'
          } ${
            snapshot.ammo > 0
              ? 'border-[#ffd452]/65 bg-[#ffd452]/22 hover:bg-[#ffd452]/30 active:bg-[#ffd452] active:text-[#141218] text-[#fff0bf]'
              : 'border-white/15 bg-white/[0.05] text-[#9b95a6]'
          }`}
        >
          <span>Shoot</span>
          <span className="text-sm font-semibold opacity-95 tabular-nums">
            {snapshot.ammo}/{snapshot.maxAmmo}
          </span>
        </button>
      </div>
    </div>
  );

  // Reusable world choice buttons for Start screen (desktop overlay & mobile below-canvas strip)
  const renderStartWorldButtons = (stackedMobile: boolean) => (
    <div
      className={
        stackedMobile
          ? 'grid grid-cols-1 gap-2.5 sm:hidden pt-1'
          : 'hidden sm:flex absolute inset-x-0 bottom-[8%] z-20 items-center justify-center gap-2.5 px-3 flex-wrap'
      }
    >
      <button
        type="button"
        onClick={() => handleStartWorld('kitchen')}
        className="min-w-[180px] min-h-[54px] sm:min-h-[44px] px-4 py-2.5 rounded-xl border border-[#ffe08a]/75 bg-[#2b1f14]/92 hover:bg-[#3f2c1a] active:bg-[#523920] text-[#fff4d1] font-bold sm:font-semibold text-sm sm:text-base shadow-lg transition-colors cursor-pointer touch-manipulation whitespace-nowrap"
      >
        Kitchen · 1–10
      </button>
      <button
        type="button"
        onClick={() => handleStartWorld('forbidden')}
        className="min-w-[180px] min-h-[54px] sm:min-h-[44px] px-4 py-2.5 rounded-xl border border-[#ff4d63]/80 bg-[#3d0a12]/94 hover:bg-[#5c101b] active:bg-[#781523] text-[#ffe8ec] font-bold sm:font-semibold text-sm sm:text-base shadow-lg transition-colors cursor-pointer touch-manipulation whitespace-nowrap"
      >
        Forbidden · 11–20
      </button>
      <button
        type="button"
        onClick={() => handleStartWorld('broken')}
        className="min-w-[180px] min-h-[54px] sm:min-h-[44px] px-4 py-2.5 rounded-xl border border-[#38bdf8]/85 bg-[#0a233d]/94 hover:bg-[#12365c] active:bg-[#1a4978] text-[#e0f2fe] font-bold sm:font-semibold text-sm sm:text-base shadow-lg transition-colors cursor-pointer touch-manipulation whitespace-nowrap"
      >
        Broken World · 21–30
      </button>
    </div>
  );

  return (
    <div
      className={
        fitScreen
          ? 'fixed inset-0 z-40 bg-[#0b0910] text-[#f3f1ee] flex flex-col items-center justify-center overflow-hidden select-none'
          : 'min-h-[100dvh] bg-[#141218] text-[#f3f1ee] flex flex-col items-center justify-center sm:justify-start px-3 sm:px-6 py-4 sm:py-5 select-none'
      }
    >
      <div
        className={
          fitScreen
            ? 'relative w-full h-full flex items-center justify-center'
            : 'w-full max-w-[920px] flex flex-col gap-3'
        }
      >
        {/* Clean single-row header (hidden inside Fit-to-Screen mode) */}
        {!fitScreen && (
          <header className="flex items-center justify-between gap-2 sm:gap-4 pb-0.5">
            <h1 className="font-display text-xl sm:text-3xl font-semibold tracking-tight text-[#f7f4ef] truncate">
              Best of Both Worlds
            </h1>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setFitScreen(true)}
                aria-label="Fit screen"
                title="Fit screen (or double-tap)"
                className="inline-flex items-center justify-center px-2.5 sm:px-3 py-2 min-h-[42px] text-sm font-medium rounded-lg border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] active:bg-white/20 transition-colors cursor-pointer touch-manipulation"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  toggleMenu(!menuOpen);
                  e.currentTarget.blur();
                }}
                className="px-3.5 sm:px-4 py-2 min-h-[42px] text-sm font-medium rounded-lg border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] active:bg-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
              >
                Menu
              </button>
              <button
                type="button"
                onClick={(e) => {
                  engineRef.current?.toggleMute();
                  e.currentTarget.blur();
                }}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 min-h-[42px] text-sm font-medium rounded-lg border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] active:bg-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
              >
                {snapshot.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span className="hidden sm:inline">{snapshot.muted ? 'Music on' : 'Music off'}</span>
              </button>
            </div>
          </header>
        )}

        {/* Main responsive 16:9 game stage */}
        <div
          className={
            fitScreen
              ? 'relative w-[min(100dvw,177.78dvh)] h-[min(100dvh,56.25dvw)] aspect-[16/9] overflow-hidden bg-[#0e0c12]'
              : 'relative w-full aspect-[16/9] max-h-[calc(100dvh-210px)] rounded-xl overflow-hidden border border-white/15 bg-[#0e0c12] shadow-2xl shadow-black/60 mx-auto'
          }
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handleCanvasPointerDown}
            aria-label="Game area"
            className="block w-full h-full touch-manipulation cursor-pointer"
          />

          {/* Compact top-right controls inside Fit-to-Screen mode */}
          {fitScreen && !menuOpen && (
            <div className="absolute top-2 right-2 z-30 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => toggleMenu(true)}
                className="px-3 py-1.5 min-h-[34px] rounded-md border border-white/25 bg-black/65 hover:bg-black/85 text-white text-xs font-semibold cursor-pointer touch-manipulation"
              >
                Menu
              </button>
              <button
                type="button"
                onClick={() => setFitScreen(false)}
                aria-label="Exit fit screen"
                className="inline-flex items-center justify-center px-2.5 py-1.5 min-h-[34px] rounded-md border border-white/25 bg-black/65 hover:bg-black/85 text-white text-xs font-semibold cursor-pointer touch-manipulation"
              >
                <Minimize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Desktop Start screen world choice overlay */}
          {snapshot.state === 'start' && !menuOpen && renderStartWorldButtons(false)}

          {/* Skip button during opening kidnapping cutscene */}
          {snapshot.state === 'intro' && !menuOpen && (
            <button
              type="button"
              onClick={() => engineRef.current?.skipIntro()}
              className={`absolute top-2 z-20 px-3.5 py-1.5 min-h-[36px] rounded-md border border-white/25 bg-black/70 hover:bg-black/90 text-white text-xs font-semibold transition-colors cursor-pointer touch-manipulation whitespace-nowrap ${
                fitScreen ? 'left-3' : 'right-3'
              }`}
            >
              Skip intro
            </button>
          )}

          {/* Continue button during friend clue cutscene */}
          {snapshot.state === 'clue' && !menuOpen && (
            <button
              type="button"
              onClick={() => engineRef.current?.skipClue()}
              className={`absolute top-2 z-20 px-4 py-1.5 min-h-[38px] rounded-md border border-[#38bdf8]/65 bg-[#082036]/90 hover:bg-[#0e3457] text-[#e0f2fe] text-xs font-semibold transition-colors cursor-pointer touch-manipulation whitespace-nowrap ${
                fitScreen ? 'left-3' : 'right-3'
              }`}
            >
              Continue
            </button>
          )}

          {/* Continue button during ending cutscene */}
          {snapshot.state === 'ending' && !menuOpen && (
            <button
              type="button"
              onClick={() => engineRef.current?.skipEnding()}
              className={`absolute top-2 z-20 px-3.5 py-1.5 min-h-[36px] rounded-md border border-white/25 bg-black/70 hover:bg-black/90 text-white text-xs font-semibold transition-colors cursor-pointer touch-manipulation whitespace-nowrap ${
                fitScreen ? 'left-3' : 'right-3'
              }`}
            >
              Continue
            </button>
          )}

          {/* Action buttons after ending cutscene finishes */}
          {snapshot.state === 'win' && !menuOpen && (
            <div className="hidden sm:flex absolute inset-x-0 bottom-[14%] z-20 items-center justify-center gap-3 px-4">
              <button
                type="button"
                onClick={() => engineRef.current?.continueAfterEnding()}
                className="min-w-[210px] min-h-[46px] px-5 py-2.5 rounded-lg border border-[#38bdf8]/75 bg-[#0a233d]/94 hover:bg-[#12365c] text-[#e0f2fe] font-semibold text-sm sm:text-base shadow-lg transition-colors cursor-pointer touch-manipulation whitespace-nowrap"
              >
                {snapshot.endingWorld === 'kitchen'
                  ? 'Enter Forbidden World · 11–20'
                  : snapshot.endingWorld === 'forbidden'
                    ? 'Enter Broken World · 21–30'
                    : 'Play Again · Kitchen World'}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.replayCurrentWorld()}
                className="min-w-[190px] min-h-[46px] px-5 py-2.5 rounded-lg border border-[#ffe08a]/65 bg-[#241b13]/92 hover:bg-[#38291b] text-[#fff4d1] font-semibold text-sm sm:text-base shadow-lg transition-colors cursor-pointer touch-manipulation whitespace-nowrap"
              >
                {snapshot.endingWorld === 'kitchen'
                  ? 'Replay Kitchen World'
                  : snapshot.endingWorld === 'forbidden'
                    ? 'Replay Forbidden World'
                    : 'Replay Broken World'}
              </button>
            </div>
          )}
        </div>

        {/* Fit-to-Screen overlaid handheld controls */}
        {fitScreen && snapshot.state === 'play' && !menuOpen && renderControls(true)}

        {/* Mobile Start World buttons rendered BELOW canvas so they never clip on small screens! */}
        {!fitScreen && snapshot.state === 'start' && !menuOpen && renderStartWorldButtons(true)}

        {/* Fit-to-Screen Start World buttons (guaranteed reachable & centered) */}
        {fitScreen && snapshot.state === 'start' && !menuOpen && (
          <div className="sm:hidden fixed inset-x-4 bottom-6 z-40 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => handleStartWorld('kitchen')}
              className="w-full min-h-[46px] px-5 py-2.5 rounded-lg border border-[#ffe08a]/80 bg-[#2b1f14]/95 text-[#fff4d1] font-semibold text-base shadow-xl cursor-pointer touch-manipulation"
            >
              Kitchen World · 1–10
            </button>
            <button
              type="button"
              onClick={() => handleStartWorld('forbidden')}
              className="w-full min-h-[46px] px-5 py-2.5 rounded-lg border border-[#ff4d63]/85 bg-[#3d0a12]/95 text-[#ffe8ec] font-semibold text-base shadow-xl cursor-pointer touch-manipulation"
            >
              Forbidden World · 11–20
            </button>
            <button
              type="button"
              onClick={() => handleStartWorld('broken')}
              className="w-full min-h-[46px] px-5 py-2.5 rounded-lg border border-[#38bdf8]/85 bg-[#0a233d]/95 text-[#e0f2fe] font-semibold text-base shadow-xl cursor-pointer touch-manipulation"
            >
              Broken World · 21–30
            </button>
          </div>
        )}

        {/* Mobile post-ending action buttons below canvas */}
        {!fitScreen && snapshot.state === 'win' && !menuOpen && (
          <div className="grid grid-cols-1 gap-2.5 sm:hidden pt-1">
            <button
              type="button"
              onClick={() => engineRef.current?.continueAfterEnding()}
              className="w-full min-h-[48px] px-5 py-3 rounded-lg border border-[#38bdf8]/80 bg-[#0a233d]/95 text-[#e0f2fe] font-semibold text-sm shadow-lg cursor-pointer touch-manipulation"
            >
              {snapshot.endingWorld === 'kitchen'
                ? 'Enter Forbidden World · 11–20'
                : snapshot.endingWorld === 'forbidden'
                  ? 'Enter Broken World · 21–30'
                  : 'Play Again · Kitchen World'}
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.replayCurrentWorld()}
              className="w-full min-h-[48px] px-5 py-3 rounded-lg border border-[#ffe08a]/70 bg-[#241b13]/95 text-[#fff4d1] font-semibold text-sm shadow-lg cursor-pointer touch-manipulation"
            >
              {snapshot.endingWorld === 'kitchen'
                ? 'Replay Kitchen World'
                : snapshot.endingWorld === 'forbidden'
                  ? 'Replay Forbidden World'
                  : 'Replay Broken World'}
            </button>
          </div>
        )}

        {/* Standard mode touch controls row */}
        {!fitScreen && renderControls(false)}

        {/* Quiet inline instructions */}
        {!fitScreen && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#9e98a8] pt-0.5">
            <p>Double-tap screen to fit · E / Z to shoot · Space to jump</p>
            <p className="tabular-nums">
              {worldLabel} · Lv {snapshot.lv + 1}/30
              {isBroken ? ` · ${snapshot.leadChar === 'val' ? 'Val leads' : 'Joel leads'}` : ''} ·{' '}
              <span className={snapshot.wineShield ? 'text-[#ff99bb]' : 'text-[#ffe08a]'}>
                {perkLabel}
              </span>{' '}
              ·{' '}
              <span className="inline-flex items-center gap-1 align-middle" aria-label={`Deaths ${snapshot.levelDeaths}`}>
                <Skull className="w-3.5 h-3.5 inline text-[#e6dde6]" aria-hidden="true" />
                {snapshot.levelDeaths}
              </span>
            </p>
          </div>
        )}
      </div>

      {/* Full-viewport Menu Modal — works effortlessly on BOTH phones & desktop */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0d0a12]/92 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Game menu"
        >
          <div className="w-full max-w-[740px] max-h-[92dvh] overflow-y-auto rounded-2xl border border-white/15 bg-[#16121e] shadow-2xl p-4 sm:p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#f7f4ef]">
                Menu
              </h2>
              <div className="flex items-center gap-2 shrink-0">
                {!(window as unknown as { __STANDALONE_HTML__?: boolean }).__STANDALONE_HTML__ && (
                  <a
                    href="/best-of-both-worlds.html"
                    download="best-of-both-worlds.html"
                    onClick={() => setStatusMsg('Downloading best-of-both-worlds.html...')}
                    className="px-3.5 py-2 min-h-[42px] inline-flex items-center text-xs sm:text-sm font-medium rounded-lg border border-[#ffd97d]/45 bg-[#ffd97d]/14 text-[#ffe8ad] hover:bg-[#ffd97d]/24 transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
                  >
                    Download HTML
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => toggleMenu(false)}
                  className="px-4 py-2 min-h-[42px] text-sm font-medium rounded-lg border border-white/15 bg-white/[0.06] hover:bg-white/[0.14] transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
                >
                  Close
                </button>
              </div>
            </div>

            {/* Primary Save / Load / Export / Import / New game actions */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <button
                type="button"
                onClick={handleSave}
                className="px-3 py-2.5 min-h-[46px] text-sm font-medium rounded-lg border border-white/15 bg-white/[0.05] hover:bg-white/[0.12] transition-colors cursor-pointer touch-manipulation"
              >
                Save
              </button>
              <button
                type="button"
                onClick={handleLoad}
                className="px-3 py-2.5 min-h-[46px] text-sm font-medium rounded-lg border border-white/15 bg-white/[0.05] hover:bg-white/[0.12] transition-colors cursor-pointer touch-manipulation"
              >
                Load game
              </button>
              <button
                type="button"
                onClick={handleExport}
                className="px-3 py-2.5 min-h-[46px] text-sm font-medium rounded-lg border border-white/15 bg-white/[0.05] hover:bg-white/[0.12] transition-colors cursor-pointer touch-manipulation"
              >
                Export data
              </button>
              <button
                type="button"
                onClick={handleImport}
                className="px-3 py-2.5 min-h-[46px] text-sm font-medium rounded-lg border border-white/15 bg-white/[0.05] hover:bg-white/[0.12] transition-colors cursor-pointer touch-manipulation"
              >
                Import data
              </button>
              <button
                type="button"
                onClick={handleNewGame}
                className="col-span-2 sm:col-span-1 px-3 py-2.5 min-h-[46px] text-sm font-medium rounded-lg border border-[#ffd97d]/40 bg-[#ffd97d]/15 text-[#ffe8ad] hover:bg-[#ffd97d]/25 transition-colors cursor-pointer touch-manipulation"
              >
                New game
              </button>
            </div>

            {/* World entry choice: sequential progression only */}
            <div className="flex flex-col gap-2 pt-1">
              <p className="text-xs font-medium text-[#b9b4c2]">
                Choose which world to start (sequential levels)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => handleStartWorld('kitchen')}
                  className={`px-4 py-4 min-h-[68px] text-left rounded-xl border transition-colors cursor-pointer touch-manipulation ${
                    !isConvent && !isBroken
                      ? 'border-[#ffd97d] bg-[#ffd97d]/16 text-[#fff3cc]'
                      : 'border-white/15 bg-white/[0.04] text-[#f3f1ee] hover:bg-white/[0.1]'
                  }`}
                >
                  <div className="font-semibold text-base">Kitchen World</div>
                  <div className="text-xs text-[#d6cfa8] mt-0.5 tabular-nums">
                    Levels 1–10 · Chef cutscene
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleStartWorld('forbidden')}
                  className={`px-4 py-4 min-h-[68px] text-left rounded-xl border transition-colors cursor-pointer touch-manipulation ${
                    isConvent
                      ? 'border-[#e62e45] bg-[#a81126]/38 text-white'
                      : 'border-[#c41f35]/50 bg-[#520d17]/35 text-[#ffe0e4] hover:bg-[#8c1122]/45'
                  }`}
                >
                  <div className="font-semibold text-base">Forbidden World</div>
                  <div className="text-xs text-[#ffb8c2] mt-0.5 tabular-nums">
                    Levels 11–20 · 12 items · Cardinal
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleStartWorld('broken')}
                  className={`px-4 py-4 min-h-[68px] text-left rounded-xl border transition-colors cursor-pointer touch-manipulation ${
                    isBroken
                      ? 'border-[#38bdf8] bg-[#0c3559]/55 text-[#e0f2fe]'
                      : 'border-[#38bdf8]/45 bg-[#082036]/45 text-[#bae6fd] hover:bg-[#0e3457]/60'
                  }`}
                >
                  <div className="font-semibold text-base">Broken World</div>
                  <div className="text-xs text-[#7dd3fc] mt-0.5 tabular-nums">
                    Levels 21–30 · Joel &amp; Val duo
                  </div>
                </button>
              </div>
            </div>

            {/* Export / Import Code */}
            <div className="flex flex-col gap-1.5">
              <textarea
                ref={dataBoxRef}
                rows={2}
                value={dataCode}
                onChange={(e) => setDataCode(e.target.value)}
                aria-label="Data code"
                placeholder="Your export code appears here; paste a code here to import it"
                className="w-full rounded-lg border border-white/15 bg-black/35 px-3 py-2 text-xs text-[#f3f1ee] placeholder:text-[#8d8896] focus:outline-none focus:border-[#4d8aff]"
              />
              {statusMsg && (
                <p role="status" className="text-xs text-[#ffe08a] min-h-[1rem]">
                  {statusMsg}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
