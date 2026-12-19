import React, { useMemo, useState } from 'react';
import { encodeLevelToHash } from '../game/levelCodec';
import { solveLevelBFS, type SolveResult } from '../game/solver';
import type { Coord, DoorDef, LevelDef, MagnetDef, Polarity, RelayDef, ShieldDef } from '../game/types';

interface EditorViewProps {
  initialLevel?: LevelDef | null;
  onPlayLevel: (level: LevelDef) => void;
  onBack: () => void;
}

type ToolId =
  | 'empty'
  | 'wall'
  | 'shield'
  | 'shield-alpha'
  | 'shield-beta'
  | 'relay-alpha'
  | 'relay-beta'
  | 'door-alpha'
  | 'door-beta'
  | 'inverter'
  | 'key'
  | 'lock'
  | 'magnet-pos'
  | 'magnet-neg'
  | 'magnet-double';

const MAGNET_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

const TOOLS: Array<{ id: ToolId; label: string; badge: string; hint: string }> = [
  { id: 'empty', label: 'Gomme', badge: '·', hint: 'Efface la case' },
  { id: 'wall', label: 'Cloison', badge: '■', hint: 'Mur plein' },
  { id: 'shield', label: 'Écran', badge: '▥', hint: 'Plaque fixe' },
  { id: 'shield-alpha', label: 'Écran α', badge: 'α▥', hint: 'Escamotable (relais α)' },
  { id: 'shield-beta', label: 'Écran β', badge: 'β▥', hint: 'Escamotable (relais β)' },
  { id: 'relay-alpha', label: 'Relais α', badge: 'α', hint: 'Ouvre α' },
  { id: 'relay-beta', label: 'Relais β', badge: 'β', hint: 'Ouvre β' },
  { id: 'door-alpha', label: 'Porte α', badge: '╟α', hint: 'Liée au relais α' },
  { id: 'door-beta', label: 'Porte β', badge: '╟β', hint: 'Liée au relais β' },
  { id: 'inverter', label: 'Inverseur', badge: '±', hint: 'Inverse la clé' },
  { id: 'key', label: 'Clé +/−', badge: '⚷', hint: 'Recliquer inverse' },
  { id: 'lock', label: 'Serrure', badge: '◎', hint: 'Arrivée' },
  { id: 'magnet-pos', label: 'Aimant +', badge: '+', hint: 'Charge positive' },
  { id: 'magnet-neg', label: 'Aimant −', badge: '−', hint: 'Charge négative' },
  { id: 'magnet-double', label: 'Bobine ×2', badge: '×2', hint: 'Double force' },
];

function makeStarterLevel(): LevelDef {
  return {
    id: 'custom-draft',
    code: 'ATL',
    chapter: 4,
    chapterTitle: 'Atelier du conservateur',
    title: 'Étude d’atelier',
    note: 'Pièce créée dans l’atelier du conservateur.',
    width: 7,
    height: 5,
    key: { x: 1, y: 2, charge: 1 },
    lock: { x: 5, y: 2 },
    magnets: [
      { id: 'A', label: 'A', x: 0, y: 2, initialPolarity: 1, strength: 1 },
      { id: 'B', label: 'B', x: 6, y: 2, initialPolarity: 1, strength: 1 },
    ],
    walls: [
      { x: 3, y: 0 },
      { x: 3, y: 4 },
    ],
    shields: [],
    relays: [],
    doors: [],
    inverters: [{ x: 3, y: 2 }],
    par: 5,
    hints: [
      'Observez la boussole pour repérer les lignes d’équilibre.',
      'La borne ± inverse le signe de la clé au passage.',
      'Testez un autre ordre d’inversions grâce à Annuler.',
    ],
    solution: [],
  };
}

function makeEmptyLevel(width: number, height: number, title: string): LevelDef {
  const safeW = Math.max(4, Math.min(9, width));
  const safeH = Math.max(4, Math.min(9, height));
  const midY = Math.floor(safeH / 2);
  return {
    id: 'custom-draft',
    code: 'ATL',
    chapter: 4,
    chapterTitle: 'Atelier du conservateur',
    title: title || 'Nouvelle serrure',
    note: 'Pièce créée dans l’atelier du conservateur.',
    width: safeW,
    height: safeH,
    key: { x: 1, y: midY, charge: 1 },
    lock: { x: Math.max(2, safeW - 2), y: midY },
    magnets: [
      { id: 'A', label: 'A', x: 0, y: midY, initialPolarity: 1, strength: 1 },
    ],
    walls: [],
    shields: [],
    relays: [],
    doors: [],
    inverters: [],
    par: 1,
    hints: [
      'Observez la boussole pour repérer les lignes d’équilibre.',
      'Activez la trajectoire fantôme pour anticiper plusieurs impulsions.',
      'Utilisez Annuler librement pour tester un autre ordre d’inversions.',
    ],
    solution: [],
  };
}

function cloneDraft(level: LevelDef): LevelDef {
  return {
    ...level,
    id: 'custom-draft',
    code: 'ATL',
    key: { ...level.key },
    lock: { ...level.lock },
    magnets: level.magnets.map((m) => ({ ...m })),
    walls: level.walls.map((w) => ({ ...w })),
    shields: level.shields.map((s) => ({ ...s })),
    relays: level.relays.map((r) => ({ ...r })),
    doors: level.doors.map((d) => ({ ...d })),
    inverters: (level.inverters ?? []).map((i) => ({ ...i })),
    solution: [],
  };
}

function clearAt(level: LevelDef, x: number, y: number): LevelDef {
  return {
    ...level,
    magnets: level.magnets.filter((m) => !(m.x === x && m.y === y)),
    walls: level.walls.filter((w) => !(w.x === x && w.y === y)),
    shields: level.shields.filter((s) => !(s.x === x && s.y === y)),
    relays: level.relays.filter((r) => !(r.x === x && r.y === y)),
    doors: level.doors.filter((d) => !(d.x === x && d.y === y)),
    inverters: (level.inverters ?? []).filter((i) => !(i.x === x && i.y === y)),
  };
}

function trimOutOfBounds(level: LevelDef, width: number, height: number): LevelDef {
  const inside = (c: Coord) => c.x >= 0 && c.x < width && c.y >= 0 && c.y < height;
  const key: LevelDef['key'] = {
    x: Math.min(width - 1, level.key.x),
    y: Math.min(height - 1, level.key.y),
    charge: level.key.charge,
  };
  let lock: Coord = {
    x: Math.min(width - 1, level.lock.x),
    y: Math.min(height - 1, level.lock.y),
  };
  if (lock.x === key.x && lock.y === key.y) {
    lock = { x: key.x === 0 ? Math.min(width - 1, 1) : 0, y: key.y };
  }
  const notKeyLock = (c: Coord) =>
    !(c.x === key.x && c.y === key.y) && !(c.x === lock.x && c.y === lock.y);

  return {
    ...level,
    width,
    height,
    key,
    lock,
    magnets: level.magnets.filter((m) => inside(m) && notKeyLock(m)),
    walls: level.walls.filter((w) => inside(w) && notKeyLock(w)),
    shields: level.shields.filter((s) => inside(s) && notKeyLock(s)),
    relays: level.relays.filter((r) => inside(r) && notKeyLock(r)),
    doors: level.doors.filter((d) => inside(d) && notKeyLock(d)),
    inverters: (level.inverters ?? []).filter((i) => inside(i) && notKeyLock(i)),
  };
}

function formatSolution(path: string[]): string {
  if (path.length === 0) return 'Déjà résolu.';
  return path.map((step) => (step === 'P' ? 'Imp.' : step)).join(' → ');
}

export const EditorView: React.FC<EditorViewProps> = ({
  initialLevel,
  onPlayLevel,
  onBack,
}) => {
  const [draft, setDraft] = useState<LevelDef>(() =>
    initialLevel ? cloneDraft(initialLevel) : makeStarterLevel()
  );
  const [tool, setTool] = useState<ToolId>('wall');
  const [solveResult, setSolveResult] = useState<SolveResult | null>(null);
  const [notice, setNotice] = useState<string>('');
  const [shareUrl, setShareUrl] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<'url' | 'sol' | null>(null);

  const resetAnalysis = () => {
    setSolveResult(null);
    setShareUrl('');
    setCopiedKey(null);
  };

  const handleCellClick = (x: number, y: number) => {
    setNotice('');
    resetAnalysis();

    const isKey = draft.key.x === x && draft.key.y === y;
    const isLock = draft.lock.x === x && draft.lock.y === y;

    if (tool === 'key') {
      if (isLock) {
        setNotice('Déplacez d’abord la serrure avant d’y poser la clé.');
        return;
      }
      if (isKey) {
        setDraft((prev) => ({
          ...prev,
          key: { ...prev.key, charge: prev.key.charge === 1 ? -1 : 1 },
        }));
        return;
      }
      setDraft((prev) => {
        const cleaned = clearAt(prev, x, y);
        return { ...cleaned, key: { x, y, charge: prev.key.charge } };
      });
      return;
    }

    if (tool === 'lock') {
      if (isKey) {
        setNotice('La serrure ne peut pas recouvrir la clé.');
        return;
      }
      if (isLock) return;
      setDraft((prev) => {
        const cleaned = clearAt(prev, x, y);
        return { ...cleaned, lock: { x, y } };
      });
      return;
    }

    if (isKey || isLock) {
      setNotice('Choisissez l’outil Clé ou Serrure pour déplacer cette pièce.');
      return;
    }

    setDraft((prev) => {
      if (tool === 'empty') {
        return clearAt(prev, x, y);
      }

      if (tool === 'wall') {
        const hasWall = prev.walls.some((w) => w.x === x && w.y === y);
        const cleaned = clearAt(prev, x, y);
        return hasWall ? cleaned : { ...cleaned, walls: [...cleaned.walls, { x, y }] };
      }

      if (tool === 'shield' || tool === 'shield-alpha' || tool === 'shield-beta') {
        const relayId = tool === 'shield-alpha' ? 'alpha' : tool === 'shield-beta' ? 'beta' : undefined;
        const symbol = relayId === 'alpha' ? 'α' : relayId === 'beta' ? 'β' : undefined;
        const same = prev.shields.some(
          (s) => s.x === x && s.y === y && s.relayId === relayId
        );
        const cleaned = clearAt(prev, x, y);
        if (same) return cleaned;
        const nextShield: ShieldDef = relayId ? { x, y, relayId, symbol } : { x, y };
        return { ...cleaned, shields: [...cleaned.shields, nextShield] };
      }

      if (tool === 'relay-alpha' || tool === 'relay-beta') {
        const id = tool === 'relay-alpha' ? 'alpha' : 'beta';
        const symbol = id === 'alpha' ? 'α' : 'β';
        const same = prev.relays.some((r) => r.x === x && r.y === y && r.id === id);
        const cleaned = clearAt(prev, x, y);
        const filteredRelays = cleaned.relays.filter((r) => r.id !== id);
        if (same) return { ...cleaned, relays: filteredRelays };
        const nextRelay: RelayDef = { id, symbol, x, y };
        return { ...cleaned, relays: [...filteredRelays, nextRelay] };
      }

      if (tool === 'door-alpha' || tool === 'door-beta') {
        const relayId = tool === 'door-alpha' ? 'alpha' : 'beta';
        const symbol = relayId === 'alpha' ? 'α' : 'β';
        const same = prev.doors.some(
          (d) => d.x === x && d.y === y && d.relayId === relayId
        );
        const cleaned = clearAt(prev, x, y);
        if (same) return cleaned;
        const nextDoor: DoorDef = {
          id: `door-${relayId}-${x}-${y}`,
          relayId,
          symbol,
          x,
          y,
        };
        return { ...cleaned, doors: [...cleaned.doors, nextDoor] };
      }

      if (tool === 'inverter') {
        const has = (prev.inverters ?? []).some((i) => i.x === x && i.y === y);
        const cleaned = clearAt(prev, x, y);
        return has
          ? cleaned
          : { ...cleaned, inverters: [...(cleaned.inverters ?? []), { x, y }] };
      }

      if (tool === 'magnet-pos' || tool === 'magnet-neg' || tool === 'magnet-double') {
        const existing = prev.magnets.find((m) => m.x === x && m.y === y);
        if (existing) {
          return {
            ...prev,
            magnets: prev.magnets.map((m) => {
              if (m.id !== existing.id) return m;
              if (tool === 'magnet-double') {
                return { ...m, strength: m.strength === 2 ? 1 : 2 };
              }
              const nextPol: Polarity = tool === 'magnet-pos' ? 1 : -1;
              return { ...m, initialPolarity: nextPol };
            }),
          };
        }

        if (prev.magnets.length >= 6) {
          setNotice('Maximum 6 aimants par serrure (raccourcis A–F).');
          return prev;
        }

        const used = new Set(prev.magnets.map((m) => m.label));
        const nextLabel = MAGNET_LABELS.find((l) => !used.has(l)) ?? 'F';
        const cleaned = clearAt(prev, x, y);
        const nextMagnet: MagnetDef = {
          id: nextLabel,
          label: nextLabel,
          x,
          y,
          initialPolarity: tool === 'magnet-neg' ? -1 : 1,
          strength: tool === 'magnet-double' ? 2 : 1,
        };
        return {
          ...cleaned,
          magnets: [...cleaned.magnets, nextMagnet].sort((a, b) =>
            a.label.localeCompare(b.label)
          ),
        };
      }

      return prev;
    });
  };

  const handleResize = (w: number, h: number) => {
    resetAnalysis();
    setNotice('');
    setDraft((prev) => trimOutOfBounds(prev, w, h));
  };

  const buildPlayableLevel = (withSolve?: SolveResult | null): LevelDef => {
    const par = withSolve?.solvable && withSolve.actions > 0 ? withSolve.actions : draft.par || 1;
    const solution = withSolve?.solvable ? withSolve.path : [];
    return {
      ...draft,
      id: 'custom-atelier',
      code: 'ATL',
      chapter: 4,
      chapterTitle: 'Atelier du conservateur',
      title: draft.title.trim() || 'Serrure d’atelier',
      par,
      solution,
    };
  };

  const handleVerify = () => {
    setCopiedKey(null);
    if (draft.magnets.length === 0) {
      setNotice('Placez au moins un aimant pour lancer la vérification.');
      setSolveResult(null);
      return;
    }
    setNotice('');
    const result = solveLevelBFS(draft, 150000);
    setSolveResult(result);
    if (result.solvable && result.actions > 0) {
      setDraft((prev) => ({ ...prev, par: result.actions, solution: result.path }));
    }
  };

  const handlePlay = () => {
    if (draft.magnets.length === 0) {
      setNotice('Placez au moins un aimant avant d’essayer la serrure.');
      return;
    }
    const levelToPlay = buildPlayableLevel(solveResult);
    onPlayLevel(levelToPlay);
  };

  const handleShare = async () => {
    setCopiedKey(null);
    if (draft.magnets.length === 0) {
      setNotice('Placez au moins un aimant avant de générer un lien.');
      return;
    }
    const level = buildPlayableLevel(solveResult);
    const hash = encodeLevelToHash(level);
    const base =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : '';
    const fullUrl = `${base}${hash}`;
    setShareUrl(fullUrl);
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(fullUrl);
        setCopiedKey('url');
      } catch {
        setCopiedKey(null);
      }
    }
  };

  const handleCopySolution = async () => {
    if (!solveResult?.solvable) return;
    const text = formatSolution(solveResult.path);
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        setCopiedKey('sol');
      } catch {
        setCopiedKey(null);
      }
    }
  };

  const activeToolMeta = TOOLS.find((t) => t.id === tool)!;

  const missingRelays = useMemo(() => {
    const relayIds = new Set(draft.relays.map((r) => r.id));
    const missing: string[] = [];
    for (const d of draft.doors) {
      if (!relayIds.has(d.relayId) && !missing.includes(d.symbol)) {
        missing.push(d.symbol);
      }
    }
    for (const s of draft.shields) {
      if (s.relayId && !relayIds.has(s.relayId)) {
        const sym = s.symbol ?? (s.relayId === 'alpha' ? 'α' : 'β');
        if (!missing.includes(sym)) missing.push(sym);
      }
    }
    return missing;
  }, [draft.doors, draft.relays, draft.shields]);

  return (
    <div className="mx-auto flex min-h-screen max-w-[1140px] flex-col px-4 py-4 sm:px-6 sm:py-5">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#cfc3ad] pb-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[38px] rounded-sm border border-[#cfc3ad] bg-[#faf7f1] px-3 text-xs font-semibold text-[#221f1c] hover:bg-[#e7dfd0] cursor-pointer whitespace-nowrap"
          >
            Retour
          </button>
          <h1 className="font-editorial text-xl font-semibold tracking-tight text-[#221f1c]">
            Atelier du conservateur
          </h1>
        </div>
        <span className="font-measure text-xs text-[#6f6659]">
          {draft.width}×{draft.height} · {draft.magnets.length}/6 aimants
        </span>
      </header>

      <main className="mt-5 grid flex-1 grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Left: Editable Grid */}
        <section className="flex flex-col gap-3 lg:col-span-7">
          <div className="specimen-frame rounded-sm p-3 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5c5347]">
              <span>
                Outil actif : <strong className="text-[#221f1c]">{activeToolMeta.label}</strong>
                <span aria-hidden="true" className="mx-1.5 text-[#a49680]">·</span>
                {activeToolMeta.hint}
              </span>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1 font-measure">
                  <span>L</span>
                  <select
                    aria-label="Largeur de la grille"
                    value={draft.width}
                    onChange={(e) => handleResize(Number(e.target.value), draft.height)}
                    className="rounded-sm border border-[#cfc3ad] bg-[#faf7f1] px-1.5 py-1 text-xs text-[#221f1c]"
                  >
                    {[4, 5, 6, 7, 8, 9].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
                <span aria-hidden="true" className="text-[#a49680]">×</span>
                <label className="flex items-center gap-1 font-measure">
                  <span>H</span>
                  <select
                    aria-label="Hauteur de la grille"
                    value={draft.height}
                    onChange={(e) => handleResize(draft.width, Number(e.target.value))}
                    className="rounded-sm border border-[#cfc3ad] bg-[#faf7f1] px-1.5 py-1 text-xs text-[#221f1c]"
                  >
                    {[4, 5, 6, 7, 8, 9].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <div
              className="mx-auto grid w-full max-w-[540px] gap-1"
              style={{ gridTemplateColumns: `repeat(${draft.width}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: draft.height }).map((_, y) =>
                Array.from({ length: draft.width }).map((__, x) => {
                  const isKey = draft.key.x === x && draft.key.y === y;
                  const isLock = draft.lock.x === x && draft.lock.y === y;
                  const magnet = draft.magnets.find((m) => m.x === x && m.y === y);
                  const isWall = draft.walls.some((w) => w.x === x && w.y === y);
                  const shield = draft.shields.find((s) => s.x === x && s.y === y);
                  const relay = draft.relays.find((r) => r.x === x && r.y === y);
                  const door = draft.doors.find((d) => d.x === x && d.y === y);
                  const isInv = (draft.inverters ?? []).some((i) => i.x === x && i.y === y);

                  let cellClass = 'bg-[#f4efe4] border-[#d3c7b2] text-[#5c5347] hover:bg-[#e8e0cf]';
                  let content: React.ReactNode = null;
                  let cellLabel = `Case ${x + 1}, ${y + 1}`;

                  if (isKey) {
                    cellClass =
                      draft.key.charge === 1
                        ? 'bg-[#f5e2dc] border-[#a8442a] text-[#772c18]'
                        : 'bg-[#dcebf0] border-[#1d5a6f] text-[#113c4b]';
                    content = (
                      <span className="flex flex-col items-center leading-none">
                        <span className="text-base font-bold">⚷</span>
                        <span className="font-measure text-[10px] font-bold">
                          {draft.key.charge === 1 ? '+' : '−'}
                        </span>
                      </span>
                    );
                    cellLabel += `, clé ${draft.key.charge === 1 ? 'positive' : 'négative'}`;
                  } else if (isLock) {
                    cellClass = 'bg-[#efe4cc] border-[#9b7341] text-[#6f5029]';
                    content = <span className="text-lg font-bold">◎</span>;
                    cellLabel += ', serrure';
                  } else if (magnet) {
                    const pos = magnet.initialPolarity === 1;
                    cellClass = pos
                      ? 'bg-[#a8442a] border-[#772c18] text-[#faf7f1]'
                      : 'bg-[#1d5a6f] border-[#113c4b] text-[#faf7f1]';
                    content = (
                      <span className="flex flex-col items-center leading-none">
                        <span className="text-sm font-bold">{pos ? '+' : '−'}</span>
                        <span className="font-measure text-[10px] opacity-90">
                          {magnet.label}
                          {magnet.strength === 2 ? '×2' : ''}
                        </span>
                      </span>
                    );
                    cellLabel += `, aimant ${magnet.label} ${pos ? '+' : '−'}${magnet.strength === 2 ? ' double' : ''}`;
                  } else if (isWall) {
                    cellClass = 'bg-[#36312c] border-[#221f1c] text-[#847a6c]';
                    content = <span className="sr-only">Cloison</span>;
                    cellLabel += ', cloison';
                  } else if (shield) {
                    cellClass = shield.relayId
                      ? 'bg-[#d9b99b] border-[#8b5a2b] text-[#4b2d12]'
                      : 'bg-[#7d776f] border-[#524c45] text-[#faf7f1]';
                    content = (
                      <span className="font-editorial text-xs font-bold">
                        {shield.symbol ? `${shield.symbol}▥` : '▥'}
                      </span>
                    );
                    cellLabel += shield.relayId ? `, écran ${shield.symbol}` : ', écran fixe';
                  } else if (relay) {
                    cellClass = 'bg-[#f4ebd4] border-[#9b7341] border-dashed text-[#6f5029]';
                    content = <span className="font-editorial text-sm font-bold">{relay.symbol}</span>;
                    cellLabel += `, relais ${relay.symbol}`;
                  } else if (door) {
                    cellClass = 'bg-[#dfd3be] border-[#6f5029] text-[#473319]';
                    content = (
                      <span className="font-editorial text-xs font-bold">╟{door.symbol}</span>
                    );
                    cellLabel += `, porte ${door.symbol}`;
                  } else if (isInv) {
                    cellClass = 'bg-[#e8e1ee] border-[#5b4b73] text-[#3d2f52]';
                    content = <span className="font-measure text-sm font-bold">±</span>;
                    cellLabel += ', borne d’inversion';
                  }

                  return (
                    <button
                      key={`${x}-${y}`}
                      type="button"
                      onClick={() => handleCellClick(x, y)}
                      aria-label={cellLabel}
                      className={`aspect-square flex items-center justify-center rounded-[2px] border transition-colors cursor-pointer select-none ${cellClass}`}
                    >
                      {content}
                    </button>
                  );
                })
              )}
            </div>

            {missingRelays.length > 0 && (
              <p className="mt-3 text-xs text-[#8e341e]">
                Relais manquant pour : <span className="font-editorial font-semibold">{missingRelays.join(', ')}</span>.
              </p>
            )}
            {notice && <p className="mt-3 text-xs font-medium text-[#8e341e]">{notice}</p>}
          </div>

          {/* Palette */}
          <div className="specimen-frame rounded-sm p-3.5 sm:p-4">
            <p className="mb-2.5 text-xs font-semibold text-[#6f5029]">Pièces du mécanisme</p>
            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
              {TOOLS.map((item) => {
                const active = item.id === tool;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTool(item.id)}
                    aria-pressed={active}
                    className={`min-h-[44px] flex flex-col items-center justify-center rounded-sm border px-1.5 py-1 text-center transition-colors cursor-pointer ${
                      active
                        ? 'border-[#221f1c] bg-[#221f1c] text-[#faf7f1]'
                        : 'border-[#cfc3ad] bg-[#faf7f1] text-[#221f1c] hover:bg-[#ebe3d4]'
                    }`}
                  >
                    <span className="font-measure text-xs font-bold leading-none">{item.badge}</span>
                    <span className="mt-1 text-[10px] leading-none">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right: Metadata, BFS Check, Play & Share */}
        <aside className="flex flex-col gap-3.5 lg:col-span-5">
          <div className="specimen-frame rounded-sm p-4">
            <label className="block text-xs font-semibold text-[#6f5029]" htmlFor="atelier-title">
              Titre de la serrure
            </label>
            <input
              id="atelier-title"
              type="text"
              maxLength={48}
              value={draft.title}
              onChange={(e) => {
                resetAnalysis();
                setDraft((prev) => ({ ...prev, title: e.target.value }));
              }}
              className="mt-1.5 w-full rounded-sm border border-[#cfc3ad] bg-[#faf7f1] px-3 py-2 text-sm text-[#221f1c]"
            />

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleVerify}
                className="min-h-[46px] w-full rounded-sm bg-[#221f1c] px-4 text-sm font-semibold text-[#faf7f1] hover:bg-[#3a342e] cursor-pointer"
              >
                Vérifier (BFS)
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handlePlay}
                  className="min-h-[42px] rounded-sm border border-[#9b7341] bg-[#f4ebd4] px-3 text-xs font-semibold text-[#473319] hover:bg-[#eadcb8] cursor-pointer"
                >
                  Jouer
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="min-h-[42px] rounded-sm border border-[#cfc3ad] bg-[#faf7f1] px-3 text-xs font-semibold text-[#221f1c] hover:bg-[#e7dfd0] cursor-pointer"
                >
                  Partager le lien
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    resetAnalysis();
                    setNotice('');
                    setDraft(makeStarterLevel());
                  }}
                  className="min-h-[38px] rounded-sm border border-[#ddd3c0] bg-transparent px-3 text-xs text-[#5c5347] hover:bg-[#efe9dc] cursor-pointer"
                >
                  Modèle de base
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetAnalysis();
                    setNotice('');
                    setDraft(makeEmptyLevel(draft.width, draft.height, draft.title));
                  }}
                  className="min-h-[38px] rounded-sm border border-[#ddd3c0] bg-transparent px-3 text-xs text-[#5c5347] hover:bg-[#efe9dc] cursor-pointer"
                >
                  Vider la grille
                </button>
              </div>
            </div>
          </div>

          {solveResult && (
            <div className="specimen-frame rounded-sm p-4 text-sm">
              {solveResult.solvable ? (
                <>
                  <p className="font-semibold text-[#1d5a6f]">
                    Serrure résoluble · Par optimal :{' '}
                    <span className="font-measure">{solveResult.actions}</span>
                  </p>
                  <p className="mt-1 text-xs text-[#6f6659]">
                    {solveResult.visitedStates} états explorés dans votre navigateur.
                  </p>
                  <div className="mt-3 rounded-sm border border-[#ddd3c0] bg-[#faf7f1] p-2.5 font-measure text-xs leading-relaxed text-[#221f1c] break-words">
                    {formatSolution(solveResult.path)}
                  </div>
                  <button
                    type="button"
                    onClick={handleCopySolution}
                    className="mt-2.5 min-h-[38px] rounded-sm border border-[#cfc3ad] bg-[#faf7f1] px-3 text-xs font-semibold text-[#221f1c] hover:bg-[#e7dfd0] cursor-pointer"
                  >
                    {copiedKey === 'sol' ? 'Solution copiée' : 'Copier la solution'}
                  </button>
                </>
              ) : (
                <>
                  <p className="font-semibold text-[#8e341e]">
                    {solveResult.exhausted
                      ? 'Recherche interrompue (limite atteinte)'
                      : 'Aucune solution trouvée'}
                  </p>
                  <p className="mt-1 text-xs text-[#5c5347]">
                    {solveResult.exhausted
                      ? `${solveResult.visitedStates} états explorés sans atteindre la serrure. Essayez de réduire la grille ou le nombre d’aimants.`
                      : `Tous les ${solveResult.visitedStates} états accessibles ont été explorés.`}
                  </p>
                </>
              )}
            </div>
          )}

          {shareUrl && (
            <div className="specimen-frame rounded-sm p-4 text-xs text-[#4f473c]">
              <p className="font-semibold text-[#221f1c]">
                {copiedKey === 'url'
                  ? 'Lien copié dans le presse-papiers'
                  : 'Lien prêt à copier'}
              </p>
              <input
                type="text"
                readOnly
                value={shareUrl}
                onFocus={(e) => e.currentTarget.select()}
                aria-label="Lien de partage de la serrure"
                className="mt-2 w-full rounded-sm border border-[#cfc3ad] bg-[#faf7f1] px-2.5 py-2 font-measure text-[11px] text-[#221f1c]"
              />
              <p className="mt-2 text-[11px] leading-relaxed text-[#6f6659]">
                Aucun serveur requis : la serrure complète est encodée dans l’ancre de l’URL.
              </p>
            </div>
          )}

          <p className="text-xs leading-relaxed text-[#6f6659]">
            Astuce : recliquez sur la clé avec <strong>Clé +/−</strong> pour inverser son signe,
            ou sur un aimant avec <strong>Bobine ×2</strong> pour doubler sa puissance.
          </p>
        </aside>
      </main>
    </div>
  );
};
