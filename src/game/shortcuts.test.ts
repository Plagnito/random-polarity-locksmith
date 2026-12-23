import { describe, expect, it } from 'vitest';
import { LEVELS } from './levels';
import { LETTER_SHORTCUTS, magnetKeysLabel, resolveShortcut } from './shortcuts';
import type { MagnetDef } from './types';

const magnets = (n: number): MagnetDef[] =>
  ['A', 'B', 'C', 'D', 'E', 'F']
    .slice(0, n)
    .map((label, i) => ({ id: `m${i}`, label, x: i, y: 0, initialPolarity: 1 }));

describe('raccourcis clavier', () => {
  it('A à F et 1 à 6 inversent les aimants, B compris', () => {
    magnets(6).forEach((m, i) => {
      expect(resolveShortcut(m.label, magnets(6))).toEqual({ magnetId: m.id });
      expect(resolveShortcut(m.label.toLowerCase(), magnets(6))).toEqual({ magnetId: m.id });
      expect(resolveShortcut(String(i + 1), magnets(6))).toEqual({ magnetId: m.id });
    });
  });

  it('chaque aimant de chaque niveau répond à sa lettre', () => {
    for (const level of LEVELS) {
      for (const m of level.magnets) {
        expect(resolveShortcut(m.label, level.magnets), `${level.id} ${m.label}`).toEqual({ magnetId: m.id });
      }
    }
  });

  it('aucune action ne prend une lettre d’aimant, et V affiche les boussoles', () => {
    expect(Object.keys(LETTER_SHORTCUTS).filter((k) => /[a-f]/.test(k))).toEqual([]);
    expect(resolveShortcut('v', magnets(6))).toEqual({ action: 'compass' });
    expect(resolveShortcut('B', magnets(1))).toBeNull();
  });
});

describe('libellé des touches', () => {
  it('singulier avec un seul aimant', () => {
    expect(magnetKeysLabel(magnets(1))).toBe('Touche A');
    expect(magnetKeysLabel(magnets(3))).toBe('Touches A–C');
  });
});
