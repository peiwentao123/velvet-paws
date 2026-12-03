import {
  GRID_SIZE,
  type BadgeId,
  type BustedReason,
  type Coord,
  type Direction,
  type GuardIntent,
  type GuardRuntime,
  type GuardSpec,
  type HeistBeat,
  type HeistLevel,
  type HeistRank,
  type HeistState,
  type HeistWingSeed,
  type PlayerAction,
  type RelicIconKind,
  type ThiefProfile,
  type TileKind,
} from './types';
import { CURATED_WINGS } from './wings';

export const EPOCH_DATE_KEY = '2026-11-11';

export const DIRECTIONS: readonly Direction[] = ['N', 'E', 'S', 'W'] as const;

export function dirDelta(dir: Direction): Coord {
  switch (dir) {
    case 'N':
      return [-1, 0];
    case 'E':
      return [0, 1];
    case 'S':
      return [1, 0];
    case 'W':
      return [0, -1];
  }
}

export function rotateClockwise(dir: Direction): Direction {
  switch (dir) {
    case 'N':
      return 'E';
    case 'E':
      return 'S';
    case 'S':
      return 'W';
    case 'W':
      return 'N';
  }
}

export function coordKey(c: Coord): string {
  return `${c[0]},${c[1]}`;
}

export function sameCoord(a: Coord, b: Coord): boolean {
  return a[0] === b[0] && a[1] === b[1];
}

export function manhattan(a: Coord, b: Coord): number {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
}

export function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE;
}

export function directionBetween(from: Coord, to: Coord): Direction {
  const dr = to[0] - from[0];
  const dc = to[1] - from[1];
  if (Math.abs(dr) >= Math.abs(dc)) {
    return dr < 0 ? 'N' : 'S';
  }
  return dc < 0 ? 'W' : 'E';
}

export function parseLayout(layout: readonly string[]): TileKind[][] {
  return Array.from({ length: GRID_SIZE }, (_, r) => {
    const rowStr = layout[r] ?? '......';
    return Array.from({ length: GRID_SIZE }, (__, c) => {
      const ch = rowStr[c] ?? '.';
      switch (ch) {
        case '#':
          return 'pillar';
        case 'H':
          return 'hideout';
        case 'P':
          return 'plate';
        case 'L':
          return 'laser';
        default:
          return 'floor';
      }
    });
  });
}

export function getTile(tiles: readonly (readonly TileKind[])[], c: Coord): TileKind {
  return tiles[c[0]]?.[c[1]] ?? 'pillar';
}

export function createGuardRuntime(spec: GuardSpec): GuardRuntime {
  return {
    id: spec.id,
    name: spec.name,
    kind: spec.kind,
    pos: spec.start,
    dir: spec.initialDir,
    route: spec.route.length > 0 ? spec.route : [spec.start],
    routeIdx: 0,
    routeStep: 1,
    alertTarget: null,
    alertTurns: 0,
    stunTurns: 0,
  };
}

export function createInitialState(
  seedOrLevel: Pick<HeistWingSeed, 'start' | 'vases' | 'lasersInitiallyActive' | 'guards'>
): HeistState {
  return {
    turn: 0,
    catPos: seedOrLevel.start,
    catDir: 'N',
    hasRelic: false,
    hasAnchovy: false,
    yarnRemaining: 1,
    yarnPos: null,
    smashedVases: seedOrLevel.vases.map(() => false),
    lasersActive: seedOrLevel.lasersInitiallyActive,
    guards: seedOrLevel.guards.map(createGuardRuntime),
    noisePos: null,
    noiseMadeCount: 0,
    guardsEverAlerted: false,
    bonksCount: 0,
    status: 'playing',
    beats: [],
    actionLog: [],
  };
}

/**
 * Returns the 2-tile directional flashlight beam ahead of a non-stunned guard.
 * Marble pillars block the beam; hideouts do NOT block the beam from passing through,
 * though a cat tucked inside a hideout is concealed from distant beams.
 */
export function getGuardFlashlightCells(
  tiles: readonly (readonly TileKind[])[],
  guard: Pick<GuardRuntime, 'pos' | 'dir' | 'stunTurns'>
): readonly Coord[] {
  if (guard.stunTurns > 0) return [];
  const [dr, dc] = dirDelta(guard.dir);
  const cone: Coord[] = [];
  for (let dist = 1; dist <= 2; dist++) {
    const nr = guard.pos[0] + dr * dist;
    const nc = guard.pos[1] + dc * dist;
    if (!inBounds(nr, nc)) break;
    const tile = tiles[nr]?.[nc] ?? 'pillar';
    if (tile === 'pillar') break;
    cone.push([nr, nc]);
  }
  return cone;
}

export function getAllFlashlightCells(
  tiles: readonly (readonly TileKind[])[],
  guards: readonly GuardRuntime[]
): ReadonlyMap<string, readonly string[]> {
  const map = new Map<string, string[]>();
  for (const g of guards) {
    const cells = getGuardFlashlightCells(tiles, g);
    for (const c of cells) {
      const k = coordKey(c);
      const list = map.get(k);
      if (list) {
        list.push(g.id);
      } else {
        map.set(k, [g.id]);
      }
    }
  }
  return map;
}

function stepToward(
  tiles: readonly (readonly TileKind[])[],
  from: Coord,
  target: Coord,
  avoidActiveLasers: boolean,
  lasersActive: boolean
): { readonly nextPos: Coord; readonly nextDir: Direction } {
  if (sameCoord(from, target)) {
    return { nextPos: from, nextDir: 'S' };
  }

  let bestPos: Coord = from;
  let bestDir: Direction = directionBetween(from, target);
  const bestDist = manhattan(from, target);

  // Prefer reducing larger axis difference first for predictable clockwork movement
  const dr = target[0] - from[0];
  const dc = target[1] - from[1];
  const orderedDirs: Direction[] =
    Math.abs(dr) >= Math.abs(dc)
      ? [dr < 0 ? 'N' : 'S', dc < 0 ? 'W' : 'E', dc < 0 ? 'E' : 'W', dr < 0 ? 'S' : 'N']
      : [dc < 0 ? 'W' : 'E', dr < 0 ? 'N' : 'S', dr < 0 ? 'S' : 'N', dc < 0 ? 'E' : 'W'];

  for (const d of orderedDirs) {
    const [rOff, cOff] = dirDelta(d);
    const nr = from[0] + rOff;
    const nc = from[1] + cOff;
    if (!inBounds(nr, nc)) continue;
    const t = tiles[nr]?.[nc] ?? 'pillar';
    if (t === 'pillar') continue;
    if (avoidActiveLasers && lasersActive && t === 'laser') continue;
    const cand: Coord = [nr, nc];
    const dist = manhattan(cand, target);
    if (dist < bestDist) {
      bestPos = cand;
      bestDir = d;
      break;
    }
  }

  return { nextPos: bestPos, nextDir: bestDir };
}

function computeSingleGuardStep(
  tiles: readonly (readonly TileKind[])[],
  guard: GuardRuntime,
  lasersActive: boolean
): GuardRuntime {
  // Stunned guards tick down their stars
  if (guard.stunTurns > 0) {
    return {
      ...guard,
      stunTurns: guard.stunTurns - 1,
    };
  }

  // Investigating noise ("?") — ignores active laser caution when lured!
  if (guard.alertTurns > 0 && guard.alertTarget !== null) {
    const target = guard.alertTarget;
    if (sameCoord(guard.pos, target)) {
      return {
        ...guard,
        dir: rotateClockwise(guard.dir),
        alertTurns: 0,
        alertTarget: null,
      };
    }
    const { nextPos, nextDir } = stepToward(tiles, guard.pos, target, false, lasersActive);
    const remaining = guard.alertTurns - 1;
    const reached = sameCoord(nextPos, target);
    return {
      ...guard,
      pos: nextPos,
      dir: nextDir,
      alertTurns: reached || remaining <= 0 ? 0 : remaining,
      alertTarget: reached || remaining <= 0 ? null : target,
    };
  }

  // Sentry swivel guard rotates 90° CW on its brass pedestal
  if (guard.kind === 'sentry') {
    if (!sameCoord(guard.pos, guard.route[0] ?? guard.pos)) {
      const home = guard.route[0] ?? guard.pos;
      const { nextPos, nextDir } = stepToward(tiles, guard.pos, home, true, lasersActive);
      return {
        ...guard,
        pos: nextPos,
        dir: nextDir,
      };
    }
    return {
      ...guard,
      dir: rotateClockwise(guard.dir),
    };
  }

  // Patrol guard
  const route = guard.route;
  if (route.length <= 1) {
    return {
      ...guard,
      dir: rotateClockwise(guard.dir),
    };
  }

  const currentWaypoint = route[guard.routeIdx] ?? guard.pos;
  // If guard was lured off-route earlier, walk back toward current waypoint first
  if (!sameCoord(guard.pos, currentWaypoint)) {
    const { nextPos, nextDir } = stepToward(tiles, guard.pos, currentWaypoint, true, lasersActive);
    return {
      ...guard,
      pos: nextPos,
      dir: nextDir,
    };
  }

  let nextIdx = guard.routeIdx + guard.routeStep;
  let nextStep: 1 | -1 = guard.routeStep;
  if (nextIdx >= route.length) {
    nextStep = -1;
    nextIdx = route.length - 2;
  } else if (nextIdx < 0) {
    nextStep = 1;
    nextIdx = 1;
  }

  const nextTarget = route[nextIdx] ?? guard.pos;
  const nextTile = getTile(tiles, nextTarget);
  if (nextTile === 'pillar' || (lasersActive && nextTile === 'laser')) {
    // Bounce back if blocked by pillar or active laser
    const revStep: 1 | -1 = nextStep === 1 ? -1 : 1;
    const revIdx = Math.max(0, Math.min(route.length - 1, guard.routeIdx + revStep));
    const revTarget = route[revIdx] ?? guard.pos;
    const revTile = getTile(tiles, revTarget);
    if (sameCoord(revTarget, guard.pos) || revTile === 'pillar' || (lasersActive && revTile === 'laser')) {
      return {
        ...guard,
        dir: rotateClockwise(rotateClockwise(guard.dir)),
        routeStep: revStep,
      };
    }
    return {
      ...guard,
      pos: revTarget,
      dir: directionBetween(guard.pos, revTarget),
      routeIdx: revIdx,
      routeStep: revStep,
    };
  }

  return {
    ...guard,
    pos: nextTarget,
    dir: directionBetween(guard.pos, nextTarget),
    routeIdx: nextIdx,
    routeStep: nextStep,
  };
}

/**
 * Preview every guard's exact next clockwork move/rotation if no new noise is made this turn.
 * Powers the board's crisp *Into the Breach*-style floor telegraphs!
 */
export function previewGuardIntents(
  tiles: readonly (readonly TileKind[])[],
  state: HeistState
): readonly GuardIntent[] {
  return state.guards.map((g) => {
    if (g.stunTurns > 0) {
      return {
        guardId: g.id,
        nextPos: g.pos,
        nextDir: g.dir,
        willRotateInPlace: false,
        isInvestigating: false,
        isStunned: true,
      };
    }
    const stepped = computeSingleGuardStep(tiles, g, state.lasersActive);
    return {
      guardId: g.id,
      nextPos: stepped.pos,
      nextDir: stepped.dir,
      willRotateInPlace: sameCoord(stepped.pos, g.pos) && stepped.dir !== g.dir,
      isInvestigating: g.alertTurns > 0 && g.alertTarget !== null,
      isStunned: false,
    };
  });
}

export function getValidMoves(
  tiles: readonly (readonly TileKind[])[],
  state: HeistState
): readonly Direction[] {
  if (state.status !== 'playing') return [];
  const valid: Direction[] = [];
  for (const d of DIRECTIONS) {
    const [dr, dc] = dirDelta(d);
    const nr = state.catPos[0] + dr;
    const nc = state.catPos[1] + dc;
    if (!inBounds(nr, nc)) continue;
    if ((tiles[nr]?.[nc] ?? 'pillar') === 'pillar') continue;
    valid.push(d);
  }
  return valid;
}

export function getValidYarnTargets(
  tiles: readonly (readonly TileKind[])[],
  state: HeistState
): readonly Coord[] {
  if (state.status !== 'playing' || state.yarnRemaining <= 0) return [];
  const targets: Coord[] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const cand: Coord = [r, c];
      const dist = manhattan(state.catPos, cand);
      if (dist < 1 || dist > 3) continue;
      if (getTile(tiles, cand) === 'pillar') continue;
      targets.push(cand);
    }
  }
  return targets;
}

/**
 * Pure 1-turn clockwork heist simulation.
 */
export function stepHeist(
  level: Pick<
    HeistWingSeed,
    'exit' | 'relic' | 'anchovy' | 'vases'
  > & { readonly tiles: readonly (readonly TileKind[])[] },
  state: HeistState,
  action: PlayerAction
): HeistState {
  if (state.status !== 'playing') return state;

  const prevCatPos = state.catPos;
  let nextCatPos = state.catPos;
  let nextCatDir = state.catDir;
  let hasRelic = state.hasRelic;
  let hasAnchovy = state.hasAnchovy;
  let yarnRemaining = state.yarnRemaining;
  let yarnPos: Coord | null = null;
  const smashedVases = [...state.smashedVases];
  let lasersActive = state.lasersActive;
  let noisePos: Coord | null = null;
  let noiseMadeCount = state.noiseMadeCount;
  let guardsEverAlerted = state.guardsEverAlerted;
  let bonksCount = state.bonksCount;
  let beat: HeistBeat = 'step';

  // 1. Execute Lupaw's action
  if (action.kind === 'move') {
    const [dr, dc] = dirDelta(action.dir);
    const nr = state.catPos[0] + dr;
    const nc = state.catPos[1] + dc;
    if (!inBounds(nr, nc) || getTile(level.tiles, [nr, nc]) === 'pillar') {
      return state;
    }
    nextCatPos = [nr, nc];
    nextCatDir = action.dir;
    beat = 'step';

    const steppedTile = getTile(level.tiles, nextCatPos);
    if (steppedTile === 'plate') {
      lasersActive = !lasersActive;
      beat = 'plate';
    }

    // Check intact Ming vase on stepped tile
    const vaseIdx = level.vases.findIndex(
      (v, idx) => !smashedVases[idx] && sameCoord(v, nextCatPos)
    );
    if (vaseIdx >= 0) {
      smashedVases[vaseIdx] = true;
      noisePos = nextCatPos;
      noiseMadeCount += 1;
      beat = 'vase';
    }

    // Check active laser zap immediately on cat entry
    if (steppedTile === 'laser' && lasersActive) {
      return {
        ...state,
        turn: state.turn + 1,
        catPos: nextCatPos,
        catDir: nextCatDir,
        smashedVases,
        lasersActive,
        noisePos,
        noiseMadeCount,
        status: 'busted',
        bustedReason: 'laser',
        beats: [...state.beats, 'busted'],
        actionLog: [...state.actionLog, action],
      };
    }

    // Collect Anchovy / Relic
    if (!hasAnchovy && sameCoord(nextCatPos, level.anchovy)) {
      hasAnchovy = true;
      beat = 'anchovy';
    }
    if (!hasRelic && sameCoord(nextCatPos, level.relic)) {
      hasRelic = true;
      beat = 'relic';
    }

    // Instant heroic rope escape if carrying the Daily Relic and reaching the Skylight Rope!
    if (hasRelic && sameCoord(nextCatPos, level.exit)) {
      return {
        ...state,
        turn: state.turn + 1,
        catPos: nextCatPos,
        catDir: nextCatDir,
        hasRelic,
        hasAnchovy,
        yarnRemaining,
        yarnPos: null,
        smashedVases,
        lasersActive,
        noisePos,
        noiseMadeCount,
        status: 'escaped',
        beats: [...state.beats, 'escape'],
        actionLog: [...state.actionLog, action],
      };
    }
  } else if (action.kind === 'wait') {
    beat = 'wait';
  } else if (action.kind === 'yarn') {
    if (
      yarnRemaining <= 0 ||
      !inBounds(action.target[0], action.target[1]) ||
      getTile(level.tiles, action.target) === 'pillar' ||
      manhattan(state.catPos, action.target) < 1 ||
      manhattan(state.catPos, action.target) > 3
    ) {
      return state;
    }
    yarnRemaining -= 1;
    yarnPos = action.target;
    noisePos = action.target;
    noiseMadeCount += 1;
    nextCatDir = directionBetween(state.catPos, action.target);
    beat = 'yarn';
  }

  // 2. Propagate noise lure (radius <= 3) to non-stunned guards
  const guardsWithAlerts = state.guards.map((g) => {
    if (noisePos !== null && g.stunTurns === 0 && manhattan(g.pos, noisePos) <= 3) {
      guardsEverAlerted = true;
      return {
        ...g,
        alertTarget: noisePos,
        alertTurns: 2,
      };
    }
    return g;
  });

  // 3. Advance all guards simultaneously
  const proposedGuards = guardsWithAlerts.map((g) =>
    computeSingleGuardStep(level.tiles, g, lasersActive)
  );

  // Detect head-on guard collisions (same destination OR swapped tiles) -> BONK!
  const bonkedIds = new Set<string>();
  for (let i = 0; i < proposedGuards.length; i++) {
    for (let j = i + 1; j < proposedGuards.length; j++) {
      const gi = proposedGuards[i]!;
      const gj = proposedGuards[j]!;
      const prevI = guardsWithAlerts[i]!;
      const prevJ = guardsWithAlerts[j]!;
      const sameTile = sameCoord(gi.pos, gj.pos);
      const swapped = sameCoord(gi.pos, prevJ.pos) && sameCoord(gj.pos, prevI.pos);
      if (sameTile || swapped) {
        bonkedIds.add(gi.id);
        bonkedIds.add(gj.id);
      }
    }
  }

  let resolvedGuards: GuardRuntime[] = proposedGuards.map((g, idx) => {
    const prev = guardsWithAlerts[idx]!;
    if (bonkedIds.has(g.id)) {
      return {
        ...prev,
        stunTurns: 3,
        alertTurns: 0,
        alertTarget: null,
      };
    }
    return g;
  });

  if (bonkedIds.size > 0) {
    bonksCount += 1;
    beat = 'bonk';
  }

  // Check if any moving guard stepped onto a Brass Pressure Plate
  for (let i = 0; i < resolvedGuards.length; i++) {
    const g = resolvedGuards[i]!;
    const prev = guardsWithAlerts[i]!;
    if (!sameCoord(g.pos, prev.pos) && getTile(level.tiles, g.pos) === 'plate') {
      lasersActive = !lasersActive;
    }
  }

  // Check if any non-stunned guard is now standing on an active Laser Gate -> Zap stun!
  resolvedGuards = resolvedGuards.map((g) => {
    if (g.stunTurns === 0 && lasersActive && getTile(level.tiles, g.pos) === 'laser') {
      bonksCount += 1;
      beat = 'bonk';
      return {
        ...g,
        stunTurns: 3,
        alertTurns: 0,
        alertTarget: null,
      };
    }
    return g;
  });

  // 4. Detection Check (Laser on cat, Guard step/swap with cat, or Guard Flashlight Cone)
  let bustedReason: BustedReason | undefined;
  let bustedByGuardId: string | undefined;

  if (lasersActive && getTile(level.tiles, nextCatPos) === 'laser') {
    bustedReason = 'laser';
  }

  if (!bustedReason) {
    for (let i = 0; i < resolvedGuards.length; i++) {
      const g = resolvedGuards[i]!;
      const prevG = guardsWithAlerts[i]!;
      if (g.stunTurns > 0) continue;
      const directOverlap = sameCoord(g.pos, nextCatPos);
      const headOnSwap = sameCoord(g.pos, prevCatPos) && sameCoord(prevG.pos, nextCatPos);
      if (directOverlap || headOnSwap) {
        bustedReason = 'guard';
        bustedByGuardId = g.id;
        break;
      }
    }
  }

  if (!bustedReason && getTile(level.tiles, nextCatPos) !== 'hideout') {
    for (const g of resolvedGuards) {
      if (g.stunTurns > 0) continue;
      const cone = getGuardFlashlightCells(level.tiles, g);
      if (cone.some((c) => sameCoord(c, nextCatPos))) {
        bustedReason = 'flashlight';
        bustedByGuardId = g.id;
        break;
      }
    }
  }

  const nextStatus = bustedReason ? 'busted' : 'playing';
  const recordedBeat: HeistBeat = bustedReason ? 'busted' : beat;

  return {
    turn: state.turn + 1,
    catPos: nextCatPos,
    catDir: nextCatDir,
    hasRelic,
    hasAnchovy,
    yarnRemaining,
    yarnPos,
    smashedVases,
    lasersActive,
    guards: resolvedGuards,
    noisePos,
    noiseMadeCount,
    guardsEverAlerted,
    bonksCount,
    status: nextStatus,
    bustedReason,
    bustedByGuardId,
    beats: [...state.beats, recordedBeat],
    actionLog: [...state.actionLog, action],
  };
}

export function replayActions(
  level: Pick<HeistWingSeed, 'start' | 'exit' | 'relic' | 'anchovy' | 'vases' | 'lasersInitiallyActive' | 'guards'> & {
    readonly tiles: readonly (readonly TileKind[])[];
  },
  actions: readonly PlayerAction[]
): HeistState {
  let state = createInitialState(level);
  for (const act of actions) {
    if (state.status !== 'playing') break;
    state = stepHeist(level, state, act);
  }
  return state;
}

function serializeSearchState(s: HeistState, includeQuietBit = false): string {
  const vasesBits = s.smashedVases.map((v) => (v ? '1' : '0')).join('');
  const guardsKey = s.guards
    .map(
      (g) =>
        `${g.pos[0]}${g.pos[1]}${g.dir}${g.routeIdx}${g.routeStep > 0 ? '+' : '-'}${g.alertTurns}${
          g.alertTarget ? `${g.alertTarget[0]}${g.alertTarget[1]}` : 'x'
        }${g.stunTurns}`
    )
    .join('|');
  const quiet = includeQuietBit ? `:${s.noiseMadeCount === 0 && !s.guardsEverAlerted ? 1 : 0}` : '';
  return `${s.catPos[0]},${s.catPos[1]}:${s.hasRelic ? 1 : 0}:${s.yarnRemaining}:${
    s.lasersActive ? 1 : 0
  }:${vasesBits}:${guardsKey}${quiet}`;
}

export type SolverReport = {
  readonly solvable: boolean;
  readonly par: number;
  readonly ghostPar?: number | undefined;
  readonly anchovySolvable: boolean;
  readonly solution: readonly PlayerAction[];
};

/**
 * Exact Breadth-First Search (BFS) solver over the full clockwork heist state space.
 * Computes optimal shortest turn count (PAR), sample winning action sequence,
 * Ghost solvability (0 noise & 0 alerts), and Bonus Anchovy solvability!
 */
export function solveHeistSeed(
  seed: HeistWingSeed,
  maxTurns = 22,
  maxVisited = 35_000
): SolverReport {
  const tiles = parseLayout(seed.layout);
  const levelLike = { ...seed, tiles };
  const initial = createInitialState(seed);

  // Verify start tile isn't already spotted before Turn 1
  const initCones = getAllFlashlightCells(tiles, initial.guards);
  if (
    getTile(tiles, initial.catPos) === 'pillar' ||
    getTile(tiles, seed.relic) === 'pillar' ||
    getTile(tiles, seed.exit) === 'pillar' ||
    initial.guards.some((g) => sameCoord(g.pos, initial.catPos)) ||
    (getTile(tiles, initial.catPos) !== 'hideout' && initCones.has(coordKey(initial.catPos)))
  ) {
    return { solvable: false, par: 0, anchovySolvable: false, solution: [] };
  }

  type QueueNode = {
    readonly state: HeistState;
  };

  const visited = new Set<string>([serializeSearchState(initial, true)]);
  const queue: QueueNode[] = [{ state: initial }];
  let head = 0;

  let bestSolution: readonly PlayerAction[] | null = null;
  let bestPar = 0;
  let ghostPar: number | undefined;
  let anchovySolvable = false;

  while (head < queue.length && visited.size < maxVisited) {
    const node = queue[head++]!;
    const cur = node.state;
    if (cur.turn >= maxTurns) continue;

    // Stop expanding deeper once we have found optimal PAR, ghostPar, and anchovy check within +4 turns
    if (
      bestSolution !== null &&
      ghostPar !== undefined &&
      anchovySolvable &&
      cur.turn > bestPar + 2
    ) {
      break;
    }
    if (bestSolution !== null && cur.turn > bestPar + 4) {
      break;
    }

    const candidateActions: PlayerAction[] = [];
    for (const d of getValidMoves(tiles, cur)) {
      candidateActions.push({ kind: 'move', dir: d });
    }
    candidateActions.push({ kind: 'wait' });

    // Prune yarn targets in BFS to strategic tiles within 3 tiles of any guard (keeps branching fast & smart!)
    if (cur.yarnRemaining > 0) {
      const yarnCandidates = getValidYarnTargets(tiles, cur).filter((t) =>
        cur.guards.some((g) => g.stunTurns === 0 && manhattan(g.pos, t) <= 3)
      );
      for (const target of yarnCandidates) {
        candidateActions.push({ kind: 'yarn', target });
      }
    }

    for (const act of candidateActions) {
      const next = stepHeist(levelLike, cur, act);
      if (next.status === 'busted') continue;

      if (next.status === 'escaped') {
        if (bestSolution === null) {
          bestSolution = next.actionLog;
          bestPar = next.turn;
        }
        if (
          ghostPar === undefined &&
          next.noiseMadeCount === 0 &&
          !next.guardsEverAlerted
        ) {
          ghostPar = next.turn;
        }
        if (next.hasAnchovy) {
          anchovySolvable = true;
        }
        continue;
      }

      const key = `${serializeSearchState(next, true)}:${next.hasAnchovy ? 1 : 0}`;
      if (!visited.has(key)) {
        visited.add(key);
        queue.push({ state: next });
      }
    }
  }

  if (!bestSolution) {
    return { solvable: false, par: 0, anchovySolvable: false, solution: [] };
  }

  return {
    solvable: true,
    par: bestPar,
    ghostPar,
    anchovySolvable,
    solution: bestSolution,
  };
}

/**
 * Live Cat's Instinct Hint: runs a fast BFS directly from the player's current live state
 * to recommend an optimal winning next action (even after custom distractions or detours!).
 */
export function getLiveHintAction(
  level: HeistLevel,
  currentState: HeistState,
  maxLookahead = 18
): PlayerAction | null {
  if (currentState.status !== 'playing') return null;

  const baseState: HeistState = {
    ...currentState,
    actionLog: [],
  };

  const visited = new Set<string>([serializeSearchState(baseState)]);
  const queue: HeistState[] = [baseState];
  let head = 0;

  while (head < queue.length && visited.size < 12_000) {
    const cur = queue[head++]!;
    if (cur.turn - currentState.turn >= maxLookahead) continue;

    const actions: PlayerAction[] = [];
    for (const d of getValidMoves(level.tiles, cur)) {
      actions.push({ kind: 'move', dir: d });
    }
    actions.push({ kind: 'wait' });
    if (cur.yarnRemaining > 0) {
      for (const target of getValidYarnTargets(level.tiles, cur)) {
        if (cur.guards.some((g) => g.stunTurns === 0 && manhattan(g.pos, target) <= 3)) {
          actions.push({ kind: 'yarn', target });
        }
      }
    }

    for (const act of actions) {
      const next = stepHeist(level, cur, act);
      if (next.status === 'busted') continue;
      if (next.status === 'escaped') {
        return next.actionLog[0] ?? act;
      }
      const key = serializeSearchState(next);
      if (!visited.has(key)) {
        visited.add(key);
        queue.push(next);
      }
    }
  }

  return null;
}

export function buildLevelFromSeed(
  seed: HeistWingSeed,
  dateKey: string,
  heistNumber: number,
  mode: 'daily' | 'vault'
): HeistLevel {
  const tiles = parseLayout(seed.layout);
  const report = solveHeistSeed(seed, 22, 30_000);
  const par = report.solvable ? report.par : 9;
  return {
    id: seed.id,
    dateKey,
    heistNumber,
    mode,
    wingName: seed.wingName,
    relicName: seed.relicName,
    relicIcon: seed.relicIcon,
    curatorNote: seed.curatorNote,
    tiles,
    start: seed.start,
    exit: seed.exit,
    relic: seed.relic,
    anchovy: seed.anchovy,
    vases: seed.vases,
    lasersInitiallyActive: seed.lasersInitiallyActive,
    guards: seed.guards,
    par,
    ghostPar: report.ghostPar,
    sampleSolution: report.solution,
  };
}

export function computeBadges(state: HeistState, par: number): readonly BadgeId[] {
  if (state.status !== 'escaped') return [];
  const badges: BadgeId[] = [];
  if (state.noiseMadeCount === 0 && !state.guardsEverAlerted) {
    badges.push('phantom');
  }
  if (state.turn <= par) {
    badges.push('speedpaw');
  }
  if (state.hasAnchovy) {
    badges.push('gourmet');
  }
  if (state.bonksCount > 0 || state.smashedVases.some(Boolean)) {
    badges.push('trickster');
  }
  return badges;
}

export function computeRank(
  badges: readonly BadgeId[],
  turns: number,
  par: number,
  rewindsUsed: number
): HeistRank {
  if ((badges.length >= 2 || turns <= par) && rewindsUsed <= 1) {
    return 'Master Phantom';
  }
  if (turns <= par + 3 || badges.length >= 1) {
    return 'Velvet Burglar';
  }
  return 'Night Prowler';
}

export function getTodayDateKey(now: Date = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isValidDateKey(dateKey: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return false;
  return !Number.isNaN(Date.parse(`${dateKey}T00:00:00Z`));
}

export function offsetDateKey(dateKey: string, deltaDays: number): string {
  const ms = Date.parse(`${dateKey}T00:00:00Z`);
  return getTodayDateKey(new Date(ms + deltaDays * 86_400_000));
}

export function getHeistNumberForDate(dateKey: string): number {
  const epochMs = Date.parse(`${EPOCH_DATE_KEY}T00:00:00Z`);
  const targetMs = Date.parse(`${dateKey}T00:00:00Z`);
  const diffDays = Math.floor((targetMs - epochMs) / 86_400_000);
  return Math.max(1, diffDays + 1);
}

export function formatHeistNumber(num: number): string {
  return String(Math.max(1, num)).padStart(3, '0');
}

export function getRecentArchiveDates(todayDateKey: string, count = 7): readonly string[] {
  const list: string[] = [];
  for (let i = 0; i < count; i++) {
    list.push(offsetDateKey(todayDateKey, -i));
  }
  return list;
}

export function getDailyHeist(dateKey: string): HeistLevel {
  const heistNumber = getHeistNumberForDate(dateKey);
  const idx =
    (((heistNumber - 1) % CURATED_WINGS.length) + CURATED_WINGS.length) %
    CURATED_WINGS.length;
  const seed = CURATED_WINGS[idx]!;
  return buildLevelFromSeed(seed, dateKey, heistNumber, 'daily');
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const VAULT_THEMES: readonly {
  readonly wing: string;
  readonly relic: string;
  readonly icon: RelicIconKind;
  readonly note: string;
}[] = [
  {
    wing: 'East Mezzanine Vault',
    relic: 'The Emerald Collar',
    icon: 'diamond',
    note: 'A single pawprint on the brass balustrade baffled the night watch.',
  },
  {
    wing: 'Baroque Tapestry Annex',
    relic: 'The Marquise Pearl',
    icon: 'pearl',
    note: 'Two guards collided beneath the portrait of Louis XIV and blamed a draft.',
  },
  {
    wing: 'Antiquities Rotunda',
    relic: 'Gilded Scarab Brooch',
    icon: 'scarab',
    note: 'Security footage captured only the tip of a velvet tail vanishing skyward.',
  },
  {
    wing: 'Celestial Gallery',
    relic: 'Pocket Astrolabe',
    icon: 'astrolabe',
    note: 'A crimson yarn ball was recovered beside the shattered Ming ginger jar.',
  },
];

const GUARD_NAMES = ['Henri', 'Marcel', 'Gaston', 'Claude', 'Luc', 'Benoit'] as const;

/**
 * Deterministic BFS-verified procedural generator for Practice Vault mode!
 * Guarantees every generated vault is 100% solvable in 6–14 optimal turns.
 */
export function generateVaultHeist(seedKey: string, heistNumber = 1): HeistLevel {
  const rng = mulberry32(hashString(`velvet-vault:${seedKey}`));
  const theme = VAULT_THEMES[Math.floor(rng() * VAULT_THEMES.length)] ?? VAULT_THEMES[0]!;

  for (let attempt = 0; attempt < 45; attempt++) {
    const gridChars: string[][] = Array.from({ length: GRID_SIZE }, () =>
      Array.from({ length: GRID_SIZE }, () => '.')
    );

    const start: Coord = [5, rng() < 0.5 ? 0 : 5];
    const exit: Coord = [0, start[1] === 0 ? 5 : 0];
    const relic: Coord = [1 + Math.floor(rng() * 3), 1 + Math.floor(rng() * 4)];
    let anchovy: Coord = [Math.floor(rng() * 5), Math.floor(rng() * 6)];
    if (sameCoord(anchovy, start) || sameCoord(anchovy, exit) || sameCoord(anchovy, relic)) {
      anchovy = [0, start[1]];
    }

    const reserved = new Set<string>([
      coordKey(start),
      coordKey(exit),
      coordKey(relic),
      coordKey(anchovy),
    ]);

    // Place 4–5 pillars & 1–2 velvet hideouts
    let pillarsPlaced = 0;
    for (let tries = 0; tries < 24 && pillarsPlaced < 4; tries++) {
      const r = 1 + Math.floor(rng() * 4);
      const c = 1 + Math.floor(rng() * 4);
      const k = coordKey([r, c]);
      if (!reserved.has(k)) {
        gridChars[r]![c] = '#';
        reserved.add(k);
        pillarsPlaced++;
      }
    }

    for (let tries = 0; tries < 14; tries++) {
      const r = 1 + Math.floor(rng() * 4);
      const c = Math.floor(rng() * 6);
      const k = coordKey([r, c]);
      if (!reserved.has(k)) {
        gridChars[r]![c] = 'H';
        reserved.add(k);
        break;
      }
    }

    // Place 1 Ming vase
    const vases: Coord[] = [];
    for (let tries = 0; tries < 14; tries++) {
      const r = 2 + Math.floor(rng() * 3);
      const c = 1 + Math.floor(rng() * 4);
      const k = coordKey([r, c]);
      if (!reserved.has(k)) {
        vases.push([r, c]);
        reserved.add(k);
        break;
      }
    }

    // Place 2 guards (1 patrol + 1 sentry/patrol)
    const guards: GuardSpec[] = [];
    for (let gIdx = 0; gIdx < 2; gIdx++) {
      const name = GUARD_NAMES[(heistNumber + gIdx + attempt) % GUARD_NAMES.length] ?? 'Henri';
      for (let tries = 0; tries < 20; tries++) {
        const gr = 1 + Math.floor(rng() * 4);
        const gc = 1 + Math.floor(rng() * 4);
        if (gridChars[gr]?.[gc] === '#' || manhattan([gr, gc], start) <= 2) continue;
        if (guards.some((other) => sameCoord(other.start, [gr, gc]))) continue;

        if (gIdx === 1 && rng() < 0.55) {
          guards.push({
            id: `vg-${gIdx}`,
            name,
            kind: 'sentry',
            start: [gr, gc],
            initialDir: DIRECTIONS[Math.floor(rng() * 4)] ?? 'S',
            route: [[gr, gc]],
          });
          break;
        } else {
          // Horizontal or vertical 3-tile patrol
          const horiz = rng() < 0.5;
          const route: Coord[] = [[gr, gc]];
          for (let step = 1; step <= 2; step++) {
            const nr = horiz ? gr : gr + step;
            const nc = horiz ? gc + step : gc;
            if (!inBounds(nr, nc) || gridChars[nr]?.[nc] === '#') break;
            route.push([nr, nc]);
          }
          if (route.length >= 2) {
            guards.push({
              id: `vg-${gIdx}`,
              name,
              kind: 'patrol',
              start: [gr, gc],
              initialDir: horiz ? 'E' : 'S',
              route,
            });
            break;
          }
        }
      }
    }

    if (guards.length < 2) continue;

    const candidateSeed: HeistWingSeed = {
      id: `vault-${seedKey}`,
      wingName: theme.wing,
      relicName: theme.relic,
      relicIcon: theme.icon,
      curatorNote: theme.note,
      layout: gridChars.map((row) => row.join('')),
      start,
      exit,
      relic,
      anchovy,
      vases,
      lasersInitiallyActive: false,
      guards,
    };

    const solved = solveHeistSeed(candidateSeed, 16, 15_000);
    if (solved.solvable && solved.par >= 7 && solved.par <= 14) {
      return {
        ...candidateSeed,
        dateKey: seedKey,
        heistNumber,
        mode: 'vault',
        tiles: parseLayout(candidateSeed.layout),
        par: solved.par,
        ghostPar: solved.ghostPar,
        sampleSolution: solved.solution,
      };
    }
  }

  const fallback = CURATED_WINGS[hashString(seedKey) % CURATED_WINGS.length]!;
  return buildLevelFromSeed(fallback, seedKey, heistNumber, 'vault');
}

const BEAT_GLYPH: Readonly<Record<HeistBeat, string>> = {
  step: '🐾',
  wait: '⏳',
  yarn: '🧶',
  vase: '🏺',
  plate: '⚙️',
  bonk: '💫',
  anchovy: '🐟',
  relic: '💎',
  escape: '🪢',
  busted: '🚨',
};

const BADGE_GLYPH: Readonly<Record<BadgeId, string>> = {
  phantom: '👻 Phantom',
  speedpaw: '⚡ Speedpaw',
  gourmet: '🐟 Gourmet',
  trickster: '💥 Trickster',
};

/**
 * Formats a charismatic, spoiler-free Thief's Calling Card for Reddit comments!
 * Shows the story of the player's heist (stealth vs vase-smash vs guard-bonk!)
 * without revealing coordinates or directions.
 */
export function formatCallingCard(params: {
  readonly level: HeistLevel;
  readonly thiefNumber: number;
  readonly turns: number;
  readonly rewindsUsed: number;
  readonly badges: readonly BadgeId[];
  readonly rank: HeistRank;
  readonly beats: readonly HeistBeat[];
  readonly streak: number;
}): string {
  const { level, thiefNumber, turns, rewindsUsed, badges, rank, beats, streak } = params;
  const hNum = formatHeistNumber(level.heistNumber);
  const tSeq = String(thiefNumber).padStart(3, '0');
  const badgeLine =
    badges.length > 0 ? badges.map((b) => BADGE_GLYPH[b]).join(' · ') : rank;
  const rewindTag = rewindsUsed > 0 ? ` · ${rewindsUsed} rewind${rewindsUsed === 1 ? '' : 's'}` : '';
  const streakTag = streak >= 2 ? ` · ${streak}-night streak` : '';
  const trail = beats.map((b) => BEAT_GLYPH[b]).join('');

  return [
    `VELVET PAWS No. ${hNum} — "${level.relicName}"`,
    `Thief #${tSeq} · ${turns}/${level.par} turns${rewindTag}${streakTag}`,
    `${badgeLine}`,
    '',
    trail,
    '',
    `Stolen from ${level.wingName} (${level.dateKey})`,
  ].join('\n');
}

export function getThiefFlair(profile: Pick<ThiefProfile, 'streak' | 'phantomCount' | 'anchovyCount'>): string {
  if (profile.phantomCount >= 7 || profile.streak >= 10) {
    return `Master Phantom · ${profile.streak}d Streak`;
  }
  if (profile.anchovyCount >= 3 || profile.streak >= 4) {
    return `Connoisseur Burglar · ${profile.streak}d Streak`;
  }
  if (profile.phantomCount >= 1) {
    return `Velvet Ghost · Night Watch Wanted`;
  }
  return `Gentleman Cat Thief · Velvet Paws`;
}
