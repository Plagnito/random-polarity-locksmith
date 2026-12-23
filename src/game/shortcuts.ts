import type { MagnetDef } from './types';

/** Raccourcis à une lettre. A à F inversent les aimants : aucune de ces lettres ne doit servir ici. */
export const LETTER_SHORTCUTS = {
  m: 'mute',
  v: 'compass',
  t: 'trajectory',
  z: 'undo',
  r: 'restart',
  h: 'hint',
} as const;

export type ShortcutAction = (typeof LETTER_SHORTCUTS)[keyof typeof LETTER_SHORTCUTS];
export type KeyTarget = { action: ShortcutAction } | { magnetId: string } | null;

/** Ce que fait une lettre ou un chiffre pendant la partie : inverser un aimant (A–F, 1–6) ou une action. */
export function resolveShortcut(key: string, magnets: MagnetDef[]): KeyTarget {
  const lower = key.toLowerCase();
  const magnet =
    magnets.find((m) => m.label.toLowerCase() === lower) ??
    (/^[1-6]$/.test(key) ? magnets[Number(key) - 1] : undefined);
  if (magnet) return { magnetId: magnet.id };
  if (Object.hasOwn(LETTER_SHORTCUTS, lower)) {
    return { action: LETTER_SHORTCUTS[lower as keyof typeof LETTER_SHORTCUTS] };
  }
  return null;
}

/** « Touche A » avec un seul aimant, « Touches A–C » avec plusieurs. */
export function magnetKeysLabel(magnets: MagnetDef[]): string {
  const first = magnets[0]?.label ?? 'A';
  const last = magnets[magnets.length - 1]?.label ?? 'A';
  return magnets.length > 1 ? `Touches ${first}–${last}` : `Touche ${first}`;
}
