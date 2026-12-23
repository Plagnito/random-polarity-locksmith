import { describe, expect, it } from 'vitest';
import { relire } from './sauvegarde';

const niveaux = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
const fait = { completed: true, bestActions: 4, stars: 2, noBlocked: true, noHints: false };

describe('sauvegarde', () => {
  it('commence à zéro sans sauvegarde, ou si elle est illisible', () => {
    for (const brut of [null, undefined, 'x', 3, [], { progress: [] }, { progress: { a: 'x' }, levelIndex: 9 }]) {
      expect(relire(brut, niveaux)).toEqual({ progress: {}, unlockedCount: 1, levelIndex: 0, muted: false });
    }
  });
  it('rend ce qui a été écrit, après un aller-retour en texte', () => {
    const ecrit = { progress: { a: fait, b: fait }, unlockedCount: 3, levelIndex: 2, muted: true };
    expect(relire(JSON.parse(JSON.stringify(ecrit)), niveaux)).toEqual(ecrit);
  });
  it('ignore les niveaux inconnus et les valeurs fausses, et ne dépasse pas le dernier niveau', () => {
    const lu = relire({ progress: { z: fait, a: { ...fait, stars: 7 }, c: fait }, levelIndex: -1 }, niveaux);
    expect(Object.keys(lu.progress)).toEqual(['c']);
    expect(lu.unlockedCount).toBe(3);
    expect(lu.levelIndex).toBe(0);
  });
});
