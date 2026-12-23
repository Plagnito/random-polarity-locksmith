import React from 'react';
import { magnetKeysLabel } from '../game/shortcuts';
import { formatForceComponent, formatPolarity } from '../game/physics';
import type { FieldResult, GameState, LevelDef } from '../game/types';

interface ControlPanelProps {
  level: LevelDef;
  state: GameState;
  field: FieldResult;
  inspectedMagnetId: string | null;
  hintsRevealed: number;
  onFlipMagnet: (magnetId: string) => void;
  onInspectMagnet: (magnetId: string | null) => void;
  onPulse: () => void;
  onUndo: () => void;
  onRestart: () => void;
  onRevealHint: () => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  level,
  state,
  field,
  inspectedMagnetId,
  hintsRevealed,
  onFlipMagnet,
  onInspectMagnet,
  onPulse,
  onUndo,
  onRestart,
  onRevealHint,
}) => {
  const isBlocked = field.blocker !== null;
  const feedbackIsWarning =
    state.lastOutcome === 'zero' || state.lastOutcome.startsWith('blocked-');
  const feedbackIsSpecial =
    state.lastOutcome === 'relay' || state.lastOutcome === 'inverter';

  const nextStepLabel = field.isZero
    ? 'Aucune (nul)'
    : field.blocker
      ? `${field.directionLabel} — bloqué`
      : field.directionLabel;

  return (
    <aside className="flex w-full flex-col gap-3.5">
      {/* Exhibit header */}
      <div className="border-b border-[#cfc3ad] pb-2.5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-xs font-medium text-[#6f5029]">
            <span className="font-measure">{level.code}</span>
            <span aria-hidden="true" className="mx-1.5 text-[#a49680]">·</span>
            <span>{level.chapterTitle}</span>
          </p>
          <p className="font-measure text-xs text-[#5c5347] whitespace-nowrap shrink-0">
            Par {level.par}
          </p>
        </div>
        <h2 className="mt-1 font-editorial text-2xl font-semibold tracking-tight text-[#221f1c]">
          {level.title}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-[#5c5347]">{level.note}</p>
      </div>

      {/* Live counters & prediction readout */}
      <div className="grid grid-cols-3 gap-3 border-b border-[#cfc3ad] pb-2.5 text-sm">
        <div>
          <p className="text-xs text-[#6f6659]">Actions</p>
          <p className="font-measure text-lg font-semibold text-[#221f1c]">{state.actions}</p>
        </div>
        <div>
          <p className="text-xs text-[#6f6659]">Impulsions</p>
          <p className="font-measure text-lg font-semibold text-[#221f1c]">{state.pulses}</p>
        </div>
        <div>
          <p className="text-xs text-[#6f6659]">Prochain pas</p>
          <p
            className={`text-sm font-semibold leading-snug ${
              field.isZero
                ? 'text-[#6f6659]'
                : isBlocked
                  ? 'text-[#a8442a]'
                  : 'text-[#2f411c]'
            }`}
          >
            {nextStepLabel}
          </p>
        </div>
      </div>

      {/* Compact magnetic field summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5c5347]">
        <span className="font-measure">
          Fx {formatForceComponent(field.fx)} · Fy {formatForceComponent(field.fy)}
        </span>
        {field.tieBreak && !field.isZero && (
          <span className="font-medium text-[#221f1c]">
            Égalité : horizontale
          </span>
        )}
        <span className="font-measure font-semibold text-[#221f1c]">
          Clé {formatPolarity(state.keyCharge)}
        </span>
      </div>

      {/* Primary Pulse button (clearly separated from magnet toggles) */}
      <button
        type="button"
        onClick={onPulse}
        disabled={state.status === 'won'}
        className="flex min-h-[50px] w-full items-center justify-between rounded-sm bg-[#221f1c] px-5 py-3 text-sm font-semibold text-[#faf7f1] shadow-sm transition-colors hover:bg-[#38332d] active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
      >
        <span>Envoyer une impulsion</span>
        <span className="font-measure text-xs text-[#c9a46d] whitespace-nowrap shrink-0">
          Espace
        </span>
      </button>

      {/* Magnet polarity toggle strip with tactile lever visuals & dominance % bar */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[#5c5347]">
            Électro-aimants
          </h3>
          <span className="text-xs text-[#6f6659]">
            {magnetKeysLabel(level.magnets)}
          </span>
        </div>

        <div className="flex flex-col divide-y divide-[#ddd3c0] border-y border-[#cfc3ad]">
          {field.contributions.map((contrib) => {
            const isPos = contrib.polarity === 1;
            const isInspected = inspectedMagnetId === contrib.magnetId;
            const statusText = contrib.blockedByShield
              ? 'Masqué'
              : contrib.relation === 'attract'
                ? 'Attire'
                : 'Repousse';

            return (
              <div
                key={contrib.magnetId}
                className={`flex items-center justify-between gap-2 py-2 px-1 transition-colors ${
                  isInspected ? 'bg-[#ebe3d4]' : ''
                }`}
                onMouseEnter={() => onInspectMagnet(contrib.magnetId)}
                onMouseLeave={() => onInspectMagnet(null)}
              >
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center text-sm font-bold text-[#faf7f1] ${
                      isPos ? 'rounded-full bg-[#a8442a]' : 'bg-[#1d5a6f]'
                    }`}
                    style={
                      isPos
                        ? undefined
                        : {
                            clipPath:
                              'polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%)',
                          }
                    }
                    aria-hidden="true"
                  >
                    {formatPolarity(contrib.polarity)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#221f1c] whitespace-nowrap">
                      Aimant {contrib.label}
                      {contrib.strength === 2 && (
                        <span className="ml-1.5 font-measure text-[11px] font-semibold text-[#6f5029]">
                          ×2
                        </span>
                      )}
                    </p>
                    <p className="truncate text-xs text-[#5c5347]">
                      <span>{statusText}</span>
                      <span aria-hidden="true" className="mx-1 text-[#a49680]">·</span>
                      <span className="font-measure">
                        {contrib.blockedByShield ? '0%' : `${contrib.sharePercent}%`}
                      </span>
                    </p>
                    {/* Force share dominance bar */}
                    <div className="mt-1 h-1 w-full max-w-[120px] overflow-hidden rounded-full bg-[#e3dac8]">
                      <div
                        className="h-full transition-all duration-150"
                        style={{
                          width: `${contrib.blockedByShield ? 0 : contrib.sharePercent}%`,
                          backgroundColor: isPos ? '#a8442a' : '#1d5a6f',
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onInspectMagnet(isInspected ? null : contrib.magnetId)
                    }
                    className={`min-h-[36px] rounded-sm border px-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isInspected
                        ? 'border-[#9b7341] bg-[#faf7f1] text-[#221f1c]'
                        : 'border-[#cfc3ad] bg-transparent text-[#5c5347] hover:bg-[#ebe3d4]'
                    }`}
                    aria-pressed={isInspected}
                  >
                    Voir
                  </button>
                  {/* Physical lever-style polarity toggle */}
                  <button
                    type="button"
                    disabled={state.status === 'won'}
                    onClick={() => onFlipMagnet(contrib.magnetId)}
                    aria-label={`Inverser l’aimant ${contrib.label} (actuellement ${formatPolarity(contrib.polarity)})`}
                    className="flex min-h-[36px] min-w-[66px] items-center justify-between gap-1 rounded-sm border border-[#8f6f47] bg-[#ede5d6] px-2 text-xs font-semibold text-[#221f1c] transition-colors hover:bg-[#e5dac6] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 rounded-full border border-[#221f1c]/25 transition-transform duration-150 ${
                        isPos ? 'translate-x-0 bg-[#a8442a]' : 'translate-x-1 bg-[#1d5a6f]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="font-measure">{formatPolarity(contrib.polarity)}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Feedback strip */}
      <div
        role="status"
        aria-live="polite"
        className={`rounded-sm border px-3 py-2.5 text-sm leading-snug ${
          feedbackIsWarning
            ? 'border-[#c69182] bg-[#f5e7e2] text-[#6d2817]'
            : feedbackIsSpecial
              ? 'border-[#8fa276] bg-[#eaefe2] text-[#2f411c]'
              : 'border-[#cfc3ad] bg-[#faf7f1] text-[#3a332b]'
        }`}
      >
        {state.lastMessage}
      </div>

      {/* Utility actions */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={onUndo}
          disabled={state.history.length === 0}
          className="min-h-[42px] rounded-sm border border-[#cfc3ad] bg-[#faf7f1] px-2.5 text-xs font-semibold text-[#221f1c] transition-colors hover:bg-[#e7dfd0] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap cursor-pointer"
        >
          Annuler
        </button>
        <button
          type="button"
          onClick={onRestart}
          disabled={state.actions === 0 && state.status !== 'won'}
          className="min-h-[42px] rounded-sm border border-[#cfc3ad] bg-[#faf7f1] px-2.5 text-xs font-semibold text-[#221f1c] transition-colors hover:bg-[#e7dfd0] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap cursor-pointer"
        >
          Recommencer
        </button>
        <button
          type="button"
          onClick={onRevealHint}
          disabled={hintsRevealed >= level.hints.length || state.status === 'won'}
          className="min-h-[42px] rounded-sm border border-[#cfc3ad] bg-[#faf7f1] px-2.5 text-xs font-semibold text-[#221f1c] transition-colors hover:bg-[#e7dfd0] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap cursor-pointer"
        >
          Indice {hintsRevealed}/{level.hints.length}
        </button>
      </div>

      {/* Graduated hints display */}
      {hintsRevealed > 0 && (
        <div className="space-y-1.5 border-t border-[#cfc3ad] pt-2.5">
          {level.hints.slice(0, hintsRevealed).map((hint, idx) => (
            <p key={idx} className="text-xs leading-relaxed text-[#4f473c]">
              <span className="font-measure font-semibold text-[#6f5029]">
                Indice {idx + 1}.
              </span>{' '}
              {hint}
            </p>
          ))}
        </div>
      )}
    </aside>
  );
};
