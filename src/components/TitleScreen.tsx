import { progressionGardee } from '../game/atlas';
import React from 'react';

interface TitleScreenProps {
  onStart: () => void;
  onOpenEditor: () => void;
  totalLevels: number;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStart,
  onOpenEditor,
  totalLevels,
}) => {
  return (
    <main className="relative mx-auto flex min-h-screen w-full flex-col justify-between px-4 pt-8 pb-4 sm:px-6 sm:pt-12 sm:pb-5">
      <div className="mx-auto flex w-full max-w-4xl flex-1 items-center justify-center py-4">
      <div className="specimen-frame relative w-full rounded-sm px-6 py-10 sm:px-12 sm:py-12">
        <span className="brass-rivet absolute top-3 left-3" aria-hidden="true" />
        <span className="brass-rivet absolute top-3 right-3" aria-hidden="true" />
        <span className="brass-rivet absolute bottom-3 left-3" aria-hidden="true" />
        <span className="brass-rivet absolute bottom-3 right-3" aria-hidden="true" />

        <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-12">
          {/* Left editorial copy */}
          <div className="md:col-span-7">
            <p className="text-xs font-medium text-[#6f5029]">
              Service de nuit
              <span aria-hidden="true" className="mx-1.5 text-[#a49680]">·</span>
              {totalLevels} serrures inventoriées
            </p>
            <h1 className="mt-3 font-editorial text-4xl font-semibold tracking-tight text-[#221f1c] sm:text-5xl [text-wrap:balance]">
              Polarity Locksmith
            </h1>
            <p className="mt-4 max-w-prose text-base leading-relaxed text-[#4f473c]">
              Le musée ferme à dix-huit heures. Les serrures, elles, n’ont pas
              reçu le mémo. Vous ne touchez jamais la clé : inversez les
              électro-aimants, lisez la prévision du champ, puis envoyez une
              impulsion.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onStart}
                className="min-h-[48px] rounded-sm bg-[#221f1c] px-7 py-3 text-sm font-semibold text-[#faf7f1] transition-colors hover:bg-[#3a342e] cursor-pointer whitespace-nowrap"
              >
                Commencer le service
              </button>
              <button
                type="button"
                onClick={onOpenEditor}
                className="min-h-[48px] rounded-sm border border-[#b8935c] bg-[#faf7f1] px-5 py-3 text-sm font-semibold text-[#473319] transition-colors hover:bg-[#efe7d6] cursor-pointer whitespace-nowrap"
              >
                Atelier
              </button>
            </div>
            <p className="mt-3 text-xs text-[#6f6659]">
              Clavier, souris et tactile · 4 chapitres
            </p>

            <p className="mt-5 border-t border-[#ddd3c0] pt-4 text-xs leading-relaxed text-[#6f6659]">
              Cette garde fonctionne entièrement hors ligne dans votre navigateur.
              {progressionGardee()
                ? 'La progression est gardée d’une visite à l’autre.'
                : 'La progression est conservée en mémoire uniquement pendant cette visite.'}
            </p>
          </div>

          {/* Right bespoke museum specimen emblem */}
          <div className="flex flex-col items-center md:col-span-5">
            <svg
              viewBox="0 0 260 260"
              className="h-auto w-full max-w-[260px]"
              aria-hidden="true"
            >
              <rect
                x="10"
                y="10"
                width="240"
                height="240"
                rx="6"
                fill="#efe9dc"
                stroke="#b8935c"
                strokeWidth="1.5"
              />
              <rect
                x="20"
                y="20"
                width="220"
                height="220"
                rx="3"
                fill="none"
                stroke="#cfc3ad"
                strokeWidth="1"
                strokeDasharray="4 4"
              />

              {/* Magnetic field arcs */}
              <path
                d="M 56 130 C 75 68, 185 68, 204 130"
                fill="none"
                stroke="#a8442a"
                strokeWidth="1.5"
                strokeDasharray="4 4"
                opacity="0.7"
              />
              <path
                d="M 56 130 C 75 192, 185 192, 204 130"
                fill="none"
                stroke="#1d5a6f"
                strokeWidth="1.5"
                strokeDasharray="4 4"
                opacity="0.7"
              />
              <line x1="80" y1="130" x2="180" y2="130" stroke="#9b7341" strokeWidth="1.2" opacity="0.55" />

              {/* Left + magnet */}
              <circle cx="56" cy="130" r="24" fill="#f5e2dc" stroke="#a8442a" strokeWidth="2.5" />
              <circle cx="56" cy="130" r="18" fill="#a8442a" />
              <text x="56" y="137" textAnchor="middle" fontSize="22" fontWeight="700" fill="#faf7f1">
                +
              </text>

              {/* Right − magnet */}
              <polygon
                points="194,106 214,106 228,120 228,140 214,154 194,154 180,140 180,120"
                fill="#dcebf0"
                stroke="#1d5a6f"
                strokeWidth="2.5"
              />
              <polygon
                points="196,112 212,112 222,122 222,138 212,148 196,148 186,138 186,122"
                fill="#1d5a6f"
              />
              <text x="204" y="137" textAnchor="middle" fontSize="24" fontWeight="700" fill="#faf7f1">
                −
              </text>

              {/* Center key emblem */}
              <circle cx="130" cy="130" r="31" fill="#faf7f1" stroke="#9b7341" strokeWidth="2" />
              <circle cx="119" cy="130" r="9.5" fill="none" stroke="#221f1c" strokeWidth="3.5" />
              <line x1="129" y1="130" x2="148" y2="130" stroke="#221f1c" strokeWidth="4" strokeLinecap="round" />
              <line x1="141" y1="130" x2="141" y2="139" stroke="#221f1c" strokeWidth="3" />
              <line x1="147" y1="130" x2="147" y2="137" stroke="#221f1c" strokeWidth="3" />

              {/* Spec caption */}
              <text
                x="130"
                y="214"
                textAnchor="middle"
                fontSize="10"
                fill="#6f6659"
                className="font-measure"
              >
                FIG. 01 · ATTRACTION / RÉPULSION
              </text>
            </svg>

            <div className="mt-4 grid w-full max-w-[260px] grid-cols-2 gap-3 text-center text-xs text-[#5c5347]">
              <div className="border-t border-[#cfc3ad] pt-2">
                <p className="font-semibold text-[#221f1c]">Même signe</p>
                <p>Répulsion</p>
              </div>
              <div className="border-t border-[#cfc3ad] pt-2">
                <p className="font-semibold text-[#221f1c]">Signes opposés</p>
                <p>Attraction</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>

      <p className="self-start pt-2 text-xs text-[#6f6659] select-none">
        Fait avec Gemini 4 Helium
      </p>
    </main>
  );
};
