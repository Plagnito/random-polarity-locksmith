import { calculateField } from './physics';
import type { LevelDef, Polarity, SolutionStep } from './types';

export interface SolveResult {
  solvable: boolean;
  actions: number;
  path: SolutionStep[];
  visitedStates: number;
  exhausted: boolean;
}

/**
 * Pure deterministic BFS solver finding the shortest action sequence (flips + pulses).
 * Safe to run both in Vitest and in the browser level editor.
 */
export function solveLevelBFS(level: LevelDef, maxStates = 150000): SolveResult {
  interface Node {
    x: number;
    y: number;
    charge: Polarity;
    pols: Record<string, Polarity>;
    relays: string[];
    path: SolutionStep[];
  }

  const initialPols: Record<string, Polarity> = {};
  for (const m of level.magnets) {
    initialPols[m.id] = m.initialPolarity;
  }

  const keyOf = (
    x: number,
    y: number,
    charge: Polarity,
    pols: Record<string, Polarity>,
    relays: string[]
  ) => {
    const pStr = level.magnets.map((m) => (pols[m.id] === 1 ? '+' : '-')).join('');
    const rStr = relays.length > 0 ? [...relays].sort().join(',') : '';
    return `${x},${y}|${charge === 1 ? '+' : '-'}|${pStr}|${rStr}`;
  };

  if (level.key.x === level.lock.x && level.key.y === level.lock.y) {
    return { solvable: true, actions: 0, path: [], visitedStates: 1, exhausted: false };
  }

  const visited = new Set<string>();
  const queue: Node[] = [
    {
      x: level.key.x,
      y: level.key.y,
      charge: level.key.charge,
      pols: initialPols,
      relays: [],
      path: [],
    },
  ];
  visited.add(keyOf(level.key.x, level.key.y, level.key.charge, initialPols, []));

  let head = 0;
  while (head < queue.length && visited.size < maxStates) {
    const node = queue[head++];

    // Pulse action
    const field = calculateField(level, { x: node.x, y: node.y }, node.pols, node.relays, node.charge);
    if (!field.isZero && field.blocker === null && field.targetCell) {
      const nx = field.targetCell.x;
      const ny = field.targetCell.y;
      const nRelays = [...node.relays];
      for (const r of level.relays) {
        if (r.x === nx && r.y === ny && !nRelays.includes(r.id)) {
          nRelays.push(r.id);
        }
      }
      const hitInverter = Boolean(level.inverters?.some((inv) => inv.x === nx && inv.y === ny));
      const nCharge: Polarity = hitInverter ? (node.charge === 1 ? -1 : 1) : node.charge;
      const nextPath = [...node.path, 'P'];

      if (nx === level.lock.x && ny === level.lock.y) {
        return {
          solvable: true,
          actions: nextPath.length,
          path: nextPath,
          visitedStates: visited.size,
          exhausted: false,
        };
      }

      const sig = keyOf(nx, ny, nCharge, node.pols, nRelays);
      if (!visited.has(sig)) {
        visited.add(sig);
        queue.push({
          x: nx,
          y: ny,
          charge: nCharge,
          pols: node.pols,
          relays: nRelays,
          path: nextPath,
        });
      }
    }

    // Flip magnet actions
    for (const m of level.magnets) {
      const nPols: Record<string, Polarity> = {
        ...node.pols,
        [m.id]: node.pols[m.id] === 1 ? -1 : 1,
      };
      const sig = keyOf(node.x, node.y, node.charge, nPols, node.relays);
      if (!visited.has(sig)) {
        visited.add(sig);
        queue.push({
          x: node.x,
          y: node.y,
          charge: node.charge,
          pols: nPols,
          relays: node.relays,
          path: [...node.path, m.id],
        });
      }
    }
  }

  return {
    solvable: false,
    actions: -1,
    path: [],
    visitedStates: visited.size,
    exhausted: visited.size >= maxStates,
  };
}
