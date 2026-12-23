# Polarity Locksmith

Un jeu de réflexion magnétique en français conçu pour le catalogue **Plagnito Random**.

Vous assurez la garde de nuit d’un musée consacré aux serrures impossibles. La clé reste enfermée dans chaque mécanisme : inversez les polarités des électro-aimants, lisez la prévision du champ net, puis envoyez une impulsion pour déplacer la clé d’une case à la fois jusqu’à la serrure.

## Fonctionnalités

- **20 niveaux faits à la main** répartis en 4 chapitres (L’établi de l’apprenti, La galerie blindée, Le caveau impossible, L’annexe des inversions), tous vérifiés par recherche BFS optimale.
- **Physique magnétique déterministe** : attraction/répulsion selon le signe (`+` / `−`), décroissance en `1/d²`, départage horizontal explicite en cas d’égalité (`|Fx| = |Fy|`), bobines doubles (`×2`), bornes d’inversion de charge de la clé (`±`), plaques écrans en mu-métal fixes et escamotables liées à des relais (`α` / `β`).
- **Lecture du champ & confort de jeu** : carte de boussoles optionnelle (`V`), trajectoire fantôme multi-coups (`T`), trace de tentative, décomposition `Fx` / `Fy` à l’inspection, barre de domination (`%`), mode tactile sécurisé (`Tap : voir / inverser`) et annotations gravées sur les premiers tableaux.
- **Atelier du conservateur intégré** : éditeur de serrures statique avec vérification BFS en direct dans le navigateur, calcul du par optimal, copie/essai de la solution et partage sans serveur via l’ancre d’URL (`#atelier=...`).
- **Outils & maîtrise** : annulation illimitée (charge de la clé et trace restaurées), redémarrage immédiat, 3 indices gradués par niveau, étoiles de laiton et badges de maîtrise (*Par atteint*, *Sans impulsion bloquée*, *Sans indice*).
- **Accessibilité & hors ligne** : polarités distinguées par la forme et le symbole en plus de la couleur, souris/tactile/clavier, respect de `prefers-reduced-motion`, audio Web Audio adaptatif modulé par la force du champ avec bouton muet.
- **Progression** : sur random.plagnito.com, le site garde les étoiles et les serrures ouvertes (capacité `progression` de `random.json`, voir `src/game/atlas.ts`). Le jeu lui-même n'écrit rien sur l'appareil : ailleurs, tout se réinitialise au rechargement.

## Commandes

```bash
npm install
npm run dev       # Lance le serveur de développement Vite sur le port 3000
npm test          # Exécute les tests unitaires et vérifie les 20 niveaux (Vitest)
npm run typecheck # Vérifie les types TypeScript
npm run build     # Génère le build statique relatif dans dist/
```

## Contraintes catalogue

- Build statique Vite avec `base: './'` (chemins relatifs compatibles avec un sous-chemin).
- Aucun serveur, API, clé d’environnement, police ou ressource CDN externe.
- Aucun stockage persistant (`localStorage`, `sessionStorage`, IndexedDB, cookies).
- Le dossier `dist/` est généré par `npm run build` et n’est pas ignoré par `.gitignore`.

## Métadonnées

Les métadonnées du catalogue se trouvent dans `random.json` à la racine du dépôt.
