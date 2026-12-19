import type {
  BlockerType,
  Coord,
  FieldCellSample,
  FieldResult,
  GameState,
  HistorySnapshot,
  LevelDef,
  MagnetContribution,
  Polarity,
  ShieldDef,
  SolutionStep,
  TrajectoryStep,
} from './types';

export const FORCE_EPSILON = 1e-6;

export function createInitialState(level: LevelDef): GameState {
  const magnetPolarities: Record<string, Polarity> = {};
  for (const magnet of level.magnets) {
    magnetPolarities[magnet.id] = magnet.initialPolarity;
  }

  return {
    levelId: level.id,
    keyPos: { x: level.key.x, y: level.key.y },
    keyCharge: level.key.charge,
    magnetPolarities,
    activatedRelays: [],
    trail: [{ x: level.key.x, y: level.key.y }],
    actions: 0,
    flips: 0,
    pulses: 0,
    blockedPulses: 0,
    status: 'playing',
    lastOutcome: 'ready',
    lastMessage: level.tutorialNote ?? 'Inversez un aimant ou envoyez une impulsion.',
    lastDelta: null,
    lastMagnitude: 0,
    history: [],
  };
}

function makeSnapshot(state: GameState): HistorySnapshot {
  return {
    keyPos: { x: state.keyPos.x, y: state.keyPos.y },
    keyCharge: state.keyCharge,
    magnetPolarities: { ...state.magnetPolarities },
    activatedRelays: [...state.activatedRelays],
    trail: state.trail.map((pt) => ({ x: pt.x, y: pt.y })),
    actions: state.actions,
    flips: state.flips,
    pulses: state.pulses,
    blockedPulses: state.blockedPulses,
    status: state.status,
    lastOutcome: state.lastOutcome,
    lastMessage: state.lastMessage,
    lastDelta: state.lastDelta ? { ...state.lastDelta } : null,
    lastMagnitude: state.lastMagnitude,
  };
}

export function isShieldActive(shield: ShieldDef, activatedRelays: string[]): boolean {
  if (!shield.relayId) {
    return true;
  }
  return !activatedRelays.includes(shield.relayId);
}

export function findBlockingShield(
  magnetPos: Coord,
  keyPos: Coord,
  shields: ShieldDef[],
  activatedRelays: string[] = []
): Coord | null {
  if (magnetPos.y === keyPos.y) {
    const minX = Math.min(magnetPos.x, keyPos.x);
    const maxX = Math.max(magnetPos.x, keyPos.x);
    for (const shield of shields) {
      if (!isShieldActive(shield, activatedRelays)) continue;
      if (shield.y === keyPos.y && shield.x > minX && shield.x < maxX) {
        return { x: shield.x, y: shield.y };
      }
    }
  } else if (magnetPos.x === keyPos.x) {
    const minY = Math.min(magnetPos.y, keyPos.y);
    const maxY = Math.max(magnetPos.y, keyPos.y);
    for (const shield of shields) {
      if (!isShieldActive(shield, activatedRelays)) continue;
      if (shield.x === keyPos.x && shield.y > minY && shield.y < maxY) {
        return { x: shield.x, y: shield.y };
      }
    }
  }
  return null;
}

export function getBlockerAt(
  pos: Coord,
  level: LevelDef,
  activatedRelays: string[]
): { blocker: BlockerType; doorSymbol?: string } {
  if (pos.x < 0 || pos.y < 0 || pos.x >= level.width || pos.y >= level.height) {
    return { blocker: 'bounds' };
  }
  if (level.walls.some((w) => w.x === pos.x && w.y === pos.y)) {
    return { blocker: 'wall' };
  }
  if (level.shields.some((s) => isShieldActive(s, activatedRelays) && s.x === pos.x && s.y === pos.y)) {
    return { blocker: 'shield' };
  }
  if (level.magnets.some((m) => m.x === pos.x && m.y === pos.y)) {
    return { blocker: 'magnet' };
  }
  const closedDoor = level.doors.find(
    (d) => d.x === pos.x && d.y === pos.y && !activatedRelays.includes(d.relayId)
  );
  if (closedDoor) {
    return { blocker: 'door', doorSymbol: closedDoor.symbol };
  }
  return { blocker: null };
}

export function calculateField(
  level: LevelDef,
  keyPos: Coord,
  magnetPolarities: Record<string, Polarity>,
  activatedRelays: string[],
  keyCharge: Polarity = level.key.charge
): FieldResult {
  let totalFx = 0;
  let totalFy = 0;
  const rawContributions: Omit<MagnetContribution, 'sharePercent'>[] = [];

  for (const magnet of level.magnets) {
    const polarity = magnetPolarities[magnet.id] ?? magnet.initialPolarity;
    const strength: 1 | 2 = magnet.strength === 2 ? 2 : 1;
    const dx = keyPos.x - magnet.x;
    const dy = keyPos.y - magnet.y;
    const r2 = dx * dx + dy * dy;
    const distance = Math.sqrt(r2);
    const polarityProduct = polarity * keyCharge;
    const relation: 'attract' | 'repel' = polarityProduct < 0 ? 'attract' : 'repel';
    const blockedByShield = findBlockingShield(magnet, keyPos, level.shields, activatedRelays);

    if (r2 === 0 || blockedByShield !== null) {
      rawContributions.push({
        magnetId: magnet.id,
        label: magnet.label,
        x: magnet.x,
        y: magnet.y,
        polarity,
        strength,
        fx: 0,
        fy: 0,
        magnitude: 0,
        blockedByShield,
        relation,
        distance,
      });
      continue;
    }

    const scale = (polarityProduct * strength) / (r2 * distance);
    const fx = dx * scale;
    const fy = dy * scale;
    const magnitude = Math.hypot(fx, fy);

    totalFx += fx;
    totalFy += fy;

    rawContributions.push({
      magnetId: magnet.id,
      label: magnet.label,
      x: magnet.x,
      y: magnet.y,
      polarity,
      strength,
      fx,
      fy,
      magnitude,
      blockedByShield: null,
      relation,
      distance,
    });
  }

  const totalSumMag = rawContributions.reduce((acc, c) => acc + c.magnitude, 0);
  const contributions: MagnetContribution[] = rawContributions.map((c) => ({
    ...c,
    sharePercent: totalSumMag > FORCE_EPSILON ? Math.round((c.magnitude / totalSumMag) * 100) : 0,
  }));

  const absX = Math.abs(totalFx);
  const absY = Math.abs(totalFy);
  const magnitude = Math.hypot(totalFx, totalFy);

  if (absX < FORCE_EPSILON && absY < FORCE_EPSILON) {
    return {
      fx: 0,
      fy: 0,
      magnitude: 0,
      isZero: true,
      direction: null,
      directionLabel: 'Nulle',
      tieBreak: false,
      targetCell: null,
      blocker: null,
      contributions,
    };
  }

  const isHorizontalTie = Math.abs(absX - absY) <= FORCE_EPSILON && absX >= FORCE_EPSILON;
  let direction: Coord;
  let directionLabel: FieldResult['directionLabel'];

  if (isHorizontalTie || absX > absY) {
    const sx = totalFx > 0 ? 1 : -1;
    direction = { x: sx, y: 0 };
    directionLabel = sx > 0 ? 'Droite' : 'Gauche';
  } else {
    const sy = totalFy > 0 ? 1 : -1;
    direction = { x: 0, y: sy };
    directionLabel = sy > 0 ? 'Bas' : 'Haut';
  }

  const targetCell = {
    x: keyPos.x + direction.x,
    y: keyPos.y + direction.y,
  };

  const { blocker, doorSymbol } = getBlockerAt(targetCell, level, activatedRelays);

  return {
    fx: totalFx,
    fy: totalFy,
    magnitude,
    isZero: false,
    direction,
    directionLabel,
    tieBreak: isHorizontalTie,
    targetCell,
    blocker,
    blockerDoorSymbol: doorSymbol,
    contributions,
  };
}

export function computeFieldMap(
  level: LevelDef,
  magnetPolarities: Record<string, Polarity>,
  activatedRelays: string[],
  keyCharge: Polarity
): FieldCellSample[] {
  const samples: FieldCellSample[] = [];
  for (let y = 0; y < level.height; y++) {
    for (let x = 0; x < level.width; x++) {
      const blocked =
        level.walls.some((w) => w.x === x && w.y === y) ||
        level.magnets.some((m) => m.x === x && m.y === y) ||
        level.shields.some((s) => isShieldActive(s, activatedRelays) && s.x === x && s.y === y);
      if (blocked) continue;
      const f = calculateField(level, { x, y }, magnetPolarities, activatedRelays, keyCharge);
      samples.push({
        x,
        y,
        fx: f.fx,
        fy: f.fy,
        magnitude: f.magnitude,
        isZero: f.isZero,
        direction: f.direction,
        tieBreak: f.tieBreak,
      });
    }
  }
  return samples;
}

export function predictTrajectory(
  level: LevelDef,
  state: GameState,
  maxSteps = 4
): TrajectoryStep[] {
  if (state.status === 'won') return [];
  const steps: TrajectoryStep[] = [];
  let pos: Coord = { x: state.keyPos.x, y: state.keyPos.y };
  let charge: Polarity = state.keyCharge;
  let relays = [...state.activatedRelays];
  const visited = new Set<string>([`${pos.x},${pos.y}|${charge}|${[...relays].sort().join(',')}`]);

  for (let i = 0; i < maxSteps; i++) {
    const f = calculateField(level, pos, state.magnetPolarities, relays, charge);
    if (f.isZero || !f.direction || !f.targetCell) {
      steps.push({
        from: pos,
        to: pos,
        blocked: false,
        isZero: true,
        wins: false,
        triggersRelay: false,
        triggersInverter: false,
        tieBreak: false,
        loopDetected: false,
      });
      break;
    }

    if (f.blocker !== null) {
      steps.push({
        from: pos,
        to: f.targetCell,
        blocked: true,
        isZero: false,
        wins: false,
        triggersRelay: false,
        triggersInverter: false,
        tieBreak: f.tieBreak,
        loopDetected: false,
      });
      break;
    }

    const nextPos = f.targetCell;
    const wins = nextPos.x === level.lock.x && nextPos.y === level.lock.y;
    let triggersRelay = false;
    const nextRelays = [...relays];
    for (const r of level.relays) {
      if (r.x === nextPos.x && r.y === nextPos.y && !nextRelays.includes(r.id)) {
        nextRelays.push(r.id);
        triggersRelay = true;
      }
    }

    const triggersInverter = Boolean(
      level.inverters?.some((inv) => inv.x === nextPos.x && inv.y === nextPos.y)
    );
    const nextCharge: Polarity = triggersInverter ? (charge === 1 ? -1 : 1) : charge;
    const sig = `${nextPos.x},${nextPos.y}|${nextCharge}|${[...nextRelays].sort().join(',')}`;
    const loopDetected = visited.has(sig);

    steps.push({
      from: pos,
      to: nextPos,
      blocked: false,
      isZero: false,
      wins,
      triggersRelay,
      triggersInverter,
      tieBreak: f.tieBreak,
      loopDetected,
    });

    if (wins || loopDetected) break;
    visited.add(sig);
    pos = nextPos;
    charge = nextCharge;
    relays = nextRelays;
  }

  return steps;
}

export function flipMagnet(level: LevelDef, state: GameState, magnetId: string): GameState {
  if (state.status === 'won') {
    return state;
  }
  const magnet = level.magnets.find((m) => m.id === magnetId);
  if (!magnet) {
    return state;
  }

  const currentPolarity = state.magnetPolarities[magnetId] ?? magnet.initialPolarity;
  const nextPolarity: Polarity = currentPolarity === 1 ? -1 : 1;
  const symbol = nextPolarity === 1 ? '+' : '−';

  return {
    ...state,
    magnetPolarities: {
      ...state.magnetPolarities,
      [magnetId]: nextPolarity,
    },
    actions: state.actions + 1,
    flips: state.flips + 1,
    lastOutcome: 'flipped',
    lastMessage: `Aimant ${magnet.label} basculé sur ${symbol}.`,
    lastDelta: null,
    history: [...state.history, makeSnapshot(state)],
  };
}

export function applyPulse(level: LevelDef, state: GameState): GameState {
  if (state.status === 'won') {
    return state;
  }

  const field = calculateField(
    level,
    state.keyPos,
    state.magnetPolarities,
    state.activatedRelays,
    state.keyCharge
  );
  const history = [...state.history, makeSnapshot(state)];
  const nextActions = state.actions + 1;
  const nextPulses = state.pulses + 1;

  if (field.isZero || !field.direction || !field.targetCell) {
    return {
      ...state,
      actions: nextActions,
      pulses: nextPulses,
      blockedPulses: state.blockedPulses + 1,
      lastOutcome: 'zero',
      lastMessage: 'Champ annulé. La clé reste immobile.',
      lastDelta: { x: 0, y: 0 },
      lastMagnitude: 0,
      history,
    };
  }

  if (field.blocker !== null) {
    const blockedMessage: Record<Exclude<BlockerType, null>, string> = {
      bounds: 'Impulsion bloquée par le cadre du coffret.',
      wall: 'Impulsion bloquée par une cloison.',
      shield: 'Impulsion bloquée par une plaque écran.',
      magnet: 'Impulsion bloquée par le corps d’un aimant.',
      door: field.blockerDoorSymbol
        ? `Porte ${field.blockerDoorSymbol} fermée. Activez le relais correspondant.`
        : 'Porte fermée. Activez son relais.',
    };

    const outcomeMap: Record<Exclude<BlockerType, null>, GameState['lastOutcome']> = {
      bounds: 'blocked-bounds',
      wall: 'blocked-wall',
      shield: 'blocked-shield',
      magnet: 'blocked-magnet',
      door: 'blocked-door',
    };

    return {
      ...state,
      actions: nextActions,
      pulses: nextPulses,
      blockedPulses: state.blockedPulses + 1,
      lastOutcome: outcomeMap[field.blocker],
      lastMessage: blockedMessage[field.blocker],
      lastDelta: field.direction,
      lastMagnitude: field.magnitude,
      history,
    };
  }

  const nextPos = field.targetCell;
  const nextTrail = [...state.trail, nextPos];
  const activatedRelays = [...state.activatedRelays];
  let triggeredRelaySymbol: string | null = null;
  let retractedShieldCount = 0;
  let openedDoorCount = 0;

  for (const relay of level.relays) {
    if (relay.x === nextPos.x && relay.y === nextPos.y && !activatedRelays.includes(relay.id)) {
      activatedRelays.push(relay.id);
      triggeredRelaySymbol = relay.symbol;
      openedDoorCount += level.doors.filter((d) => d.relayId === relay.id).length;
      retractedShieldCount += level.shields.filter((s) => s.relayId === relay.id).length;
    }
  }

  const hitInverter = Boolean(
    level.inverters?.some((inv) => inv.x === nextPos.x && inv.y === nextPos.y)
  );
  const nextCharge: Polarity = hitInverter ? (state.keyCharge === 1 ? -1 : 1) : state.keyCharge;

  if (nextPos.x === level.lock.x && nextPos.y === level.lock.y) {
    return {
      ...state,
      keyPos: nextPos,
      keyCharge: nextCharge,
      activatedRelays,
      trail: nextTrail,
      actions: nextActions,
      pulses: nextPulses,
      status: 'won',
      lastOutcome: 'won',
      lastMessage: 'Pêne engagé. Serrure déverrouillée.',
      lastDelta: field.direction,
      lastMagnitude: field.magnitude,
      history,
    };
  }

  if (hitInverter) {
    return {
      ...state,
      keyPos: nextPos,
      keyCharge: nextCharge,
      activatedRelays,
      trail: nextTrail,
      actions: nextActions,
      pulses: nextPulses,
      lastOutcome: 'inverter',
      lastMessage: `Charge de la clé inversée en ${formatPolarity(nextCharge)}. Tout le champ s’inverse.`,
      lastDelta: field.direction,
      lastMagnitude: field.magnitude,
      history,
    };
  }

  if (triggeredRelaySymbol) {
    const relayEffects: string[] = [];
    if (openedDoorCount > 0) relayEffects.push('porte ouverte');
    if (retractedShieldCount > 0) relayEffects.push('écran rétracté');
    const detail = relayEffects.length > 0 ? relayEffects.join(' et ') : 'mécanisme activé';
    return {
      ...state,
      keyPos: nextPos,
      keyCharge: nextCharge,
      activatedRelays,
      trail: nextTrail,
      actions: nextActions,
      pulses: nextPulses,
      lastOutcome: 'relay',
      lastMessage: `Relais ${triggeredRelaySymbol} déclenché : ${detail}.`,
      lastDelta: field.direction,
      lastMagnitude: field.magnitude,
      history,
    };
  }

  return {
    ...state,
    keyPos: nextPos,
    keyCharge: nextCharge,
    activatedRelays,
    trail: nextTrail,
    actions: nextActions,
    pulses: nextPulses,
    lastOutcome: 'moved',
    lastMessage: field.tieBreak
      ? `Égalité d’axes : glissement horizontal (${field.directionLabel.toLowerCase()}).`
      : `Impulsion : ${field.directionLabel.toLowerCase()}.`,
    lastDelta: field.direction,
    lastMagnitude: field.magnitude,
    history,
  };
}

export function undoMove(state: GameState): GameState {
  if (state.history.length === 0) {
    return state;
  }
  const previous = state.history[state.history.length - 1];
  return {
    ...state,
    keyPos: { x: previous.keyPos.x, y: previous.keyPos.y },
    keyCharge: previous.keyCharge,
    magnetPolarities: { ...previous.magnetPolarities },
    activatedRelays: [...previous.activatedRelays],
    trail: previous.trail.map((pt) => ({ x: pt.x, y: pt.y })),
    actions: previous.actions,
    flips: previous.flips,
    pulses: previous.pulses,
    blockedPulses: previous.blockedPulses,
    status: previous.status,
    lastOutcome: previous.lastOutcome,
    lastMessage: 'Action annulée.',
    lastDelta: null,
    lastMagnitude: previous.lastMagnitude,
    history: state.history.slice(0, -1),
  };
}

export function runSolution(level: LevelDef, steps: SolutionStep[]): GameState {
  let state = createInitialState(level);
  for (const step of steps) {
    if (step === 'P') {
      state = applyPulse(level, state);
    } else {
      state = flipMagnet(level, state, step);
    }
  }
  return state;
}

export function computeStars(actions: number, par: number): 1 | 2 | 3 {
  if (actions <= par) {
    return 3;
  }
  if (actions <= par + Math.max(2, Math.ceil(par * 0.35))) {
    return 2;
  }
  return 1;
}

export function formatPolarity(polarity: Polarity): '+' | '−' {
  return polarity === 1 ? '+' : '−';
}

export function formatForceComponent(value: number): string {
  const rounded = Math.abs(value) < 0.005 ? 0 : value;
  const sign = rounded > 0 ? '+' : '';
  return `${sign}${rounded.toFixed(2).replace('.', ',')}`;
}
