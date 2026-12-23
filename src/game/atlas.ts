/**
 * Le pont de random.plagnito.com : `window.atlasJeu`, posé par le site avant le jeu. Le jeu n'écrit rien
 * lui-même sur l'appareil et n'ouvre aucune connexion. Ailleurs (fichier local, aperçu), le pont est absent
 * et la progression dure le temps de la visite.
 */
interface AtlasJeu {
  capacites?: { progression?: boolean } | null;
  charger(): Record<string, string>;
  sauver(donnees: Record<string, string>): void;
}
const pont = (): AtlasJeu | undefined =>
  typeof window === 'undefined' ? undefined : (window as unknown as { atlasJeu?: AtlasJeu }).atlasJeu;

/** La progression est-elle gardée d'une visite à l'autre ? */
export const progressionGardee = (): boolean => Boolean(pont()?.capacites?.progression);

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
