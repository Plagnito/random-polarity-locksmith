import { progressionGardee } from '../game/atlas';
import React from 'react';
import { CHAPTERS } from '../game/levels';
import type { LevelDef, LevelProgress } from '../game/types';

interface LevelDrawerProps {
  levels: LevelDef[];
  currentLevelId: string;
  progress: Record<string, LevelProgress>;
  unlockedCount: number;
  onSelectLevel: (index: number) => void;
  onClose: () => void;
}

export const LevelDrawer: React.FC<LevelDrawerProps> = ({
  levels,
  currentLevelId,
  progress,
  unlockedCount,
  onSelectLevel,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#221f1c]/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Catalogue des serrures"
      onClick={onClose}
    >
      <div
        className="specimen-frame relative max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-sm p-5 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#cfc3ad] pb-4">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#221f1c]">
              Inventaire de la garde
            </h2>
            <p className="mt-1 text-xs text-[#6f6659]">
              {progressionGardee()
                ? 'Les accès débloqués et les étoiles sont gardés d’une visite à l’autre.'
                : 'Les accès débloqués et étoiles sont conservés uniquement pour cette visite.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-sm border border-[#cfc3ad] bg-[#faf7f1] px-3.5 text-xs font-semibold text-[#221f1c] hover:bg-[#e7dfd0] cursor-pointer whitespace-nowrap"
          >
            Fermer
          </button>
        </div>

        <div className="mt-5 space-y-6">
          {CHAPTERS.map((chapter) => {
            const chapterLevels = levels
              .map((level, index) => ({ level, index }))
              .filter((item) => item.level.chapter === chapter.id);

            return (
              <section key={chapter.id}>
                <h3 className="mb-2.5 text-sm font-semibold text-[#6f5029]">
                  Chapitre {chapter.code} — {chapter.title}
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {chapterLevels.map(({ level, index }) => {
                    const entry = progress[level.id];
                    const unlocked = index < unlockedCount;
                    const active = level.id === currentLevelId;

                    return (
                      <button
                        key={level.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          onSelectLevel(index);
                          onClose();
                        }}
                        className={`flex min-h-[56px] items-center justify-between gap-3 rounded-sm border px-3.5 py-2.5 text-left transition-colors ${
                          active
                            ? 'border-[#221f1c] bg-[#ece4d5]'
                            : unlocked
                              ? 'border-[#cfc3ad] bg-[#faf7f1] hover:bg-[#efe9dc] cursor-pointer'
                              : 'border-[#ddd3c0] bg-[#f3eee3] text-[#847a6c] cursor-not-allowed opacity-70'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-measure text-[11px] text-[#6f5029]">
                            {level.code}
                            <span aria-hidden="true" className="mx-1 text-[#a49680]">·</span>
                            Par {level.par}
                          </p>
                          <p className="truncate text-sm font-semibold text-[#221f1c]">
                            {level.title}
                          </p>
                        </div>

                        <div className="shrink-0 text-right">
                          {entry?.completed ? (
                            <div>
                              <p
                                className="text-sm leading-none tracking-wider text-[#9b7341]"
                                aria-label={`${entry.stars} étoile${entry.stars > 1 ? 's' : ''} sur 3`}
                              >
                                {'★'.repeat(entry.stars)}
                                <span className="text-[#cfc3ad]">
                                  {'★'.repeat(3 - entry.stars)}
                                </span>
                              </p>
                              <p className="mt-1 font-measure text-[11px] text-[#5c5347]">
                                {entry.bestActions} act.
                                {entry.noBlocked ? ' · net' : ''}
                                {entry.noHints ? ' · seul' : ''}
                              </p>
                            </div>
                          ) : unlocked ? (
                            <span className="text-xs text-[#6f6659]">Ouverte</span>
                          ) : (
                            <span className="text-xs text-[#847a6c]">Fermée</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
};
