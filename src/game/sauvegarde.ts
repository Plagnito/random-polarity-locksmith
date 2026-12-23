import type { LevelProgress } from './types';

export interface Sauvegarde {
  progress: Record<string, LevelProgress>;
  unlockedCount: number;
  levelIndex: number;
  muted: boolean;
}

const estObjet = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Relit une sauvegarde sans lui faire confiance : tout ce qui n'est pas conforme est ignoré. */
export function relire(brut: unknown, niveaux: readonly { id: string }[]): Sauvegarde {
  const src = estObjet(brut) ? brut : {};
  const lus = estObjet(src.progress) ? src.progress : {};
  const progress: Record<string, LevelProgress> = {};
  let ouverts = 1;
  niveaux.forEach(({ id }, i) => {
    const p = lus[id];
    if (!estObjet(p) || p.completed !== true) return;
    const actions = Number(p.bestActions);
    const stars = Number(p.stars);
    if (!Number.isInteger(actions) || actions < 1 || ![1, 2, 3].includes(stars)) return;
    progress[id] = {
      completed: true,
      bestActions: actions,
      stars: stars as 1 | 2 | 3,
      noBlocked: p.noBlocked === true,
      noHints: p.noHints === true,
    };
    ouverts = Math.min(niveaux.length, i + 2);
  });
  const index = Number(src.levelIndex);
  return {
    progress,
    unlockedCount: ouverts,
    levelIndex: Number.isInteger(index) && index >= 0 && index < ouverts ? index : 0,
    muted: src.muted === true,
  };
}
