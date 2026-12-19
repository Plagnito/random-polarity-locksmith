import React from 'react';
import type { LevelDef, LevelProgress } from '../game/types';

interface SummaryModalProps {
  mode: 'level' | 'final';
  level: LevelDef;
  actions: number;
  flips: number;
  pulses: number;
  blockedPulses: number;
  hintsUsed: boolean;
  stars: 1 | 2 | 3;
  isLastLevel: boolean;
  isCustom?: boolean;
  allLevels: LevelDef[];
  progress: Record<string, LevelProgress>;
  onNext: () => void;
  onReplay: () => void;
  onOpenCatalog: () => void;
  onRestartShift: () => void;
}

export const SummaryModal: React.FC<SummaryModalProps> = ({
  mode,
  level,
  actions,
  flips,
  pulses,
  blockedPulses,
  hintsUsed,
  stars,
  isLastLevel,
  isCustom = false,
  allLevels,
  progress,
  onNext,
  onReplay,
  onOpenCatalog,
  onRestartShift,
}) => {
  if (mode === 'final') {
    const totalStars = allLevels.reduce(
      (sum, item) => sum + (progress[item.id]?.stars ?? 0),
      0
    );
    const maxStars = allLevels.length * 3;
    const totalActions = allLevels.reduce(
      (sum, item) => sum + (progress[item.id]?.bestActions ?? 0),
      0
    );
    const totalPar = allLevels.reduce((sum, item) => sum + item.par, 0);
    const cleanCount = allLevels.filter((item) => progress[item.id]?.noBlocked).length;

    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#221f1c]/60 p-4 backdrop-blur-[2px]"
        role="dialog"
        aria-modal="true"
        aria-label="Fin de la garde"
      >
        <div className="specimen-frame relative w-full max-w-md rounded-sm p-6 sm:p-8 text-center">
          <span className="brass-rivet absolute top-3 left-3" aria-hidden="true" />
          <span className="brass-rivet absolute top-3 right-3" aria-hidden="true" />
          <span className="brass-rivet absolute bottom-3 left-3" aria-hidden="true" />
          <span className="brass-rivet absolute bottom-3 right-3" aria-hidden="true" />

          <div className="stamp-enter mx-auto inline-block rounded-sm border-2 border-[#7a5824] px-3 py-1 font-measure text-xs font-semibold text-[#7a5824]">
            INVENTAIRE CLOS
          </div>

          <h2 className="mt-4 font-editorial text-3xl font-semibold text-[#221f1c]">
            La pièce du conservateur cède
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#5c5347]">
            Toutes les vitrines sont vérifiées. Le conservateur notera dans son
            registre que vous n’avez jamais touché une seule clé.
          </p>

          <div className="mt-6 grid grid-cols-3 gap-3 border-y border-[#cfc3ad] py-4">
            <div>
              <p className="text-[11px] text-[#6f6659]">Étoiles</p>
              <p className="mt-1 font-measure text-xl font-semibold text-[#9b7341]">
                {totalStars}/{maxStars}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#6f6659]">Actions</p>
              <p className="mt-1 font-measure text-xl font-semibold text-[#221f1c]">
                {totalActions}/{totalPar}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#6f6659]">Sans choc</p>
              <p className="mt-1 font-measure text-xl font-semibold text-[#2f411c]">
                {cleanCount}/{allLevels.length}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={onOpenCatalog}
              className="min-h-[44px] flex-1 rounded-sm border border-[#cfc3ad] bg-[#faf7f1] px-4 text-sm font-semibold text-[#221f1c] hover:bg-[#e7dfd0] cursor-pointer"
            >
              Inventaire
            </button>
            <button
              type="button"
              onClick={onRestartShift}
              className="min-h-[44px] flex-1 rounded-sm bg-[#221f1c] px-4 text-sm font-semibold text-[#faf7f1] hover:bg-[#38332d] cursor-pointer"
            >
              Rejouer la garde
            </button>
          </div>
        </div>
      </div>
    );
  }

  const badges: string[] = [];
  if (actions <= level.par) badges.push('Par atteint');
  if (blockedPulses === 0) badges.push('Sans impulsion bloquée');
  if (!hintsUsed && !isCustom) badges.push('Sans indice');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#221f1c]/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Serrure ${level.code} déverrouillée`}
    >
      <div className="specimen-frame relative w-full max-w-sm rounded-sm p-6 text-center">
        <span className="brass-rivet absolute top-3 left-3" aria-hidden="true" />
        <span className="brass-rivet absolute top-3 right-3" aria-hidden="true" />
        <span className="brass-rivet absolute bottom-3 left-3" aria-hidden="true" />
        <span className="brass-rivet absolute bottom-3 right-3" aria-hidden="true" />

        <div className="stamp-enter mx-auto inline-block rounded-sm border-2 border-[#4c6630] px-3 py-1 font-measure text-xs font-semibold text-[#4c6630]">
          DÉVERROUILLÉ · {level.code}
        </div>

        <h2 className="mt-3 font-editorial text-2xl font-semibold text-[#221f1c]">
          {level.title}
        </h2>

        <p
          className="mt-3 text-2xl tracking-widest text-[#9b7341]"
          aria-label={`${stars} étoile${stars > 1 ? 's' : ''} sur 3`}
        >
          {'★'.repeat(stars)}
          <span className="text-[#d6cbb7]">{'★'.repeat(3 - stars)}</span>
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2 border-y border-[#cfc3ad] py-3 text-center">
          <div>
            <p className="text-[11px] text-[#6f6659]">Actions</p>
            <p className="font-measure text-lg font-semibold text-[#221f1c]">{actions}</p>
          </div>
          <div>
            <p className="text-[11px] text-[#6f6659]">Par</p>
            <p className="font-measure text-lg font-semibold text-[#221f1c]">{level.par}</p>
          </div>
          <div>
            <p className="text-[11px] text-[#6f6659]">Impuls.</p>
            <p className="font-measure text-lg font-semibold text-[#221f1c]">{pulses}</p>
          </div>
        </div>

        <p className="mt-2.5 text-xs text-[#6f6659]">
          {flips} inversion{flips > 1 ? 's' : ''} · {pulses} impulsion{pulses > 1 ? 's' : ''}
        </p>

        {badges.length > 0 && (
          <p className="mt-2 text-xs font-medium text-[#2f411c]">
            {badges.join(' · ')}
          </p>
        )}

        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={onReplay}
            className="min-h-[44px] flex-1 rounded-sm border border-[#cfc3ad] bg-[#faf7f1] px-4 text-sm font-semibold text-[#221f1c] hover:bg-[#e7dfd0] cursor-pointer"
          >
            Rejouer
          </button>
          <button
            type="button"
            onClick={onNext}
            className="min-h-[44px] flex-1 rounded-sm bg-[#221f1c] px-4 text-sm font-semibold text-[#faf7f1] hover:bg-[#38332d] cursor-pointer whitespace-nowrap"
          >
            {isCustom ? 'Retour atelier' : isLastLevel ? 'Voir le bilan' : 'Niveau suivant'}
          </button>
        </div>
      </div>
    </div>
  );
};
