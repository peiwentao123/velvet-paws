export const GRID_SIZE = 6;

export type Coord = readonly [row: number, col: number];

export type Direction = 'N' | 'E' | 'S' | 'W';

export type TileKind = 'floor' | 'pillar' | 'hideout' | 'plate' | 'laser';

export type RelicIconKind =
  | 'crown'
  | 'diamond'
  | 'chalice'
  | 'scarab'
  | 'pearl'
  | 'astrolabe'
  | 'sardine'
  | 'mask';

export type GuardKind = 'patrol' | 'sentry';

export type GuardSpec = {
  readonly id: string;
  readonly name: string;
  readonly kind: GuardKind;
  readonly start: Coord;
  readonly initialDir: Direction;
  readonly route: readonly Coord[];
};

export type HeistWingSeed = {
  readonly id: string;
  readonly wingName: string;
  readonly relicName: string;
  readonly relicIcon: RelicIconKind;
  readonly curatorNote: string;
  /** 6 rows of 6 characters: '.' floor, '#' pillar, 'H' hideout, 'P' plate, 'L' laser */
  readonly layout: readonly string[];
  readonly start: Coord;
  readonly exit: Coord;
  readonly relic: Coord;
  readonly anchovy: Coord;
  readonly vases: readonly Coord[];
  readonly lasersInitiallyActive: boolean;
  readonly guards: readonly GuardSpec[];
};

export type HeistLevel = {
  readonly id: string;
  readonly dateKey: string;
  readonly heistNumber: number;
  readonly mode: 'daily' | 'vault';
  readonly wingName: string;
  readonly relicName: string;
  readonly relicIcon: RelicIconKind;
  readonly curatorNote: string;
  readonly tiles: readonly (readonly TileKind[])[];
  readonly start: Coord;
  readonly exit: Coord;
  readonly relic: Coord;
  readonly anchovy: Coord;
  readonly vases: readonly Coord[];
  readonly lasersInitiallyActive: boolean;
  readonly guards: readonly GuardSpec[];
  readonly par: number;
  readonly ghostPar?: number | undefined;
  readonly sampleSolution: readonly PlayerAction[];
};

export type PlayerAction =
  | { readonly kind: 'move'; readonly dir: Direction }
  | { readonly kind: 'wait' }
  | { readonly kind: 'yarn'; readonly target: Coord };

export type GuardRuntime = {
  readonly id: string;
  readonly name: string;
  readonly kind: GuardKind;
  readonly pos: Coord;
  readonly dir: Direction;
  readonly route: readonly Coord[];
  readonly routeIdx: number;
  readonly routeStep: 1 | -1;
  readonly alertTarget: Coord | null;
  readonly alertTurns: number;
  readonly stunTurns: number;
};

export type HeistBeat =
  | 'step'
  | 'wait'
  | 'yarn'
  | 'vase'
  | 'plate'
  | 'bonk'
  | 'anchovy'
  | 'relic'
  | 'escape'
  | 'busted';

export type GameStatus = 'playing' | 'escaped' | 'busted';

export type BustedReason = 'guard' | 'flashlight' | 'laser';

export type HeistState = {
  readonly turn: number;
  readonly catPos: Coord;
  readonly catDir: Direction;
  readonly hasRelic: boolean;
  readonly hasAnchovy: boolean;
  readonly yarnRemaining: number;
  readonly yarnPos: Coord | null;
  readonly smashedVases: readonly boolean[];
  readonly lasersActive: boolean;
  readonly guards: readonly GuardRuntime[];
  readonly noisePos: Coord | null;
  readonly noiseMadeCount: number;
  readonly guardsEverAlerted: boolean;
  readonly bonksCount: number;
  readonly status: GameStatus;
  readonly bustedReason?: BustedReason | undefined;
  readonly bustedByGuardId?: string | undefined;
  readonly beats: readonly HeistBeat[];
  readonly actionLog: readonly PlayerAction[];
};

export type GuardIntent = {
  readonly guardId: string;
  readonly nextPos: Coord;
  readonly nextDir: Direction;
  readonly willRotateInPlace: boolean;
  readonly isInvestigating: boolean;
  readonly isStunned: boolean;
};

export type BadgeId = 'phantom' | 'speedpaw' | 'gourmet' | 'trickster';

export type BadgeInfo = {
  readonly id: BadgeId;
  readonly label: string;
  readonly subtitle: string;
};

export type HeistRank = 'Master Phantom' | 'Velvet Burglar' | 'Night Prowler';

export type ArchiveHeistSummary = {
  readonly dateKey: string;
  readonly heistNumber: number;
  readonly wingName: string;
  readonly relicName: string;
  readonly par: number;
  readonly solved: boolean;
  readonly turns?: number | undefined;
  readonly badges?: readonly BadgeId[] | undefined;
};

export type SavedHeistRun = {
  readonly dateKey: string;
  readonly heistNumber: number;
  readonly thiefNumber: number;
  readonly turns: number;
  readonly par: number;
  readonly elapsedSec: number;
  readonly rewindsUsed: number;
  readonly hasAnchovy: boolean;
  readonly badges: readonly BadgeId[];
  readonly rank: HeistRank;
  readonly beats: readonly HeistBeat[];
  readonly actions: readonly PlayerAction[];
  readonly shareText: string;
  readonly sharedToComments: boolean;
  readonly completedAt: string;
};

export type ThiefProfile = {
  readonly username: string;
  readonly streak: number;
  readonly bestStreak: number;
  readonly totalHeists: number;
  readonly phantomCount: number;
  readonly anchovyCount: number;
  readonly lastSolvedDate?: string | undefined;
  readonly equippedFlair?: string | undefined;
};

export type CommunityHeistStats = {
  readonly totalEscapes: number;
  readonly phantomCount: number;
  readonly gourmetCount: number;
  readonly tricksterCount: number;
  readonly averageTurns: number;
  readonly histogram: Readonly<Record<string, number>>;
};

export type LeaderboardEntry = {
  readonly username: string;
  readonly thiefNumber: number;
  readonly turns: number;
  readonly badges: readonly BadgeId[];
  readonly rank: HeistRank;
};

export type InitResponse = {
  readonly todayDateKey: string;
  readonly activeDateKey: string;
  readonly level: HeistLevel;
  readonly archive: readonly ArchiveHeistSummary[];
  readonly profile: ThiefProfile;
  readonly completion?: SavedHeistRun | undefined;
  readonly community: CommunityHeistStats;
  readonly leaderboard: readonly LeaderboardEntry[];
  readonly isStandalone?: boolean | undefined;
};

export type CompleteRequest = {
  readonly dateKey: string;
  readonly actions: readonly PlayerAction[];
  readonly elapsedSec: number;
  readonly rewindsUsed: number;
};

export type CompleteResponse = {
  readonly ok: true;
  readonly completion: SavedHeistRun;
  readonly profile: ThiefProfile;
  readonly community: CommunityHeistStats;
  readonly leaderboard: readonly LeaderboardEntry[];
};

export type ShareRequest = {
  readonly dateKey: string;
};

export type ShareResponse = {
  readonly ok: boolean;
  readonly alreadyShared?: boolean | undefined;
  readonly message: string;
};

export type FlairResponse = {
  readonly ok: boolean;
  readonly flairText?: string | undefined;
  readonly message: string;
};

export const BADGE_CATALOG: Readonly<Record<BadgeId, BadgeInfo>> = {
  phantom: {
    id: 'phantom',
    label: 'Phantom',
    subtitle: 'Zero noise & zero guards alerted',
  },
  speedpaw: {
    id: 'speedpaw',
    label: 'Speedpaw',
    subtitle: 'Escaped at or under PAR turns',
  },
  gourmet: {
    id: 'gourmet',
    label: 'Gourmet',
    subtitle: 'Snatched the bonus Golden Anchovy',
  },
  trickster: {
    id: 'trickster',
    label: 'Trickster',
    subtitle: 'Smashed a vase or bonked guards',
  },
};
