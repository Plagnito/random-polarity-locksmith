import React from 'react';
import { formatPolarity, isShieldActive } from '../game/physics';
import type {
  FieldCellSample,
  FieldResult,
  GameState,
  LevelDef,
  Polarity,
  TrajectoryStep,
} from '../game/types';

interface BoardViewProps {
  level: LevelDef;
  state: GameState;
  field: FieldResult;
  fieldMap: FieldCellSample[];
  trajectory: TrajectoryStep[];
  showCompass: boolean;
  showTrajectory: boolean;
  showTrail: boolean;
  touchInspectMode: boolean;
  inspectedMagnetId: string | null;
  pulseTick: number;
  onFlipMagnet: (magnetId: string) => void;
  onInspectMagnet: (magnetId: string | null) => void;
  onToggleCompass: () => void;
  onToggleTrajectory: () => void;
  onToggleTrail: () => void;
  onToggleTouchMode: () => void;
}

const CELL = 64;
const PAD = 32;

function octagonPoints(cx: number, cy: number, r: number): string {
  const c = r * 0.42;
  return [
    `${cx - c},${cy - r}`,
    `${cx + c},${cy - r}`,
    `${cx + r},${cy - c}`,
    `${cx + r},${cy + c}`,
    `${cx + c},${cy + r}`,
    `${cx - c},${cy + r}`,
    `${cx - r},${cy + c}`,
    `${cx - r},${cy - c}`,
  ].join(' ');
}

function polarityStyle(polarity: Polarity) {
  return polarity === 1
    ? {
        fill: '#a8442a',
        soft: '#f5e2dc',
        stroke: '#772c18',
      }
    : {
        fill: '#1d5a6f',
        soft: '#dcebf0',
        stroke: '#113c4b',
      };
}

export const BoardView: React.FC<BoardViewProps> = ({
  level,
  state,
  field,
  fieldMap,
  trajectory,
  showCompass,
  showTrajectory,
  showTrail,
  touchInspectMode,
  inspectedMagnetId,
  pulseTick,
  onFlipMagnet,
  onInspectMagnet,
  onToggleCompass,
  onToggleTrajectory,
  onToggleTrail,
  onToggleTouchMode,
}) => {
  const viewWidth = level.width * CELL + PAD * 2;
  const viewHeight = level.height * CELL + PAD * 2;
  const keyCx = PAD + (state.keyPos.x + 0.5) * CELL;
  const keyCy = PAD + (state.keyPos.y + 0.5) * CELL;
  const keyTheme = polarityStyle(state.keyCharge);
  const isBlockedOutcome = state.lastOutcome.startsWith('blocked-');

  const isWall = (x: number, y: number) => level.walls.some((w) => w.x === x && w.y === y);
  const isActiveShield = (x: number, y: number) =>
    level.shields.some((s) => isShieldActive(s, state.activatedRelays) && s.x === x && s.y === y);

  // Pencil attempt trail SVG polyline points
  const trailPoints =
    showTrail && state.trail.length > 1
      ? state.trail
          .map((pt) => `${PAD + (pt.x + 0.5) * CELL},${PAD + (pt.y + 0.5) * CELL}`)
          .join(' ')
      : '';

  const inspectedContrib = inspectedMagnetId
    ? field.contributions.find((c) => c.magnetId === inspectedMagnetId) ?? null
    : null;

  const handleMagnetTap = (magnetId: string) => {
    if (touchInspectMode) {
      onInspectMagnet(inspectedMagnetId === magnetId ? null : magnetId);
      return;
    }
    onFlipMagnet(magnetId);
  };

  return (
    <div className="specimen-frame relative w-full rounded-sm p-2.5 sm:p-4">
      {/* Corner brass rivets */}
      <span className="brass-rivet absolute top-2 left-2" aria-hidden="true" />
      <span className="brass-rivet absolute top-2 right-2" aria-hidden="true" />
      <span className="brass-rivet absolute bottom-2 left-2" aria-hidden="true" />
      <span className="brass-rivet absolute bottom-2 right-2" aria-hidden="true" />

      <svg
        viewBox={`0 0 ${viewWidth} ${viewHeight}`}
        className="mx-auto block h-auto w-full max-w-[560px] select-none"
        role="group"
        aria-label={`Plateau magnétique ${level.code} — ${level.title}`}
      >
        <defs>
          <pattern
            id="wall-hatch"
            width="8"
            height="8"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="8" height="8" fill="#3a332b" />
            <line x1="0" y1="0" x2="0" y2="8" stroke="#4d443a" strokeWidth="2.5" />
          </pattern>

          <pattern
            id="shield-sheen"
            width="7"
            height="7"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-45)"
          >
            <rect width="7" height="7" fill="#545b61" />
            <line x1="0" y1="0" x2="0" y2="7" stroke="#6f7880" strokeWidth="2" />
          </pattern>

          <marker
            id="arrow-clear"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#221f1c" />
          </marker>

          <marker
            id="arrow-blocked"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#a8442a" />
          </marker>

          <marker
            id="arrow-comp"
            viewBox="0 0 8 8"
            refX="6"
            refY="4"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 8 4 L 0 7 z" fill="#9b7341" />
          </marker>
        </defs>

        {/* Outer board tray */}
        <rect
          x={PAD - 6}
          y={PAD - 6}
          width={level.width * CELL + 12}
          height={level.height * CELL + 12}
          rx={4}
          fill="#e7dfd0"
          stroke="#9b7341"
          strokeWidth="1.5"
        />

        {/* Axis coordinates */}
        {Array.from({ length: level.width }, (_, x) => (
          <text
            key={`cx-${x}`}
            x={PAD + (x + 0.5) * CELL}
            y={PAD - 13}
            textAnchor="middle"
            fontSize="11"
            fill="#6f6659"
            className="font-measure"
          >
            {x}
          </text>
        ))}
        {Array.from({ length: level.height }, (_, y) => (
          <text
            key={`cy-${y}`}
            x={PAD - 16}
            y={PAD + (y + 0.5) * CELL + 4}
            textAnchor="middle"
            fontSize="11"
            fill="#6f6659"
            className="font-measure"
          >
            {y}
          </text>
        ))}

        {/* Grid cells */}
        {Array.from({ length: level.height }, (_, y) =>
          Array.from({ length: level.width }, (_, x) => {
            const px = PAD + x * CELL;
            const py = PAD + y * CELL;
            const isAlt = (x + y) % 2 === 1;
            const solidWall = isWall(x, y);
            const shieldCell = isActiveShield(x, y);

            return (
              <g key={`cell-${x}-${y}`}>
                <rect
                  x={px}
                  y={py}
                  width={CELL}
                  height={CELL}
                  fill={isAlt ? '#f2ece0' : '#f8f4ec'}
                  stroke="#d5cab6"
                  strokeWidth="1"
                />
                {!solidWall && !shieldCell && !showCompass && (
                  <g opacity="0.35">
                    <line
                      x1={px + CELL / 2 - 3}
                      y1={py + CELL / 2}
                      x2={px + CELL / 2 + 3}
                      y2={py + CELL / 2}
                      stroke="#9b8d79"
                      strokeWidth="1"
                    />
                    <line
                      x1={px + CELL / 2}
                      y1={py + CELL / 2 - 3}
                      x2={px + CELL / 2}
                      y2={py + CELL / 2 + 3}
                      stroke="#9b8d79"
                      strokeWidth="1"
                    />
                  </g>
                )}
              </g>
            );
          })
        )}

        {/* Brass compass field overlay */}
        {showCompass &&
          fieldMap.map((sample) => {
            if (sample.x === state.keyPos.x && sample.y === state.keyPos.y) return null;
            if (sample.x === level.lock.x && sample.y === level.lock.y) return null;
            const cx = PAD + (sample.x + 0.5) * CELL;
            const cy = PAD + (sample.y + 0.5) * CELL;
            const strengthOpacity = Math.max(0.28, Math.min(0.82, sample.magnitude * 2.2 + 0.2));

            if (sample.isZero || !sample.direction) {
              return (
                <circle
                  key={`cmp-${sample.x}-${sample.y}`}
                  cx={cx}
                  cy={cy}
                  r={4.5}
                  fill="none"
                  stroke="#847a6c"
                  strokeWidth="1.2"
                  opacity="0.55"
                  pointerEvents="none"
                />
              );
            }

            const angleDeg =
              sample.direction.x === 1
                ? 0
                : sample.direction.x === -1
                  ? 180
                  : sample.direction.y === 1
                    ? 90
                    : -90;

            return (
              <g
                key={`cmp-${sample.x}-${sample.y}`}
                transform={`translate(${cx}, ${cy}) rotate(${angleDeg})`}
                opacity={strengthOpacity}
                pointerEvents="none"
              >
                <line
                  x1={-11}
                  y1={0}
                  x2={10}
                  y2={0}
                  stroke={sample.tieBreak ? '#6f5029' : '#7b7162'}
                  strokeWidth={sample.tieBreak ? '1.8' : '1.4'}
                />
                <polygon
                  points="13,0 6,-4 6,4"
                  fill={sample.tieBreak ? '#9b7341' : '#5c5347'}
                />
              </g>
            );
          })}

        {/* Pencil trail of current attempt */}
        {trailPoints && (
          <polyline
            points={trailPoints}
            fill="none"
            stroke="#8f6f47"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="3 5"
            opacity="0.58"
            pointerEvents="none"
          />
        )}

        {/* Walls */}
        {level.walls.map((w, idx) => {
          const px = PAD + w.x * CELL + 2;
          const py = PAD + w.y * CELL + 2;
          return (
            <g key={`wall-${idx}`} aria-label={`Cloison en ${w.x},${w.y}`}>
              <rect
                x={px}
                y={py}
                width={CELL - 4}
                height={CELL - 4}
                rx={3}
                fill="url(#wall-hatch)"
                stroke="#221f1c"
                strokeWidth="1.5"
              />
              <rect
                x={px + 5}
                y={py + 5}
                width={CELL - 14}
                height={CELL - 14}
                rx={1.5}
                fill="none"
                stroke="#6b6052"
                strokeWidth="1"
              />
            </g>
          );
        })}

        {/* Charge inverter pads (±) */}
        {(level.inverters ?? []).map((inv, idx) => {
          const cx = PAD + (inv.x + 0.5) * CELL;
          const cy = PAD + (inv.y + 0.5) * CELL;
          return (
            <g key={`inv-${idx}`} aria-label={`Borne d’inversion de charge en ${inv.x},${inv.y}`}>
              <rect
                x={PAD + inv.x * CELL + 7}
                y={PAD + inv.y * CELL + 7}
                width={CELL - 14}
                height={CELL - 14}
                rx={8}
                fill="#f6efe3"
                stroke="#6f5029"
                strokeWidth="1.6"
              />
              {/* Dual half-rings symbolizing polarity swap */}
              <path
                d={`M ${cx} ${cy - 17} A 17 17 0 0 0 ${cx} ${cy + 17}`}
                fill="none"
                stroke="#a8442a"
                strokeWidth="3"
              />
              <path
                d={`M ${cx} ${cy - 17} A 17 17 0 0 1 ${cx} ${cy + 17}`}
                fill="none"
                stroke="#1d5a6f"
                strokeWidth="3"
              />
              <circle cx={cx} cy={cy} r={12} fill="#faf7f1" stroke="#cfc3ad" strokeWidth="1" />
              <text
                x={cx}
                y={cy + 5.5}
                textAnchor="middle"
                fontSize="16"
                fontWeight="700"
                fill="#221f1c"
                className="font-measure"
              >
                ±
              </text>
            </g>
          );
        })}

        {/* Mu-metal shielding plates (fixed or retractable via relayId) */}
        {level.shields.map((s, idx) => {
          const active = isShieldActive(s, state.activatedRelays);
          const px = PAD + s.x * CELL + 4;
          const py = PAD + s.y * CELL + 4;
          const cx = PAD + (s.x + 0.5) * CELL;
          const cy = PAD + (s.y + 0.5) * CELL;

          if (!active) {
            return (
              <g
                key={`shield-${idx}`}
                aria-label={`Plaque écran ${s.symbol ?? ''} rétractée en ${s.x},${s.y}`}
              >
                <rect
                  x={px + 2}
                  y={py + 2}
                  width={CELL - 12}
                  height={CELL - 12}
                  rx={4}
                  fill="none"
                  stroke="#5e7840"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                />
                <rect x={px + 3} y={py + 3} width={CELL - 14} height={5} rx={1.5} fill="#5e7840" opacity="0.55" />
                <rect x={px + 3} y={py + CELL - 16} width={CELL - 14} height={5} rx={1.5} fill="#5e7840" opacity="0.55" />
                {s.symbol && (
                  <text
                    x={cx}
                    y={cy + 5}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="600"
                    fill="#4c6630"
                    opacity="0.7"
                    className="font-editorial"
                  >
                    {s.symbol}
                  </text>
                )}
              </g>
            );
          }

          return (
            <g
              key={`shield-${idx}`}
              aria-label={`Plaque écran ${s.symbol ? s.symbol + ' ' : ''}en ${s.x},${s.y}`}
            >
              <rect
                x={px}
                y={py}
                width={CELL - 8}
                height={CELL - 8}
                rx={4}
                fill="url(#shield-sheen)"
                stroke="#283036"
                strokeWidth="2"
              />
              <rect
                x={px + 4}
                y={py + 4}
                width={CELL - 16}
                height={CELL - 16}
                rx={2}
                fill="none"
                stroke="#b7c0c7"
                strokeWidth="1"
                strokeDasharray="3 2"
              />
              <path
                d={`M ${cx} ${cy - 11} L ${cx + 9} ${cy - 7} L ${cx + 9} ${cy + 2} C ${cx + 9} ${cy + 7} ${cx + 5} ${cy + 10} ${cx} ${cy + 12} C ${cx - 5} ${cy + 10} ${cx - 9} ${cy + 7} ${cx - 9} ${cy + 2} L ${cx - 9} ${cy - 7} Z`}
                fill="#283036"
                stroke="#dce3e8"
                strokeWidth="1.2"
              />
              {s.symbol ? (
                <text
                  x={cx}
                  y={cy + 4}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill="#efe9d4"
                  className="font-editorial"
                >
                  {s.symbol}
                </text>
              ) : (
                <line x1={cx - 5} y1={cy + 5} x2={cx + 5} y2={cy - 5} stroke="#dce3e8" strokeWidth="1.6" />
              )}
            </g>
          );
        })}

        {/* Relays */}
        {level.relays.map((relay) => {
          const active = state.activatedRelays.includes(relay.id);
          const cx = PAD + (relay.x + 0.5) * CELL;
          const cy = PAD + (relay.y + 0.5) * CELL;
          return (
            <g
              key={relay.id}
              aria-label={`Relais ${relay.symbol} ${active ? 'activé' : 'inactif'}`}
            >
              <rect
                x={PAD + relay.x * CELL + 8}
                y={PAD + relay.y * CELL + 8}
                width={CELL - 16}
                height={CELL - 16}
                rx={6}
                fill={active ? '#ded7b4' : '#efe9d4'}
                stroke={active ? '#4c6630' : '#8a7330'}
                strokeWidth={active ? '2.2' : '1.6'}
                strokeDasharray={active ? undefined : '4 2'}
              />
              <circle
                cx={cx}
                cy={cy}
                r={15}
                fill={active ? '#4c6630' : '#faf7f1'}
                stroke={active ? '#2f411c' : '#8a7330'}
                strokeWidth="1.5"
              />
              <text
                x={cx}
                y={cy + 5}
                textAnchor="middle"
                fontSize="16"
                fontWeight="700"
                fill={active ? '#faf7f1' : '#5e4d1c'}
                className="font-editorial"
              >
                {relay.symbol}
              </text>
              {active && (
                <text
                  x={cx}
                  y={PAD + relay.y * CELL + CELL - 10}
                  textAnchor="middle"
                  fontSize="7.5"
                  fontWeight="700"
                  fill="#2f411c"
                >
                  ACTIF
                </text>
              )}
            </g>
          );
        })}

        {/* Doors */}
        {level.doors.map((door) => {
          const open = state.activatedRelays.includes(door.relayId);
          const px = PAD + door.x * CELL;
          const py = PAD + door.y * CELL;
          const cx = px + CELL / 2;
          const cy = py + CELL / 2;
          return (
            <g
              key={door.id}
              aria-label={`Porte ${door.symbol} ${open ? 'ouverte' : 'fermée'}`}
            >
              {open ? (
                <>
                  <rect
                    x={px + 5}
                    y={py + 5}
                    width={CELL - 10}
                    height={CELL - 10}
                    rx={3}
                    fill="none"
                    stroke="#4c6630"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                  />
                  <rect x={px + 6} y={py + 6} width={7} height={CELL - 12} rx={1.5} fill="#5e7840" opacity="0.65" />
                  <rect x={px + CELL - 13} y={py + 6} width={7} height={CELL - 12} rx={1.5} fill="#5e7840" opacity="0.65" />
                  <text
                    x={cx}
                    y={cy + 5}
                    textAnchor="middle"
                    fontSize="13"
                    fontWeight="600"
                    fill="#4c6630"
                    opacity="0.7"
                    className="font-editorial"
                  >
                    {door.symbol}
                  </text>
                </>
              ) : (
                <>
                  <rect
                    x={px + 4}
                    y={py + 4}
                    width={CELL - 8}
                    height={CELL - 8}
                    rx={3}
                    fill="#78632d"
                    stroke="#2f2715"
                    strokeWidth="2"
                  />
                  <line x1={px + 16} y1={py + 6} x2={px + 16} y2={py + CELL - 6} stroke="#3c3114" strokeWidth="3" />
                  <line x1={px + CELL - 16} y1={py + 6} x2={px + CELL - 16} y2={py + CELL - 6} stroke="#3c3114" strokeWidth="3" />
                  <circle cx={cx} cy={cy} r={13} fill="#efe9d4" stroke="#3c3114" strokeWidth="1.8" />
                  <text
                    x={cx}
                    y={cy + 5}
                    textAnchor="middle"
                    fontSize="16"
                    fontWeight="700"
                    fill="#2f2715"
                    className="font-editorial"
                  >
                    {door.symbol}
                  </text>
                </>
              )}
            </g>
          );
        })}

        {/* Exit Lock */}
        {(() => {
          const cx = PAD + (level.lock.x + 0.5) * CELL;
          const cy = PAD + (level.lock.y + 0.5) * CELL;
          const won = state.status === 'won';
          return (
            <g aria-label={`Serrure de sortie en ${level.lock.x},${level.lock.y}`}>
              <rect
                x={PAD + level.lock.x * CELL + 5}
                y={PAD + level.lock.y * CELL + 5}
                width={CELL - 10}
                height={CELL - 10}
                rx={6}
                fill={won ? '#e7d5a8' : '#efe7d4'}
                stroke={won ? '#7a5824' : '#9b7341'}
                strokeWidth="2"
              />
              <circle
                cx={cx}
                cy={cy}
                r={19}
                fill={won ? '#9b7341' : '#d8c296'}
                stroke="#5d421f"
                strokeWidth="2"
              />
              <g
                style={{
                  transform: won ? 'rotate(90deg)' : 'rotate(0deg)',
                  transformOrigin: `${cx}px ${cy}px`,
                  transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                <circle cx={cx} cy={cy - 4} r={6} fill="#221f1c" />
                <polygon
                  points={`${cx - 3.5},${cy - 1} ${cx + 3.5},${cy - 1} ${cx + 5.5},${cy + 11} ${cx - 5.5},${cy + 11}`}
                  fill="#221f1c"
                />
              </g>
            </g>
          );
        })()}

        {/* Multi-step ghost trajectory preview */}
        {showTrajectory &&
          state.status !== 'won' &&
          trajectory.length > 0 &&
          trajectory.map((step, idx) => {
            if (step.isZero || step.blocked) return null;
            const x1 = PAD + (step.from.x + 0.5) * CELL;
            const y1 = PAD + (step.from.y + 0.5) * CELL;
            const x2 = PAD + (step.to.x + 0.5) * CELL;
            const y2 = PAD + (step.to.y + 0.5) * CELL;
            return (
              <g key={`ghost-${idx}`} pointerEvents="none" opacity={Math.max(0.28, 0.72 - idx * 0.14)}>
                {idx > 0 && (
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#2f411c"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />
                )}
                <circle
                  cx={x2}
                  cy={y2}
                  r={idx === trajectory.length - 1 ? 8 : 5.5}
                  fill={step.wins ? '#9b7341' : '#faf7f1'}
                  stroke={step.wins ? '#5d421f' : '#2f411c'}
                  strokeWidth="1.8"
                />
                <text
                  x={x2}
                  y={y2 + 3}
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight="700"
                  fill={step.wins ? '#faf7f1' : '#2f411c'}
                  className="font-measure"
                >
                  {idx + 1}
                </text>
              </g>
            );
          })}

        {/* Blocked shield sightlines & inspected magnet vector + Fx/Fy decomposition */}
        {field.contributions.map((contrib) => {
          const mx = PAD + (contrib.x + 0.5) * CELL;
          const my = PAD + (contrib.y + 0.5) * CELL;
          const isInspected = inspectedMagnetId === contrib.magnetId;
          const isBlocked = contrib.blockedByShield !== null;
          const style = polarityStyle(contrib.polarity);

          if (isBlocked && contrib.blockedByShield) {
            const sx = PAD + (contrib.blockedByShield.x + 0.5) * CELL;
            const sy = PAD + (contrib.blockedByShield.y + 0.5) * CELL;
            return (
              <g key={`line-${contrib.magnetId}`} pointerEvents="none" opacity={isInspected ? 0.95 : 0.65}>
                <line
                  x1={mx}
                  y1={my}
                  x2={sx}
                  y2={sy}
                  stroke="#545b61"
                  strokeWidth={isInspected ? 2.4 : 1.5}
                  strokeDasharray="4 4"
                />
                <circle cx={(mx + sx) / 2} cy={(my + sy) / 2} r={7} fill="#faf7f1" stroke="#545b61" strokeWidth="1.2" />
                <text
                  x={(mx + sx) / 2}
                  y={(my + sy) / 2 + 3.5}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill="#3b4146"
                >
                  ×
                </text>
              </g>
            );
          }

          if (!isInspected) return null;

          return (
            <g key={`inspect-${contrib.magnetId}`} pointerEvents="none">
              <line
                x1={mx}
                y1={my}
                x2={keyCx}
                y2={keyCy}
                stroke={style.fill}
                strokeWidth="2.2"
                strokeDasharray="5 4"
                opacity="0.82"
              />
            </g>
          );
        })}

        {/* Proportional Fx / Fy vector decomposition for inspected active magnet */}
        {inspectedContrib && !inspectedContrib.blockedByShield && inspectedContrib.magnitude > 0 && (() => {
          const maxVecLen = 46;
          const scale = Math.min(maxVecLen / Math.max(inspectedContrib.magnitude, 0.25), 95);
          const vx = inspectedContrib.fx * scale;
          const vy = inspectedContrib.fy * scale;
          return (
            <g pointerEvents="none">
              {Math.abs(vx) > 3 && (
                <line
                  x1={keyCx}
                  y1={keyCy}
                  x2={keyCx + vx}
                  y2={keyCy}
                  stroke="#9b7341"
                  strokeWidth="2.2"
                  markerEnd="url(#arrow-comp)"
                />
              )}
              {Math.abs(vy) > 3 && (
                <line
                  x1={keyCx}
                  y1={keyCy}
                  x2={keyCx}
                  y2={keyCy + vy}
                  stroke="#9b7341"
                  strokeWidth="2.2"
                  markerEnd="url(#arrow-comp)"
                />
              )}
            </g>
          );
        })()}

        {/* Target cell preview reticle */}
        {state.status !== 'won' && !field.isZero && field.targetCell && (() => {
          const tx = field.targetCell.x;
          const ty = field.targetCell.y;
          const inBounds = tx >= 0 && ty >= 0 && tx < level.width && ty < level.height;
          if (!inBounds) return null;
          const blocked = field.blocker !== null;
          const rx = PAD + tx * CELL + 6;
          const ry = PAD + ty * CELL + 6;
          return (
            <g pointerEvents="none">
              <rect
                x={rx}
                y={ry}
                width={CELL - 12}
                height={CELL - 12}
                rx={5}
                fill={blocked ? 'rgba(168, 68, 42, 0.14)' : 'rgba(76, 102, 48, 0.13)'}
                stroke={blocked ? '#a8442a' : '#2f411c'}
                strokeWidth="2"
                strokeDasharray={blocked ? '4 3' : undefined}
              />
              {blocked && (
                <g stroke="#a8442a" strokeWidth="2.2" strokeLinecap="round" opacity="0.78">
                  <line x1={rx + 18} y1={ry + 18} x2={rx + CELL - 30} y2={ry + CELL - 30} />
                  <line x1={rx + CELL - 30} y1={ry + 18} x2={rx + 18} y2={ry + CELL - 30} />
                </g>
              )}
            </g>
          );
        })()}

        {/* Electromagnets */}
        {level.magnets.map((magnet) => {
          const polarity = state.magnetPolarities[magnet.id] ?? magnet.initialPolarity;
          const style = polarityStyle(polarity);
          const cx = PAD + (magnet.x + 0.5) * CELL;
          const cy = PAD + (magnet.y + 0.5) * CELL;
          const isInspected = inspectedMagnetId === magnet.id;
          const symbol = formatPolarity(polarity);
          const isDouble = magnet.strength === 2;

          return (
            <g
              key={magnet.id}
              role="button"
              tabIndex={state.status === 'won' ? -1 : 0}
              aria-label={`Aimant ${magnet.label}${isDouble ? ' bobine double' : ''}, polarité ${symbol === '+' ? 'positive' : 'négative'}. ${touchInspectMode ? 'Cliquer pour inspecter.' : 'Cliquer pour inverser.'}`}
              className="cursor-pointer focus:outline-none"
              onClick={() => handleMagnetTap(magnet.id)}
              onMouseEnter={() => onInspectMagnet(magnet.id)}
              onMouseLeave={() => onInspectMagnet(null)}
              onFocus={() => onInspectMagnet(magnet.id)}
              onBlur={() => onInspectMagnet(null)}
              onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault();
                  onFlipMagnet(magnet.id);
                }
              }}
            >
              {/* Selection ring */}
              {isInspected && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={30}
                  fill="none"
                  stroke="#9b7341"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                />
              )}

              {/* Double-coil brass winding halo for x2 magnets */}
              {isDouble && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={27.5}
                  fill="none"
                  stroke="#9b7341"
                  strokeWidth="2.4"
                  strokeDasharray="6 2.5"
                />
              )}

              {/* Distinct silhouette: circle for +, chamfered octagon for − */}
              {polarity === 1 ? (
                <>
                  <circle cx={cx} cy={cy} r={24} fill={style.soft} stroke={style.fill} strokeWidth="2.5" />
                  <circle cx={cx} cy={cy} r={19} fill={style.fill} stroke={style.stroke} strokeWidth="1.5" />
                </>
              ) : (
                <>
                  <polygon
                    points={octagonPoints(cx, cy, 24)}
                    fill={style.soft}
                    stroke={style.fill}
                    strokeWidth="2.5"
                  />
                  <polygon
                    points={octagonPoints(cx, cy, 19)}
                    fill={style.fill}
                    stroke={style.stroke}
                    strokeWidth="1.5"
                  />
                </>
              )}

              {/* Polarity symbol */}
              <text
                x={cx}
                y={cy + 6}
                textAnchor="middle"
                fontSize="24"
                fontWeight="700"
                fill="#faf7f1"
                pointerEvents="none"
              >
                {symbol}
              </text>

              {/* Magnet letter plate */}
              <rect
                x={cx + 9}
                y={cy - 26}
                width={17}
                height={16}
                rx={3}
                fill="#221f1c"
                stroke="#c9a46d"
                strokeWidth="1"
              />
              <text
                x={cx + 17.5}
                y={cy - 14.5}
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fill="#faf7f1"
                className="font-measure"
              >
                {magnet.label}
              </text>

              {/* ×2 coil stamp */}
              {isDouble && (
                <>
                  <rect
                    x={cx - 27}
                    y={cy + 12}
                    width={20}
                    height={14}
                    rx={3}
                    fill="#6f5029"
                    stroke="#faf7f1"
                    strokeWidth="1"
                  />
                  <text
                    x={cx - 17}
                    y={cy + 22}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="700"
                    fill="#faf7f1"
                    className="font-measure"
                  >
                    ×2
                  </text>
                </>
              )}
            </g>
          );
        })}

        {/* Pulse ripple */}
        {pulseTick > 0 && (
          <g
            key={`ripple-${pulseTick}`}
            transform={`translate(${keyCx}, ${keyCy})`}
            pointerEvents="none"
          >
            <circle
              r={20}
              fill="none"
              stroke={isBlockedOutcome ? '#a8442a' : '#9b7341'}
              strokeWidth="2.5"
              className="pulse-ripple"
            />
          </g>
        )}

        {/* Charged Key */}
        <g
          className="key-slide"
          style={{ transform: `translate(${keyCx}px, ${keyCy}px)` }}
          aria-label={`Clé magnétique de charge ${formatPolarity(state.keyCharge)} en ${state.keyPos.x},${state.keyPos.y}`}
        >
          <g
            key={isBlockedOutcome ? `shake-${pulseTick}` : 'idle'}
            className={isBlockedOutcome ? 'key-shake' : undefined}
          >
            {state.keyCharge === 1 ? (
              <circle r={22} fill={keyTheme.soft} stroke={keyTheme.fill} strokeWidth="2.4" />
            ) : (
              <polygon
                points={octagonPoints(0, 0, 22)}
                fill={keyTheme.soft}
                stroke={keyTheme.fill}
                strokeWidth="2.4"
              />
            )}

            <circle cx={-7} cy={0} r={6.5} fill="none" stroke="#221f1c" strokeWidth="2.6" />
            <circle cx={-7} cy={0} r={2.2} fill={keyTheme.fill} />
            <line x1={-0.5} y1={0} x2={13} y2={0} stroke="#221f1c" strokeWidth="3" strokeLinecap="round" />
            <line x1={8.5} y1={0} x2={8.5} y2={5.5} stroke="#221f1c" strokeWidth="2.5" />
            <line x1={12.5} y1={0} x2={12.5} y2={4.5} stroke="#221f1c" strokeWidth="2.5" />

            <circle cx={-15} cy={-15} r={8.5} fill={keyTheme.fill} stroke="#faf7f1" strokeWidth="1.4" />
            <text
              x={-15}
              y={-11}
              textAnchor="middle"
              fontSize="12"
              fontWeight="700"
              fill="#faf7f1"
            >
              {formatPolarity(state.keyCharge)}
            </text>
          </g>
        </g>

        {/* Resultant next-move preview arrow */}
        {state.status !== 'won' && !field.isZero && field.direction && (
          <g pointerEvents="none">
            <line
              x1={keyCx + field.direction.x * 23}
              y1={keyCy + field.direction.y * 23}
              x2={keyCx + field.direction.x * 52}
              y2={keyCy + field.direction.y * 52}
              stroke={field.blocker ? '#a8442a' : '#221f1c'}
              strokeWidth="3.2"
              strokeDasharray={field.blocker ? '4 3' : undefined}
              markerEnd={field.blocker ? 'url(#arrow-blocked)' : 'url(#arrow-clear)'}
            />
            {field.tieBreak && (
              <g
                transform={`translate(${keyCx + field.direction.x * 36}, ${
                  keyCy + field.direction.y * 36 - 16
                })`}
              >
                <rect x={-14} y={-9} width={28} height={16} rx={3} fill="#221f1c" />
                <text
                  x={0}
                  y={3}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="700"
                  fill="#f3eee3"
                  className="font-measure"
                >
                  H=
                </text>
              </g>
            )}
          </g>
        )}

        {/* Zero-field indicator ring */}
        {state.status !== 'won' && field.isZero && (
          <g pointerEvents="none" transform={`translate(${keyCx}, ${keyCy})`}>
            <circle r={27} fill="none" stroke="#847a6c" strokeWidth="2" strokeDasharray="4 3" />
            <rect x={-18} y={19} width={36} height={15} rx={3} fill="#221f1c" />
            <text x={0} y={30} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#f3eee3" className="font-measure">
              0 N
            </text>
          </g>
        )}

        {/* Subtle engraved tutorial annotations on early/intro levels */}
        {(level.annotations ?? []).map((ann, idx) => {
          const ax = PAD + (ann.x + 0.5) * CELL;
          const ay = PAD + (ann.y + 0.5) * CELL;
          const offsetY = ann.anchor === 'bottom' ? 39 : ann.anchor === 'top' ? -36 : 4;
          const offsetX = ann.anchor === 'right' ? 38 : ann.anchor === 'left' ? -38 : 0;
          const boxW = Math.max(54, ann.text.length * 6.2 + 10);
          return (
            <g key={`ann-${idx}`} pointerEvents="none" transform={`translate(${ax + offsetX}, ${ay + offsetY})`}>
              <rect
                x={-boxW / 2}
                y={-9}
                width={boxW}
                height={17}
                rx={3}
                fill="#faf7f1"
                stroke="#9b7341"
                strokeWidth="1"
                opacity="0.94"
              />
              <text
                x={0}
                y={2.5}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="600"
                fill="#4a3820"
              >
                {ann.text}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Interactive display layer toggles */}
      <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5 border-t border-[#ddd3c0] pt-2.5">
        <button
          type="button"
          onClick={onToggleCompass}
          aria-pressed={showCompass}
          className={`min-h-[32px] rounded-sm border px-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            showCompass
              ? 'border-[#221f1c] bg-[#221f1c] text-[#faf7f1]'
              : 'border-[#cfc3ad] bg-[#faf7f1] text-[#5c5347] hover:bg-[#e7dfd0]'
          }`}
        >
          Boussoles
        </button>
        <button
          type="button"
          onClick={onToggleTrajectory}
          aria-pressed={showTrajectory}
          className={`min-h-[32px] rounded-sm border px-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            showTrajectory
              ? 'border-[#221f1c] bg-[#221f1c] text-[#faf7f1]'
              : 'border-[#cfc3ad] bg-[#faf7f1] text-[#5c5347] hover:bg-[#e7dfd0]'
          }`}
        >
          Trajectoire
        </button>
        <button
          type="button"
          onClick={onToggleTrail}
          aria-pressed={showTrail}
          className={`min-h-[32px] rounded-sm border px-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            showTrail
              ? 'border-[#221f1c] bg-[#221f1c] text-[#faf7f1]'
              : 'border-[#cfc3ad] bg-[#faf7f1] text-[#5c5347] hover:bg-[#e7dfd0]'
          }`}
        >
          Trace
        </button>
        <button
          type="button"
          onClick={onToggleTouchMode}
          aria-pressed={touchInspectMode}
          className={`min-h-[32px] rounded-sm border px-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            touchInspectMode
              ? 'border-[#9b7341] bg-[#ede4d1] text-[#221f1c]'
              : 'border-[#cfc3ad] bg-[#faf7f1] text-[#5c5347] hover:bg-[#e7dfd0]'
          }`}
        >
          {touchInspectMode ? 'Tap : voir' : 'Tap : inverser'}
        </button>
      </div>
    </div>
  );
};
