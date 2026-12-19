export type Polarity = 1 | -1;

export interface Coord {
  x: number;
  y: number;
}

export interface MagnetDef {
  id: string;
  label: string;
  x: number;
  y: number;
  initialPolarity: Polarity;
  strength?: 1 | 2;
}

export interface ShieldDef {
  x: number;
  y: number;
  /** Optional relayId that retracts this shield permanently when activated. */
  relayId?: string;
  symbol?: string;
}

export interface RelayDef {
  id: string;
  symbol: string;
  x: number;
  y: number;
}

export interface DoorDef {
  id: string;
  relayId: string;
  symbol: string;
  x: number;
  y: number;
}

export type SolutionStep = 'P' | string;

export interface BoardAnnotation {
  x: number;
  y: number;
  text: string;
  anchor?: 'top' | 'bottom' | 'left' | 'right';
}

export interface LevelDef {
  id: string;
  code: string;
  chapter: 1 | 2 | 3 | 4;
  chapterTitle: string;
  title: string;
  note: string;
  tutorialNote?: string;
  annotations?: BoardAnnotation[];
  width: number;
  height: number;
  key: Coord & { charge: Polarity };
  lock: Coord;
  magnets: MagnetDef[];
  walls: Coord[];
  shields: ShieldDef[];
  relays: RelayDef[];
  doors: DoorDef[];
  inverters?: Coord[];
  par: number;
  hints: [string, string, string];
  solution: SolutionStep[];
}

export interface MagnetContribution {
  magnetId: string;
  label: string;
  x: number;
  y: number;
  polarity: Polarity;
  strength: 1 | 2;
  fx: number;
  fy: number;
  magnitude: number;
  sharePercent: number;
  blockedByShield: Coord | null;
  relation: 'attract' | 'repel';
  distance: number;
}

export type BlockerType = 'bounds' | 'wall' | 'shield' | 'magnet' | 'door' | null;

export interface FieldResult {
  fx: number;
  fy: number;
  magnitude: number;
  isZero: boolean;
  direction: Coord | null;
  directionLabel: 'Droite' | 'Gauche' | 'Bas' | 'Haut' | 'Nulle';
  tieBreak: boolean;
  targetCell: Coord | null;
  blocker: BlockerType;
  blockerDoorSymbol?: string;
  contributions: MagnetContribution[];
}

export interface TrajectoryStep {
  from: Coord;
  to: Coord;
  blocked: boolean;
  isZero: boolean;
  wins: boolean;
  triggersRelay: boolean;
  triggersInverter: boolean;
  tieBreak: boolean;
  loopDetected: boolean;
}

export interface FieldCellSample {
  x: number;
  y: number;
  fx: number;
  fy: number;
  magnitude: number;
  isZero: boolean;
  direction: Coord | null;
  tieBreak: boolean;
}

export type StepOutcome =
  | 'ready'
  | 'flipped'
  | 'moved'
  | 'relay'
  | 'inverter'
  | 'zero'
  | 'blocked-bounds'
  | 'blocked-wall'
  | 'blocked-shield'
  | 'blocked-magnet'
  | 'blocked-door'
  | 'won';

export interface HistorySnapshot {
  keyPos: Coord;
  keyCharge: Polarity;
  magnetPolarities: Record<string, Polarity>;
  activatedRelays: string[];
  trail: Coord[];
  actions: number;
  flips: number;
  pulses: number;
  blockedPulses: number;
  status: 'playing' | 'won';
  lastOutcome: StepOutcome;
  lastMessage: string;
  lastDelta: Coord | null;
  lastMagnitude: number;
}

export interface GameState {
  levelId: string;
  keyPos: Coord;
  keyCharge: Polarity;
  magnetPolarities: Record<string, Polarity>;
  activatedRelays: string[];
  trail: Coord[];
  actions: number;
  flips: number;
  pulses: number;
  blockedPulses: number;
  status: 'playing' | 'won';
  lastOutcome: StepOutcome;
  lastMessage: string;
  lastDelta: Coord | null;
  lastMagnitude: number;
  history: HistorySnapshot[];
}

export interface LevelProgress {
  completed: boolean;
  bestActions: number;
  stars: 0 | 1 | 2 | 3;
  noBlocked: boolean;
  noHints: boolean;
}
