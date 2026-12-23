import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BoardView } from './components/BoardView';
import { ControlPanel } from './components/ControlPanel';
import { EditorView } from './components/EditorView';
import { LevelDrawer } from './components/LevelDrawer';
import { RulesModal } from './components/RulesModal';
import { SummaryModal } from './components/SummaryModal';
import { TitleScreen } from './components/TitleScreen';
import {
  playBlockedSound,
  playFlipSound,
  playInverterSound,
  playMoveSound,
  playRelaySound,
  playUndoSound,
  playWinSound,
  playZeroSound,
} from './game/audio';
import { ecrireSauvegarde, lireSauvegarde, progressionGardee } from './game/atlas';
import { decodeLevelFromHash } from './game/levelCodec';
import { LEVELS } from './game/levels';
import {
  applyPulse,
  calculateField,
  computeFieldMap,
  computeStars,
  createInitialState,
  flipMagnet,
  predictTrajectory,
  undoMove,
} from './game/physics';
import { relire } from './game/sauvegarde';
import { resolveShortcut } from './game/shortcuts';
import type { GameState, LevelDef, LevelProgress } from './game/types';

type Screen = 'title' | 'playing' | 'editor';

export function App(): React.ReactElement {
  const [screen, setScreen] = useState<Screen>('title');
  const [saved] = useState(() => relire(lireSauvegarde(), LEVELS));
  const [levelIndex, setLevelIndex] = useState<number>(saved.levelIndex);
  const [customLevel, setCustomLevel] = useState<LevelDef | null>(null);
  const [state, setState] = useState<GameState>(() => createInitialState(LEVELS[saved.levelIndex]));
  const [unlockedCount, setUnlockedCount] = useState<number>(saved.unlockedCount);
  const [progress, setProgress] = useState<Record<string, LevelProgress>>(saved.progress);
  const [inspectedMagnetId, setInspectedMagnetId] = useState<string | null>(null);
  const [hintsRevealed, setHintsRevealed] = useState<number>(0);
  const [showCatalog, setShowCatalog] = useState<boolean>(false);
  const [showRules, setShowRules] = useState<boolean>(false);
  const [showFinalSummary, setShowFinalSummary] = useState<boolean>(false);
  const [showCompass, setShowCompass] = useState<boolean>(false);
  const [showTrajectory, setShowTrajectory] = useState<boolean>(true);
  const [showTrail, setShowTrail] = useState<boolean>(true);
  const [touchInspectMode, setTouchInspectMode] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(saved.muted);
  const [pulseTick, setPulseTick] = useState<number>(0);

  useEffect(() => {
    ecrireSauvegarde({ progress, unlockedCount, levelIndex, muted });
  }, [progress, unlockedCount, levelIndex, muted]);

  const level = customLevel ?? LEVELS[levelIndex];
  const isCustom = customLevel !== null;

  // Decode stateless shared level from URL hash (#atelier=...) on initial load.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const shared = decodeLevelFromHash(window.location.hash);
    if (shared) {
      setCustomLevel(shared);
      setState(createInitialState(shared));
      setInspectedMagnetId(null);
      setHintsRevealed(0);
      setShowFinalSummary(false);
      setScreen('playing');
    }
  }, []);

  const field = useMemo(
    () =>
      calculateField(
        level,
        state.keyPos,
        state.magnetPolarities,
        state.activatedRelays,
        state.keyCharge
      ),
    [level, state.keyPos, state.magnetPolarities, state.activatedRelays, state.keyCharge]
  );

  const fieldMap = useMemo(
    () =>
      showCompass
        ? computeFieldMap(level, state.magnetPolarities, state.activatedRelays, state.keyCharge)
        : [],
    [showCompass, level, state.magnetPolarities, state.activatedRelays, state.keyCharge]
  );

  const trajectory = useMemo(
    () => (showTrajectory ? predictTrajectory(level, state, 4) : []),
    [showTrajectory, level, state]
  );

  const loadLevel = useCallback((index: number) => {
    const target = LEVELS[index];
    if (!target) return;
    setCustomLevel(null);
    setLevelIndex(index);
    setState(createInitialState(target));
    setInspectedMagnetId(null);
    setHintsRevealed(0);
    setShowFinalSummary(false);
    setScreen('playing');
  }, []);

  const handlePlayCustomLevel = useCallback((draft: LevelDef) => {
    setCustomLevel(draft);
    setState(createInitialState(draft));
    setInspectedMagnetId(null);
    setHintsRevealed(0);
    setShowFinalSummary(false);
    setScreen('playing');
  }, []);

  const handleFlipMagnet = useCallback(
    (magnetId: string) => {
      setState((prev) => {
        if (prev.status === 'won') return prev;
        const next = flipMagnet(level, prev, magnetId);
        if (next !== prev) {
          const nextPol = next.magnetPolarities[magnetId];
          playFlipSound(muted, nextPol === 1);
        }
        return next;
      });
    },
    [level, muted]
  );

  const handlePulse = useCallback(() => {
    setState((prev) => {
      if (prev.status === 'won') return prev;
      const next = applyPulse(level, prev);
      setPulseTick((tick) => tick + 1);

      if (next.lastOutcome === 'won') {
        playWinSound(muted);
        if (!isCustom) {
          const earned = computeStars(next.actions, level.par);
          const cleanRun = next.blockedPulses === 0;
          const hintlessRun = hintsRevealed === 0;
          setProgress((prevProgress) => {
            const existing = prevProgress[level.id];
            return {
              ...prevProgress,
              [level.id]: {
                completed: true,
                bestActions: existing ? Math.min(existing.bestActions, next.actions) : next.actions,
                stars: existing
                  ? (Math.max(existing.stars, earned) as 1 | 2 | 3)
                  : earned,
                noBlocked: Boolean(existing?.noBlocked || cleanRun),
                noHints: Boolean(existing?.noHints || hintlessRun),
              },
            };
          });
          setUnlockedCount((count) => Math.max(count, Math.min(LEVELS.length, levelIndex + 2)));
        }
      } else if (next.lastOutcome === 'relay') {
        const newlyActivated = next.activatedRelays.filter(
          (id) => !prev.activatedRelays.includes(id)
        );
        const retractsShield = level.shields.some(
          (s) => s.relayId && newlyActivated.includes(s.relayId)
        );
        playRelaySound(muted, retractsShield);
      } else if (next.lastOutcome === 'inverter') {
        playInverterSound(muted, next.keyCharge === 1);
      } else if (next.lastOutcome === 'zero') {
        playZeroSound(muted);
      } else if (next.lastOutcome.startsWith('blocked-')) {
        playBlockedSound(muted);
      } else {
        playMoveSound(muted, next.lastMagnitude);
      }

      return next;
    });
  }, [level, levelIndex, isCustom, hintsRevealed, muted]);

  const handleUndo = useCallback(() => {
    setState((prev) => {
      if (prev.history.length === 0) return prev;
      playUndoSound(muted);
      return undoMove(prev);
    });
  }, [muted]);

  const handleRestart = useCallback(() => {
    setState(createInitialState(level));
    setInspectedMagnetId(null);
    setShowFinalSummary(false);
    playUndoSound(muted);
  }, [level, muted]);

  const handleRevealHint = useCallback(() => {
    setHintsRevealed((prev) => Math.min(level.hints.length, prev + 1));
  }, [level.hints.length]);

  const handleNextLevel = useCallback(() => {
    if (isCustom) {
      setScreen('editor');
      return;
    }
    if (levelIndex >= LEVELS.length - 1) {
      setShowFinalSummary(true);
      return;
    }
    loadLevel(levelIndex + 1);
  }, [isCustom, levelIndex, loadLevel]);

  const handleRestartShift = useCallback(() => {
    // Les étoiles déjà gagnées restent : rejouer sert à les améliorer.
    setShowFinalSummary(false);
    loadLevel(0);
  }, [loadLevel]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen !== 'playing') return;

      const target = e.target as HTMLElement | null;
      const isInteractiveElement =
        target &&
        (target.tagName === 'BUTTON' ||
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          // Un aimant choisi au clavier : Espace l'inverse, sans envoyer aussi une impulsion.
          target.getAttribute('role') === 'button');

      if (e.key === 'Escape') {
        if (showCatalog) setShowCatalog(false);
        else if (showRules) setShowRules(false);
        return;
      }

      if (showCatalog || showRules || showFinalSummary) {
        return;
      }

      // Ctrl+R, Ctrl+C… appartiennent au navigateur.
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const shortcut = resolveShortcut(e.key, level.magnets);
      const action = shortcut && 'action' in shortcut ? shortcut.action : null;

      if (action === 'mute') {
        e.preventDefault();
        setMuted((m) => !m);
        return;
      }

      if (action === 'compass') {
        e.preventDefault();
        setShowCompass((v) => !v);
        return;
      }

      if (action === 'trajectory') {
        e.preventDefault();
        setShowTrajectory((v) => !v);
        return;
      }

      if (state.status === 'won') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleNextLevel();
        }
        return;
      }

      if ((e.key === ' ' || e.key === 'Enter') && !isInteractiveElement) {
        e.preventDefault();
        handlePulse();
        return;
      }

      if (action === 'undo' || e.key === 'Backspace') {
        e.preventDefault();
        handleUndo();
        return;
      }

      if (action === 'restart') {
        e.preventDefault();
        handleRestart();
        return;
      }

      if (action === 'hint') {
        e.preventDefault();
        handleRevealHint();
        return;
      }

      // Magnet shortcuts: letters A-F or digits 1-6
      if (shortcut && 'magnetId' in shortcut) {
        e.preventDefault();
        handleFlipMagnet(shortcut.magnetId);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    showCatalog,
    showRules,
    showFinalSummary,
    state.status,
    level.magnets,
    handlePulse,
    handleUndo,
    handleRestart,
    handleRevealHint,
    handleFlipMagnet,
    handleNextLevel,
  ]);

  if (screen === 'title') {
    return (
      <TitleScreen
        totalLevels={LEVELS.length}
        onStart={() => setScreen('playing')}
        onOpenEditor={() => setScreen('editor')}
      />
    );
  }

  if (screen === 'editor') {
    return (
      <EditorView
        initialLevel={customLevel}
        onPlayLevel={handlePlayCustomLevel}
        onBack={() => {
          setScreen(customLevel ? 'title' : 'playing');
        }}
      />
    );
  }

  const completedCount = LEVELS.filter((item) => progress[item.id]?.completed).length;
  const currentStars = computeStars(state.actions, level.par);

  return (
    <div className="mx-auto flex min-h-screen max-w-[1140px] flex-col px-3 py-3 sm:px-6 sm:py-5">
      {/* Compact museum workbench top bar */}
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-[#cfc3ad] pb-3">
        <button
          type="button"
          onClick={() => setScreen('title')}
          className="font-editorial text-lg sm:text-xl font-semibold tracking-tight text-[#221f1c] hover:text-[#6f5029] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Polarity Locksmith
        </button>

        <nav className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs sm:text-sm text-[#5c5347]">
          <button
            type="button"
            onClick={() => setShowCatalog(true)}
            className="hover:text-[#221f1c] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {isCustom ? 'Inventaire' : `Serrure ${levelIndex + 1}/${LEVELS.length}`}
          </button>
          <button
            type="button"
            onClick={() => setScreen('editor')}
            className="hover:text-[#221f1c] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Atelier
          </button>
          <button
            type="button"
            onClick={() => setShowRules(true)}
            className="hover:text-[#221f1c] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Règles
          </button>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-pressed={muted}
            className="hover:text-[#221f1c] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {muted ? 'Son coupé' : 'Son actif'}
          </button>
        </nav>

        <div className="hidden md:block text-xs text-[#6f6659] whitespace-nowrap shrink-0">
          {isCustom ? (
            <span>Pièce d’atelier</span>
          ) : (
            <>
              <span className="font-measure">{completedCount}/{LEVELS.length}</span> ouvertes
            </>
          )}
        </div>
      </header>

      {/* Main workbench layout */}
      <main className="mt-4 sm:mt-5 grid flex-1 grid-cols-1 items-start gap-5 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-7">
          <BoardView
            level={level}
            state={state}
            field={field}
            fieldMap={fieldMap}
            trajectory={trajectory}
            showCompass={showCompass}
            showTrajectory={showTrajectory}
            showTrail={showTrail}
            touchInspectMode={touchInspectMode}
            inspectedMagnetId={inspectedMagnetId}
            pulseTick={pulseTick}
            onFlipMagnet={handleFlipMagnet}
            onInspectMagnet={setInspectedMagnetId}
            onToggleCompass={() => setShowCompass((v) => !v)}
            onToggleTrajectory={() => setShowTrajectory((v) => !v)}
            onToggleTrail={() => setShowTrail((v) => !v)}
            onToggleTouchMode={() => setTouchInspectMode((v) => !v)}
          />
        </div>

        <div className="lg:col-span-5">
          <ControlPanel
            level={level}
            state={state}
            field={field}
            inspectedMagnetId={inspectedMagnetId}
            hintsRevealed={hintsRevealed}
            onFlipMagnet={handleFlipMagnet}
            onInspectMagnet={setInspectedMagnetId}
            onPulse={handlePulse}
            onUndo={handleUndo}
            onRestart={handleRestart}
            onRevealHint={handleRevealHint}
          />
        </div>
      </main>

      {/* Quiet honest footer */}
      <footer className="mt-5 sm:mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#ddd3c0] pt-3 text-xs text-[#6f6659]">
        <span>
          {progressionGardee()
            ? 'Progression gardée : vous retrouverez vos étoiles à la prochaine visite.'
            : 'Progression en mémoire uniquement — réinitialisée au rechargement.'}
        </span>
        <span className="font-measure">
          Clé {state.keyCharge === 1 ? '+' : '−'} · Égalité : axe horizontal prioritaire
        </span>
      </footer>

      {showCatalog && (
        <LevelDrawer
          levels={LEVELS}
          currentLevelId={level.id}
          progress={progress}
          unlockedCount={unlockedCount}
          onSelectLevel={loadLevel}
          onClose={() => setShowCatalog(false)}
        />
      )}

      {showRules && <RulesModal onClose={() => setShowRules(false)} />}

      {state.status === 'won' && !showFinalSummary && (
        <SummaryModal
          mode="level"
          level={level}
          actions={state.actions}
          flips={state.flips}
          pulses={state.pulses}
          blockedPulses={state.blockedPulses}
          hintsUsed={hintsRevealed > 0}
          stars={currentStars}
          isLastLevel={levelIndex === LEVELS.length - 1}
          isCustom={isCustom}
          allLevels={LEVELS}
          progress={progress}
          onNext={handleNextLevel}
          onReplay={handleRestart}
          onOpenCatalog={() => setShowCatalog(true)}
          onRestartShift={handleRestartShift}
        />
      )}

      {showFinalSummary && (
        <SummaryModal
          mode="final"
          level={level}
          actions={state.actions}
          flips={state.flips}
          pulses={state.pulses}
          blockedPulses={state.blockedPulses}
          hintsUsed={hintsRevealed > 0}
          stars={currentStars}
          isLastLevel
          allLevels={LEVELS}
          progress={progress}
          onNext={handleNextLevel}
          onReplay={handleRestart}
          onOpenCatalog={() => {
            setShowFinalSummary(false);
            setShowCatalog(true);
          }}
          onRestartShift={handleRestartShift}
        />
      )}
    </div>
  );
}

export default App;
