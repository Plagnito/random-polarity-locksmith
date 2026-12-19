import { describe, expect, it } from 'vitest';
import { decodeLevelFromHash, encodeLevelToHash } from './levelCodec';
import { LEVELS } from './levels';
import {
  applyPulse,
  calculateField,
  computeFieldMap,
  computeStars,
  createInitialState,
  findBlockingShield,
  flipMagnet,
  predictTrajectory,
  runSolution,
  undoMove,
} from './physics';
import { solveLevelBFS } from './solver';
import type { LevelDef } from './types';

function makeTestLevel(overrides: Partial<LevelDef> = {}): LevelDef {
  return {
    id: 'test',
    code: 'T-01',
    chapter: 1,
    chapterTitle: 'Test',
    title: 'Test',
    note: '',
    width: 7,
    height: 7,
    key: { x: 3, y: 3, charge: 1 },
    lock: { x: 6, y: 3 },
    magnets: [],
    walls: [],
    shields: [],
    relays: [],
    doors: [],
    inverters: [],
    par: 5,
    hints: ['', '', ''],
    solution: [],
    ...overrides,
  };
}

describe('Magnetic physics rules', () => {
  it('attracts opposite charges and repels matching charges', () => {
    const level = makeTestLevel({
      key: { x: 2, y: 3, charge: 1 },
      magnets: [{ id: 'A', label: 'A', x: 5, y: 3, initialPolarity: -1 }],
    });
    const attract = calculateField(level, level.key, { A: -1 }, []);
    expect(attract.direction).toEqual({ x: 1, y: 0 });
    expect(attract.contributions[0].relation).toBe('attract');

    const repel = calculateField(level, level.key, { A: 1 }, []);
    expect(repel.direction).toEqual({ x: -1, y: 0 });
    expect(repel.contributions[0].relation).toBe('repel');
  });

  it('uses inverse-square distance falloff (1/r^2) and double-strength coils (x2)', () => {
    const level = makeTestLevel({
      key: { x: 3, y: 3, charge: 1 },
      magnets: [
        { id: 'A', label: 'A', x: 1, y: 3, initialPolarity: 1 }, // dist 2, +0.25
        { id: 'B', label: 'B', x: 4, y: 3, initialPolarity: 1 }, // dist 1, -1.00
      ],
    });
    const field = calculateField(level, level.key, { A: 1, B: 1 }, []);
    expect(field.fx).toBeCloseTo(-0.75, 5);
    expect(field.direction).toEqual({ x: -1, y: 0 });

    const boosted = makeTestLevel({
      key: { x: 3, y: 3, charge: 1 },
      magnets: [
        { id: 'A', label: 'A', x: 1, y: 3, initialPolarity: 1, strength: 2 }, // dist 2, +0.50
        { id: 'B', label: 'B', x: 5, y: 3, initialPolarity: 1, strength: 1 }, // dist 2, -0.25
      ],
    });
    const boostedField = calculateField(boosted, boosted.key, { A: 1, B: 1 }, []);
    expect(boostedField.fx).toBeCloseTo(0.25, 5);
    expect(boostedField.direction).toEqual({ x: 1, y: 0 });
    expect(boostedField.contributions[0].sharePercent).toBeGreaterThan(
      boostedField.contributions[1].sharePercent
    );
  });

  it('applies horizontal-first tie-breaking when |fx| equals |fy|', () => {
    const level = makeTestLevel({
      key: { x: 3, y: 3, charge: 1 },
      magnets: [
        { id: 'A', label: 'A', x: 5, y: 3, initialPolarity: -1 },
        { id: 'B', label: 'B', x: 3, y: 5, initialPolarity: -1 },
      ],
    });
    const field = calculateField(level, level.key, { A: -1, B: -1 }, []);
    expect(field.tieBreak).toBe(true);
    expect(field.direction).toEqual({ x: 1, y: 0 });
    expect(field.directionLabel).toBe('Droite');
  });

  it('detects zero total force and consumes the pulse without moving', () => {
    const level = makeTestLevel({
      key: { x: 3, y: 3, charge: 1 },
      magnets: [
        { id: 'A', label: 'A', x: 1, y: 3, initialPolarity: 1 },
        { id: 'B', label: 'B', x: 5, y: 3, initialPolarity: 1 },
      ],
    });
    const initial = createInitialState(level);
    const next = applyPulse(level, initial);
    expect(next.keyPos).toEqual({ x: 3, y: 3 });
    expect(next.actions).toBe(1);
    expect(next.pulses).toBe(1);
    expect(next.blockedPulses).toBe(1);
    expect(next.lastOutcome).toBe('zero');
  });

  it('blocks magnetic contribution only when active shield lies strictly between magnet and key', () => {
    expect(findBlockingShield({ x: 1, y: 3 }, { x: 5, y: 3 }, [{ x: 3, y: 3 }])).toEqual({ x: 3, y: 3 });
    expect(findBlockingShield({ x: 3, y: 1 }, { x: 3, y: 5 }, [{ x: 3, y: 3 }])).toEqual({ x: 3, y: 3 });
    expect(findBlockingShield({ x: 1, y: 3 }, { x: 3, y: 3 }, [{ x: 5, y: 3 }])).toBeNull();
    expect(findBlockingShield({ x: 1, y: 3 }, { x: 5, y: 3 }, [{ x: 3, y: 2 }])).toBeNull();
    // Retractable shield stops blocking when its relay is active
    expect(
      findBlockingShield({ x: 1, y: 3 }, { x: 5, y: 3 }, [{ x: 3, y: 3, relayId: 'alpha' }], ['alpha'])
    ).toBeNull();
  });

  it('blocks key movement on walls, shields, magnets, closed doors, and bounds while consuming pulse', () => {
    const level = makeTestLevel({
      key: { x: 1, y: 1, charge: 1 },
      magnets: [{ id: 'A', label: 'A', x: 3, y: 1, initialPolarity: -1 }],
      walls: [{ x: 2, y: 1 }],
    });
    const afterWall = applyPulse(level, createInitialState(level));
    expect(afterWall.keyPos).toEqual({ x: 1, y: 1 });
    expect(afterWall.lastOutcome).toBe('blocked-wall');
    expect(afterWall.actions).toBe(1);
    expect(afterWall.blockedPulses).toBe(1);

    const doorLevel = makeTestLevel({
      key: { x: 1, y: 1, charge: 1 },
      magnets: [{ id: 'A', label: 'A', x: 4, y: 1, initialPolarity: -1 }],
      doors: [{ id: 'd1', relayId: 'alpha', symbol: 'α', x: 2, y: 1 }],
      relays: [{ id: 'alpha', symbol: 'α', x: 1, y: 2 }],
    });
    const afterDoor = applyPulse(doorLevel, createInitialState(doorLevel));
    expect(afterDoor.lastOutcome).toBe('blocked-door');
    expect(afterDoor.keyPos).toEqual({ x: 1, y: 1 });
  });

  it('flips key charge on ± inverter pad and undo restores exact prior charge & trail', () => {
    const level = makeTestLevel({
      key: { x: 1, y: 2, charge: 1 },
      lock: { x: 5, y: 2 },
      magnets: [{ id: 'A', label: 'A', x: 6, y: 2, initialPolarity: -1 }],
      inverters: [{ x: 2, y: 2 }],
    });
    let state = createInitialState(level);
    expect(state.keyCharge).toBe(1);
    state = applyPulse(level, state); // moves to (2,2), hits inverter
    expect(state.keyPos).toEqual({ x: 2, y: 2 });
    expect(state.keyCharge).toBe(-1);
    expect(state.lastOutcome).toBe('inverter');
    expect(state.trail).toHaveLength(2);

    state = undoMove(state);
    expect(state.keyPos).toEqual({ x: 1, y: 2 });
    expect(state.keyCharge).toBe(1);
    expect(state.trail).toHaveLength(1);
    expect(state.actions).toBe(0);
  });

  it('permanently opens matching door upon relay activation and undo restores exact prior state', () => {
    const level = makeTestLevel({
      key: { x: 1, y: 1, charge: 1 },
      lock: { x: 4, y: 1 },
      magnets: [
        { id: 'A', label: 'A', x: 1, y: 3, initialPolarity: -1 },
        { id: 'B', label: 'B', x: 5, y: 1, initialPolarity: 1 },
      ],
      relays: [{ id: 'alpha', symbol: 'α', x: 1, y: 2 }],
      doors: [{ id: 'd1', relayId: 'alpha', symbol: 'α', x: 3, y: 1 }],
    });

    let state = createInitialState(level);
    state = applyPulse(level, state);
    expect(state.keyPos).toEqual({ x: 1, y: 2 });
    expect(state.activatedRelays).toEqual(['alpha']);
    expect(state.lastOutcome).toBe('relay');

    state = flipMagnet(level, state, 'A');
    expect(state.actions).toBe(2);

    state = undoMove(state);
    expect(state.activatedRelays).toEqual(['alpha']);
    expect(state.actions).toBe(1);

    state = undoMove(state);
    expect(state.keyPos).toEqual({ x: 1, y: 1 });
    expect(state.activatedRelays).toEqual([]);
    expect(state.actions).toBe(0);
  });

  it('predicts multi-step ghost trajectory and computes field compass samples', () => {
    const level = makeTestLevel({
      key: { x: 1, y: 2, charge: 1 },
      lock: { x: 4, y: 2 },
      magnets: [{ id: 'A', label: 'A', x: 5, y: 2, initialPolarity: -1 }],
    });
    const state = createInitialState(level);
    const traj = predictTrajectory(level, state, 4);
    expect(traj.length).toBe(3);
    expect(traj[2].wins).toBe(true);
    expect(traj[2].to).toEqual({ x: 4, y: 2 });

    const map = computeFieldMap(level, state.magnetPolarities, [], 1);
    expect(map.length).toBe(level.width * level.height - 1);
  });

  it('round-trips custom levels through URL hash codec and rejects malformed hashes', () => {
    const source = LEVELS[LEVELS.length - 1];
    const hash = encodeLevelToHash(source);
    expect(hash.startsWith('#atelier=')).toBe(true);
    const decoded = decodeLevelFromHash(hash);
    expect(decoded).not.toBeNull();
    expect(decoded!.width).toBe(source.width);
    expect(decoded!.height).toBe(source.height);
    expect(decoded!.key).toEqual(source.key);
    expect(decoded!.lock).toEqual(source.lock);
    expect(decoded!.magnets.length).toBe(source.magnets.length);
    expect(decoded!.shields.length).toBe(source.shields.length);
    expect(decoded!.inverters?.length).toBe(source.inverters?.length ?? 0);

    expect(decodeLevelFromHash('#atelier=not-valid-base64!!!')).toBeNull();
    expect(decodeLevelFromHash('#other=abc')).toBeNull();
  });

  it('computes brass star thresholds accurately', () => {
    expect(computeStars(4, 4)).toBe(3);
    expect(computeStars(3, 4)).toBe(3);
    expect(computeStars(6, 4)).toBe(2);
    expect(computeStars(12, 4)).toBe(1);
  });
});

describe('Authored levels validation (20 levels across 4 chapters)', () => {
  it('contains 20 hand-authored levels across 4 chapters', () => {
    expect(LEVELS.length).toBe(20);
    const chapters = new Set(LEVELS.map((l) => l.chapter));
    expect(chapters).toEqual(new Set([1, 2, 3, 4]));
  });

  it('has unique IDs, valid coordinates, and no overlapping static entities', () => {
    const ids = new Set<string>();
    for (const level of LEVELS) {
      expect(ids.has(level.id), `duplicate level id ${level.id}`).toBe(false);
      ids.add(level.id);

      const solidCells = new Set<string>();
      const claim = (x: number, y: number, label: string) => {
        expect(x >= 0 && x < level.width, `${level.code} ${label} x out of bounds`).toBe(true);
        expect(y >= 0 && y < level.height, `${level.code} ${label} y out of bounds`).toBe(true);
        const key = `${x},${y}`;
        expect(solidCells.has(key), `${level.code} overlap at ${key} (${label})`).toBe(false);
        solidCells.add(key);
      };

      claim(level.key.x, level.key.y, 'key');
      claim(level.lock.x, level.lock.y, 'lock');
      level.magnets.forEach((m) => claim(m.x, m.y, `magnet:${m.id}`));
      level.walls.forEach((w, i) => claim(w.x, w.y, `wall:${i}`));
      level.shields.forEach((s, i) => claim(s.x, s.y, `shield:${i}`));
      level.relays.forEach((r) => claim(r.x, r.y, `relay:${r.id}`));
      level.doors.forEach((d) => claim(d.x, d.y, `door:${d.id}`));
      (level.inverters ?? []).forEach((inv, i) => claim(inv.x, inv.y, `inverter:${i}`));
    }
  });

  it('reports BFS optimal solution for every level and verifies authored solutions', () => {
    const failures: string[] = [];
    for (const level of LEVELS) {
      const bfs = solveLevelBFS(level);
      const finalState = runSolution(level, level.solution);
      if (finalState.status !== 'won' || !bfs.solvable || bfs.actions !== level.par) {
        console.log(
          `${finalState.status === 'won' ? 'PAR' : 'FAIL'} ${level.code} (${level.title}) | authored=${
            level.solution.length
          } end=(${finalState.keyPos.x},${finalState.keyPos.y}) par=${level.par} | bfs=${
            bfs.solvable ? `${bfs.actions} [${bfs.path.join(',')}]` : 'UNSOLVABLE'
          }`
        );
        failures.push(level.code);
      }
    }
    expect(failures, failures.join(', ')).toEqual([]);
  });

  it('ensures showcase levels actually trigger their advertised mechanics', () => {
    const i04 = LEVELS.find((l) => l.id === 'i-04')!;
    const s04 = flipMagnet(i04, createInitialState(i04), 'A');
    const f04 = calculateField(i04, s04.keyPos, s04.magnetPolarities, s04.activatedRelays, s04.keyCharge);
    expect(f04.tieBreak).toBe(true);

    const iv01 = LEVELS.find((l) => l.id === 'iv-01')!;
    const r01 = runSolution(iv01, iv01.solution);
    expect(r01.keyCharge).toBe(-iv01.key.charge);

    const iv03 = LEVELS.find((l) => l.id === 'iv-03')!;
    const r03 = runSolution(iv03, iv03.solution);
    expect(r03.activatedRelays).toContain('alpha');

    const iv05 = LEVELS.find((l) => l.id === 'iv-05')!;
    const r05 = runSolution(iv05, iv05.solution);
    expect(r05.activatedRelays).toEqual(expect.arrayContaining(['alpha', 'beta']));
    expect(r05.keyCharge).toBe(-iv05.key.charge);
  });
});
