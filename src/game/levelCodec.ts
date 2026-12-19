import type { Coord, DoorDef, LevelDef, MagnetDef, Polarity, RelayDef, ShieldDef } from './types';

interface CompactLevelPayload {
  v: 1;
  t: string;
  w: number;
  h: number;
  k: [number, number, Polarity];
  l: [number, number];
  m: Array<[string, number, number, Polarity, 1 | 2]>;
  wl: Array<[number, number]>;
  sh: Array<[number, number, string?]>;
  r: Array<[string, string, number, number]>;
  d: Array<[string, string, number, number]>;
  i: Array<[number, number]>;
  p: number;
}

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const mod = padded.length % 4;
  const b64 = mod === 0 ? padded : padded + '='.repeat(4 - mod);
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeLevelToHash(level: LevelDef): string {
  const payload: CompactLevelPayload = {
    v: 1,
    t: level.title.slice(0, 48),
    w: level.width,
    h: level.height,
    k: [level.key.x, level.key.y, level.key.charge],
    l: [level.lock.x, level.lock.y],
    m: level.magnets.map((m) => [m.label, m.x, m.y, m.initialPolarity, m.strength === 2 ? 2 : 1]),
    wl: level.walls.map((c) => [c.x, c.y]),
    sh: level.shields.map((s) => (s.relayId ? [s.x, s.y, s.relayId] : [s.x, s.y])),
    r: level.relays.map((r) => [r.id, r.symbol, r.x, r.y]),
    d: level.doors.map((d) => [d.relayId, d.symbol, d.x, d.y]),
    i: (level.inverters ?? []).map((inv) => [inv.x, inv.y]),
    p: level.par,
  };
  return `#atelier=${toBase64Url(JSON.stringify(payload))}`;
}

function isValidCoordPair(pair: unknown, w: number, h: number): pair is [number, number] {
  return (
    Array.isArray(pair) &&
    pair.length >= 2 &&
    typeof pair[0] === 'number' &&
    typeof pair[1] === 'number' &&
    Number.isInteger(pair[0]) &&
    Number.isInteger(pair[1]) &&
    pair[0] >= 0 &&
    pair[0] < w &&
    pair[1] >= 0 &&
    pair[1] < h
  );
}

export function decodeLevelFromHash(hash: string): LevelDef | null {
  if (!hash || !hash.startsWith('#atelier=')) {
    return null;
  }
  try {
    const raw = fromBase64Url(hash.slice('#atelier='.length));
    const data = JSON.parse(raw) as Partial<CompactLevelPayload>;
    if (data.v !== 1) return null;
    if (
      typeof data.w !== 'number' ||
      typeof data.h !== 'number' ||
      !Number.isInteger(data.w) ||
      !Number.isInteger(data.h) ||
      data.w < 4 ||
      data.w > 9 ||
      data.h < 4 ||
      data.h > 9
    ) {
      return null;
    }
    if (!Array.isArray(data.k) || !isValidCoordPair(data.k, data.w, data.h)) return null;
    const keyCharge = data.k[2];
    if (keyCharge !== 1 && keyCharge !== -1) return null;
    if (!Array.isArray(data.l) || !isValidCoordPair(data.l, data.w, data.h)) return null;
    if (!Array.isArray(data.m) || data.m.length === 0 || data.m.length > 6) return null;

    const occupied = new Set<string>();
    const claim = (x: number, y: number): boolean => {
      const k = `${x},${y}`;
      if (occupied.has(k)) return false;
      occupied.add(k);
      return true;
    };

    if (!claim(data.k[0], data.k[1]) || !claim(data.l[0], data.l[1])) return null;

    const magnets: MagnetDef[] = [];
    for (let idx = 0; idx < data.m.length; idx++) {
      const item = data.m[idx];
      if (!Array.isArray(item) || item.length < 4) return null;
      const [label, mx, my, pol, strength] = item;
      if (typeof label !== 'string' || !label) return null;
      if (!isValidCoordPair([mx, my], data.w, data.h) || !claim(mx, my)) return null;
      if (pol !== 1 && pol !== -1) return null;
      const safeLabel = label.slice(0, 1).toUpperCase();
      magnets.push({
        id: safeLabel,
        label: safeLabel,
        x: mx,
        y: my,
        initialPolarity: pol,
        strength: strength === 2 ? 2 : 1,
      });
    }

    const walls: Coord[] = [];
    for (const pair of Array.isArray(data.wl) ? data.wl : []) {
      if (isValidCoordPair(pair, data.w, data.h) && claim(pair[0], pair[1])) {
        walls.push({ x: pair[0], y: pair[1] });
      }
    }

    const relays: RelayDef[] = [];
    for (const item of Array.isArray(data.r) ? data.r : []) {
      if (
        Array.isArray(item) &&
        item.length >= 4 &&
        typeof item[0] === 'string' &&
        typeof item[1] === 'string' &&
        isValidCoordPair([item[2], item[3]], data.w, data.h) &&
        claim(item[2], item[3])
      ) {
        relays.push({
          id: item[0].slice(0, 12),
          symbol: item[1].slice(0, 2),
          x: item[2],
          y: item[3],
        });
      }
    }

    const shields: ShieldDef[] = [];
    for (const item of Array.isArray(data.sh) ? data.sh : []) {
      const rawRelayId = Array.isArray(item) && item.length >= 3 ? item[2] : undefined;
      if (isValidCoordPair(item, data.w, data.h) && claim(item[0], item[1])) {
        const relayId = typeof rawRelayId === 'string' ? rawRelayId : undefined;
        const symbol = relayId === 'alpha' ? 'α' : relayId === 'beta' ? 'β' : undefined;
        shields.push({ x: item[0], y: item[1], relayId, symbol });
      }
    }

    const doors: DoorDef[] = [];
    for (let idx = 0; idx < (Array.isArray(data.d) ? data.d.length : 0); idx++) {
      const item = data.d![idx];
      if (
        Array.isArray(item) &&
        item.length >= 4 &&
        typeof item[0] === 'string' &&
        typeof item[1] === 'string' &&
        isValidCoordPair([item[2], item[3]], data.w, data.h) &&
        claim(item[2], item[3])
      ) {
        doors.push({
          id: `door-${idx}`,
          relayId: item[0].slice(0, 12),
          symbol: item[1].slice(0, 2),
          x: item[2],
          y: item[3],
        });
      }
    }

    const inverters: Coord[] = [];
    for (const pair of Array.isArray(data.i) ? data.i : []) {
      if (isValidCoordPair(pair, data.w, data.h) && claim(pair[0], pair[1])) {
        inverters.push({ x: pair[0], y: pair[1] });
      }
    }

    const title = typeof data.t === 'string' && data.t.trim() ? data.t.trim().slice(0, 48) : 'Serrure partagée';
    const par = typeof data.p === 'number' && Number.isInteger(data.p) && data.p > 0 ? data.p : 1;

    return {
      id: 'custom-shared',
      code: 'ATL',
      chapter: 4,
      chapterTitle: 'Atelier du conservateur',
      title,
      note: 'Pièce partagée depuis un lien d’atelier. Vérifiée localement dans votre navigateur.',
      width: data.w,
      height: data.h,
      key: { x: data.k[0], y: data.k[1], charge: keyCharge },
      lock: { x: data.l[0], y: data.l[1] },
      magnets,
      walls,
      shields,
      relays,
      doors,
      inverters,
      par,
      hints: [
        'Observez le champ de boussoles pour repérer les lignes d’équilibre.',
        'Activez la trajectoire fantôme pour anticiper plusieurs impulsions.',
        'Utilisez Annuler librement pour tester un autre ordre d’inversions.',
      ],
      solution: [],
    };
  } catch {
    return null;
  }
}
