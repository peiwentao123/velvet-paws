import { useMemo, useRef, useState, type TouchEvent } from 'react';
import {
  GRID_SIZE,
  type Coord,
  type Direction,
  type GuardIntent,
  type GuardRuntime,
  type HeistLevel,
  type HeistState,
  type PlayerAction,
  type TileKind,
} from '../../shared/types';
import {
  coordKey,
  dirDelta,
  getAllFlashlightCells,
  getTile,
  getValidMoves,
  getValidYarnTargets,
  manhattan,
  previewGuardIntents,
  sameCoord,
} from '../../shared/engine';
import {
  AnchovyTinSvg,
  BrassPlateSvg,
  GuardSvg,
  HideoutCurtainSvg,
  LaserEmitterSvg,
  LupawCatSvg,
  MarblePillarSvg,
  MingVaseSvg,
  RelicSvg,
  SkylightRopeSvg,
  YarnBallSvg,
} from './MuseumSprites';

type MuseumBoardProps = {
  readonly level: HeistLevel;
  readonly state: HeistState;
  readonly yarnAiming: boolean;
  readonly hintAction: PlayerAction | null;
  readonly onAction: (action: PlayerAction) => void;
};

const DIR_WORD: Readonly<Record<Direction, string>> = {
  N: 'North',
  E: 'East',
  S: 'South',
  W: 'West',
};

function describeCell(
  r: number,
  c: number,
  level: HeistLevel,
  state: HeistState,
  intentsById: ReadonlyMap<string, GuardIntent>,
  litByGuards: ReadonlyMap<string, readonly string[]>
): string {
  const pos: Coord = [r, c];
  const tile: TileKind = getTile(level.tiles, pos);

  const guard = state.guards.find((g) => sameCoord(g.pos, pos));
  if (guard) {
    if (guard.stunTurns > 0) {
      return `Guard ${guard.name} · BONKED! Seeing stars for ${guard.stunTurns} more turn${
        guard.stunTurns === 1 ? '' : 's'
      }.`;
    }
    const intent = intentsById.get(guard.id);
    if (guard.alertTurns > 0) {
      return `Guard ${guard.name} · Investigating noise ("?") · Heads ${
        DIR_WORD[intent?.nextDir ?? guard.dir]
      } next.`;
    }
    if (guard.kind === 'sentry' || intent?.willRotateInPlace) {
      return `Guard ${guard.name} (Sentry) · Rotates 90° clockwise to face ${
        DIR_WORD[intent?.nextDir ?? guard.dir]
      } next.`;
    }
    return `Guard ${guard.name} · Patrols ${
      DIR_WORD[intent?.nextDir ?? guard.dir]
    } next · Flashlight reaches 2 tiles.`;
  }

  if (sameCoord(state.catPos, pos)) {
    if (tile === 'hideout') {
      return 'Gentleman Lupaw · Tucked inside a Velvet Alcove (hidden from distant beams). Tap to Wait 1 beat.';
    }
    return 'Gentleman Lupaw · Tap Lupaw (or press Space) to Wait 1 beat while guards advance.';
  }

  if (sameCoord(level.relic, pos)) {
    return state.hasRelic
      ? `Empty Plinth · "${level.relicName}" is safely in your loot sack!`
      : `Target Relic: "${level.relicName}" · Step here to snatch it!`;
  }

  if (sameCoord(level.exit, pos)) {
    return state.hasRelic
      ? 'Skylight Rope (UNLOCKED) · Step onto this rope to vanish into the Paris night!'
      : 'Skylight Rope · Snatch tonight’s Relic first, then climb this rope to escape.';
  }

  if (!state.hasAnchovy && sameCoord(level.anchovy, pos)) {
    return 'Bonus Golden Anchovy · Optional delicacy for the Gourmet Calling-Card badge!';
  }

  const vaseIdx = level.vases.findIndex((v) => sameCoord(v, pos));
  if (vaseIdx >= 0) {
    const smashed = state.smashedVases[vaseIdx] ?? false;
    return smashed
      ? 'Shattered Ming Vase · Porcelain shards remain as evidence of a Trickster.'
      : 'Ming Porcelain Vase · Step here to smash it & lure guards within 3 tiles!';
  }

  if (tile === 'hideout') {
    return 'Velvet Alcove · Conceals Lupaw from guard flashlight beams unless a guard steps inside.';
  }
  if (tile === 'plate') {
    return `Brass Pressure Plate · Stepping here toggles Crimson Laser Gates (${
      state.lasersActive ? 'currently ON' : 'currently OFF'
    }).`;
  }
  if (tile === 'laser') {
    return state.lasersActive
      ? 'Crimson Laser Gate (ACTIVE) · Zaps cats on contact — or stuns lured guards for 3 turns!'
      : 'Crimson Laser Gate (OFF) · Safe to cross until a Brass Plate is pressed.';
  }
  if (tile === 'pillar') {
    return 'Marble Gallery Pillar · Blocks movement and stops guard flashlight beams.';
  }

  const shiningIds = litByGuards.get(coordKey(pos));
  if (shiningIds && shiningIds.length > 0) {
    const names = shiningIds
      .map((id) => state.guards.find((g: GuardRuntime) => g.id === id)?.name ?? 'Guard')
      .join(' & ');
    return `Spotlight Zone · Lit by ${names}'s flashlight. Ending a turn here gets you spotted!`;
  }

  return 'Polished Oak Parquet · Quiet museum floor.';
}

export function MuseumBoard({
  level,
  state,
  yarnAiming,
  hintAction,
  onAction,
}: MuseumBoardProps) {
  const [hoveredCoord, setHoveredCoord] = useState<Coord | null>(null);
  const [inspectorText, setInspectorText] = useState<string | null>(null);
  const touchStartRef = useRef<{ readonly x: number; readonly y: number } | null>(null);

  const litByGuards = useMemo(
    () => getAllFlashlightCells(level.tiles, state.guards),
    [level.tiles, state.guards]
  );

  const guardIntents = useMemo(
    () => previewGuardIntents(level.tiles, state),
    [level.tiles, state]
  );

  const intentsById = useMemo(() => {
    const map = new Map<string, GuardIntent>();
    for (const intent of guardIntents) {
      map.set(intent.guardId, intent);
    }
    return map;
  }, [guardIntents]);

  const validMoveMap = useMemo(() => {
    const map = new Map<string, Direction>();
    if (state.status !== 'playing' || yarnAiming) return map;
    for (const d of getValidMoves(level.tiles, state)) {
      const [dr, dc] = dirDelta(d);
      const target: Coord = [state.catPos[0] + dr, state.catPos[1] + dc];
      map.set(coordKey(target), d);
    }
    return map;
  }, [level.tiles, state, yarnAiming]);

  const validYarnSet = useMemo(() => {
    const set = new Set<string>();
    if (!yarnAiming || state.status !== 'playing') return set;
    for (const c of getValidYarnTargets(level.tiles, state)) {
      set.add(coordKey(c));
    }
    return set;
  }, [level.tiles, state, yarnAiming]);

  const hintCoordKey = useMemo(() => {
    if (!hintAction || state.status !== 'playing') return null;
    if (hintAction.kind === 'wait') return coordKey(state.catPos);
    if (hintAction.kind === 'yarn') return coordKey(hintAction.target);
    const [dr, dc] = dirDelta(hintAction.dir);
    return coordKey([state.catPos[0] + dr, state.catPos[1] + dc]);
  }, [hintAction, state.catPos, state.status]);

  // Active yarn preview target when hovering a valid throw cell
  const previewNoiseCenter: Coord | null = useMemo(() => {
    if (!yarnAiming || !hoveredCoord) return null;
    return validYarnSet.has(coordKey(hoveredCoord)) ? hoveredCoord : null;
  }, [hoveredCoord, validYarnSet, yarnAiming]);

  const defaultReadout = useMemo(() => {
    if (state.status === 'busted') {
      if (state.bustedReason === 'laser') {
        return 'Zapped by an active Crimson Laser Gate! Rewind 1 turn to time the Brass Plate.';
      }
      const who =
        state.guards.find((g) => g.id === state.bustedByGuardId)?.name ?? 'the Night Watch';
      return state.bustedReason === 'flashlight'
        ? `Caught in Guard ${who}'s flashlight cone! Rewind 1 turn to slip past.`
        : `Bumped straight into Guard ${who}! Rewind 1 turn to dodge their patrol.`;
    }
    if (state.status === 'escaped') {
      return `Clean getaway up the Skylight Rope with "${level.relicName}"!`;
    }
    const stunned = state.guards.filter((g) => g.stunTurns > 0);
    if (stunned.length > 0) {
      return `BONK! ${stunned.map((g) => g.name).join(' & ')} ${
        stunned.length > 1 ? 'are' : 'is'
      } dizzy with stars — sprint past while their flashlights are dark!`;
    }
    const alerted = state.guards.filter((g) => g.alertTurns > 0);
    if (alerted.length > 0) {
      return `${alerted.map((g) => g.name).join(' & ')} heard a sound ("?") and broke formation!`;
    }
    if (getTile(level.tiles, state.catPos) === 'hideout') {
      return 'Concealed in Velvet Alcove · Distant flashlight beams pass harmlessly over Lupaw.';
    }
    return 'Tap or hover any guard or prop to inspect its clockwork rules.';
  }, [level.relicName, level.tiles, state]);

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current || yarnAiming || state.status !== 'playing') {
      touchStartRef.current = null;
      return;
    }
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) {
      return;
    }
    const dir: Direction =
      Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'E' : 'W') : dy > 0 ? 'S' : 'N';
    const valid = getValidMoves(level.tiles, state);
    if (valid.includes(dir)) {
      onAction({ kind: 'move', dir });
    }
  };

  const handleTileClick = (r: number, c: number) => {
    const pos: Coord = [r, c];
    const key = coordKey(pos);

    if (state.status === 'playing') {
      if (yarnAiming && validYarnSet.has(key)) {
        onAction({ kind: 'yarn', target: pos });
        return;
      }
      if (!yarnAiming) {
        const moveDir = validMoveMap.get(key);
        if (moveDir) {
          onAction({ kind: 'move', dir: moveDir });
          return;
        }
        if (sameCoord(pos, state.catPos)) {
          onAction({ kind: 'wait' });
          return;
        }
      }
    }

    setInspectorText(describeCell(r, c, level, state, intentsById, litByGuards));
  };

  const catInHideout = getTile(level.tiles, state.catPos) === 'hideout';

  return (
    <div className="w-full flex flex-col items-center">
      {/* Ornate Antique-Brass Museum Picture Frame (NEVER h-full on aspect-square!) */}
      <div
        className={`w-full max-w-[236px] sm:max-w-[348px] md:max-w-[404px] aspect-square museum-brass-frame rounded-xl p-1.5 sm:p-2.5 relative ${
          state.status === 'busted' ? 'animate-busted-shake' : ''
        }`}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onMouseLeave={() => {
          setHoveredCoord(null);
          setInspectorText(null);
        }}
      >
        {/* Four decorative brass corner rivets */}
        <span className="pointer-events-none absolute top-1 left-1 w-1.5 h-1.5 rounded-full bg-[#231E1A]/75" />
        <span className="pointer-events-none absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#231E1A]/75" />
        <span className="pointer-events-none absolute bottom-1 left-1 w-1.5 h-1.5 rounded-full bg-[#231E1A]/75" />
        <span className="pointer-events-none absolute bottom-1 right-1 w-1.5 h-1.5 rounded-full bg-[#231E1A]/75" />

        {/* Inner 6x6 Oak Parquet Gallery Floor */}
        <div
          className="w-full h-full rounded-lg overflow-hidden border-2 border-[#231E1A] relative grid grid-cols-6 grid-rows-6 bg-[#DFC7A0]"
          role="grid"
          aria-label={`6 by 6 museum gallery board for ${level.wingName}`}
        >
          {Array.from({ length: GRID_SIZE }, (_, r) =>
            Array.from({ length: GRID_SIZE }, (__, c) => {
              const pos: Coord = [r, c];
              const key = coordKey(pos);
              const tile = getTile(level.tiles, pos);
              const isLightParquet = (r + c) % 2 === 0;
              const isLit = litByGuards.has(key);
              const isCatHere = sameCoord(state.catPos, pos);
              const isExitHere = sameCoord(level.exit, pos);
              const isRelicHere = sameCoord(level.relic, pos);
              const isAnchovyHere = sameCoord(level.anchovy, pos);
              const vaseIdx = level.vases.findIndex((v) => sameCoord(v, pos));
              const hasVase = vaseIdx >= 0;
              const vaseSmashed = vaseIdx >= 0 ? (state.smashedVases[vaseIdx] ?? false) : false;
              const isYarnDroppedHere = state.yarnPos !== null && sameCoord(state.yarnPos, pos);
              const guardHere = state.guards.find((g) => sameCoord(g.pos, pos));

              const moveDir = validMoveMap.get(key);
              const isWaitSelf =
                !yarnAiming && state.status === 'playing' && isCatHere;
              const isValidYarn = validYarnSet.has(key);
              const isHintTarget = hintCoordKey === key;

              const inYarnPreviewRadius =
                previewNoiseCenter !== null && manhattan(previewNoiseCenter, pos) <= 3;
              const guardWillHearPreview =
                inYarnPreviewRadius &&
                guardHere !== undefined &&
                guardHere.stunTurns === 0;

              const isNoiseEpicenter =
                state.noisePos !== null && sameCoord(state.noisePos, pos);

              const ariaSummary = describeCell(
                r,
                c,
                level,
                state,
                intentsById,
                litByGuards
              );

              return (
                <button
                  key={key}
                  type="button"
                  role="gridcell"
                  aria-label={`Row ${r + 1} Col ${c + 1}: ${ariaSummary}`}
                  onClick={() => handleTileClick(r, c)}
                  onMouseEnter={() => {
                    setHoveredCoord(pos);
                    setInspectorText(
                      describeCell(r, c, level, state, intentsById, litByGuards)
                    );
                  }}
                  onFocus={() => {
                    setHoveredCoord(pos);
                    setInspectorText(
                      describeCell(r, c, level, state, intentsById, litByGuards)
                    );
                  }}
                  className={`relative w-full h-full border border-[#B99C6B]/45 p-0 flex items-center justify-center focus:outline-none focus-visible:z-30 focus-visible:ring-2 focus-visible:ring-[#231E1A] ${
                    isLightParquet ? 'parquet-light' : 'parquet-dark'
                  } ${
                    moveDir || isValidYarn || isWaitSelf
                      ? 'cursor-pointer'
                      : 'cursor-default'
                  }`}
                >
                  {/* 1. Architectural Tiles */}
                  {tile === 'pillar' && <MarblePillarSvg className="w-full h-full p-0.5" />}
                  {tile === 'hideout' && (
                    <HideoutCurtainSvg occupied={isCatHere} className="w-full h-full p-0.5" />
                  )}
                  {tile === 'plate' && (
                    <BrassPlateSvg lasersActive={state.lasersActive} className="w-full h-full p-0.5" />
                  )}
                  {tile === 'laser' && (
                    <LaserEmitterSvg active={state.lasersActive} className="w-full h-full" />
                  )}

                  {/* 2. Guard Flashlight Cone Overlay */}
                  {isLit && tile !== 'pillar' && (
                    <div
                      className={`pointer-events-none absolute inset-0 animate-spotlight-pulse ${
                        tile === 'hideout'
                          ? 'bg-[#235E4E]/22 ring-1 ring-inset ring-[#235E4E]/75'
                          : 'flashlight-beam'
                      }`}
                    />
                  )}

                  {/* 3. Yarn Noise Radius Preview Tint */}
                  {inYarnPreviewRadius && tile !== 'pillar' && (
                    <div className="pointer-events-none absolute inset-0 bg-[#9E2A2B]/14 ring-1 ring-inset ring-[#9E2A2B]/40" />
                  )}

                  {/* 4. Interactive Move / Yarn / Instinct Target Rings */}
                  {moveDir && (
                    <div className="pointer-events-none absolute inset-1 rounded-md border-2 border-[#235E4E]/80 bg-[#F7F1E5]/35 hover:bg-[#235E4E]/20 transition-colors flex items-center justify-center z-10">
                      <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#235E4E]/80 ring-2 ring-[#F7F1E5]" />
                    </div>
                  )}

                  {isValidYarn && (
                    <div
                      className={`pointer-events-none absolute inset-1 rounded-md border-2 border-dashed border-[#9E2A2B] ${
                        previewNoiseCenter && sameCoord(previewNoiseCenter, pos)
                          ? 'bg-[#9E2A2B]/30 scale-95'
                          : 'bg-[#9E2A2B]/12'
                      } transition-all flex items-center justify-center z-20`}
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-[#9E2A2B] ring-2 ring-[#FDF9F0]" />
                    </div>
                  )}

                  {isHintTarget && (
                    <div className="pointer-events-none absolute inset-0.5 rounded-md border-[2.5px] border-[#F6C453] bg-[#F6C453]/28 shadow-[0_0_10px_rgba(246,196,83,0.9)] animate-pulse z-20" />
                  )}

                  {/* 5. Museum Props (Skylight Rope, Relic, Anchovy, Ming Vase, Yarn Ball) */}
                  {isExitHere && (
                    <div className="pointer-events-none absolute inset-0 p-0.5 z-10">
                      <SkylightRopeSvg unlocked={state.hasRelic} />
                    </div>
                  )}

                  {isRelicHere && (
                    <div className="pointer-events-none absolute inset-0 p-0.5 z-10">
                      <RelicSvg kind={level.relicIcon} stolen={state.hasRelic} />
                    </div>
                  )}

                  {isAnchovyHere && !state.hasAnchovy && (
                    <div className="pointer-events-none absolute inset-0 p-1 z-10">
                      <AnchovyTinSvg collected={state.hasAnchovy} />
                    </div>
                  )}

                  {hasVase && (
                    <div className="pointer-events-none absolute inset-0 p-0.5 z-10">
                      <MingVaseSvg smashed={vaseSmashed} />
                    </div>
                  )}

                  {isYarnDroppedHere && (
                    <div className="pointer-events-none absolute inset-0 p-1 z-15">
                      <YarnBallSvg />
                    </div>
                  )}

                  {/* 6. Night Watch Guard */}
                  {guardHere && (
                    <div className="pointer-events-none absolute inset-0 p-0.5 z-20 transition-transform duration-150">
                      <GuardSvg
                        dir={guardHere.dir}
                        kind={guardHere.kind}
                        alertTurns={guardHere.alertTurns}
                        stunTurns={guardHere.stunTurns}
                        isBustingCat={
                          state.status === 'busted' &&
                          state.bustedByGuardId === guardHere.id
                        }
                      />
                      {/* Preview '?' badge when aiming yarn within 3 tiles of this guard */}
                      {guardWillHearPreview && (
                        <span className="absolute -top-0.5 left-0.5 px-1 py-0.2 rounded bg-[#9E2A2B] text-[#FDF9F0] text-[9px] font-black border border-[#231E1A] shadow">
                          ? LURE
                        </span>
                      )}
                    </div>
                  )}

                  {/* 7. Gentleman Cat Thief Lupaw */}
                  {isCatHere && (
                    <div
                      key={`cat-${state.turn}`}
                      className="pointer-events-none absolute inset-0 p-0.5 z-25 animate-cat-hop"
                    >
                      <LupawCatSvg
                        dir={state.catDir}
                        inHideout={catInHideout}
                        hasRelic={state.hasRelic}
                        isBusted={state.status === 'busted'}
                      />
                    </div>
                  )}

                  {/* 8. Comic Noise Ripple Callout on current turn */}
                  {isNoiseEpicenter && (
                    <div
                      key={`noise-${state.turn}`}
                      className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
                    >
                      <span className="absolute inset-0 rounded-full border-2 border-[#9E2A2B] animate-noise-ripple" />
                      <span className=" -translate-y-4 px-1 py-0.2 rounded bg-[#FDF9F0] border border-[#231E1A] text-[8px] sm:text-[9px] font-black tracking-wider text-[#9E2A2B] shadow">
                        {isYarnDroppedHere ? 'BOING!' : 'CRASH!'}
                      </span>
                    </div>
                  )}
                </button>
              );
            })
          )}

          {/* Clockwork Guard Telegraph Vector Overlay (Into-the-Breach style next-turn arrows) */}
          <svg
            viewBox="0 0 600 600"
            className="pointer-events-none absolute inset-0 w-full h-full z-15"
            aria-hidden="true"
          >
            <defs>
              <marker
                id="telegraph-arrow"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#741B1C" />
              </marker>
            </defs>
            {state.guards.map((g) => {
              const intent = intentsById.get(g.id);
              if (!intent || intent.isStunned) return null;

              const x1 = g.pos[1] * 100 + 50;
              const y1 = g.pos[0] * 100 + 50;

              if (intent.willRotateInPlace) {
                // Curved brass swivel arc showing clockwise rotation direction
                const arcPath =
                  g.dir === 'N'
                    ? `M ${x1} ${y1 - 34} A 34 34 0 0 1 ${x1 + 34} ${y1}`
                    : g.dir === 'E'
                      ? `M ${x1 + 34} ${y1} A 34 34 0 0 1 ${x1} ${y1 + 34}`
                      : g.dir === 'S'
                        ? `M ${x1} ${y1 + 34} A 34 34 0 0 1 ${x1 - 34} ${y1}`
                        : `M ${x1 - 34} ${y1} A 34 34 0 0 1 ${x1} ${y1 - 34}`;
                return (
                  <path
                    key={`tele-${g.id}`}
                    d={arcPath}
                    fill="none"
                    stroke="#741B1C"
                    strokeWidth="3.5"
                    strokeDasharray="6 5"
                    markerEnd="url(#telegraph-arrow)"
                    opacity="0.82"
                  />
                );
              }

              if (!sameCoord(g.pos, intent.nextPos)) {
                const x2 = intent.nextPos[1] * 100 + 50;
                const y2 = intent.nextPos[0] * 100 + 50;
                // Trim start and end slightly so arrow sits cleanly between tiles
                const dx = x2 - x1;
                const dy = y2 - y1;
                const len = Math.hypot(dx, dy) || 1;
                const sx = x1 + (dx / len) * 24;
                const sy = y1 + (dy / len) * 24;
                const ex = x2 - (dx / len) * 22;
                const ey = y2 - (dy / len) * 22;

                return (
                  <g key={`tele-${g.id}`} opacity="0.85">
                    <line
                      x1={sx}
                      y1={sy}
                      x2={ex}
                      y2={ey}
                      stroke="#FDF9F0"
                      strokeWidth="6"
                      strokeLinecap="round"
                    />
                    <line
                      x1={sx}
                      y1={sy}
                      x2={ex}
                      y2={ey}
                      stroke={intent.isInvestigating ? '#9E2A2B' : '#741B1C'}
                      strokeWidth="3.5"
                      strokeDasharray="7 5"
                      strokeLinecap="round"
                      markerEnd="url(#telegraph-arrow)"
                    />
                  </g>
                );
              }

              return null;
            })}
          </svg>
        </div>
      </div>

      {/* Inline 1-Line Inspector & Telegraph Readout directly beneath the frame */}
      <div className="mt-1.5 w-full max-w-[404px] px-2.5 py-1 rounded-md bg-[#F7F1E5]/90 border border-[#CBB692] text-[11px] sm:text-xs text-[#231E1A] leading-snug text-center truncate">
        {inspectorText ?? defaultReadout}
      </div>
    </div>
  );
}
