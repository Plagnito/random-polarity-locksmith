/**
 * Le pont de random.plagnito.com : `window.atlasJeu`, posé par le site avant le jeu. Le jeu n'écrit rien
 * lui-même sur l'appareil et n'ouvre aucune connexion. Ailleurs (fichier local, aperçu), le pont est absent
 * et la progression dure le temps de la visite.
 */
interface AtlasJeu {
  capacites?: { progression?: boolean; memoire?: boolean } | null;
  charger(): Record<string, string>;
  sauver(donnees: Record<string, string>): void;
}
const pont = (): AtlasJeu | undefined =>
  typeof window === 'undefined' ? undefined : (window as unknown as { atlasJeu?: AtlasJeu }).atlasJeu;

/** Gardée d'une visite à l'autre : sur le compte (`progression`), ou dans ce navigateur sans compte (`memoire`). */
export const progressionGardee = (): boolean => {
  const c = pont()?.capacites;
  return Boolean(c?.progression || c?.memoire);
};

export function lireSauvegarde(): unknown {
  if (!progressionGardee()) return null;
  try {
    return JSON.parse(pont()!.charger().partie ?? 'null');
  } catch {
    return null;
  }
}
export function ecrireSauvegarde(partie: unknown): void {
  if (!progressionGardee()) return;
  try {
    pont()!.sauver({ partie: JSON.stringify(partie) });
  } catch {
    /* le jeu continue sans sauvegarde */
  }
}
