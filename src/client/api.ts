import { context } from '@devvit/web/client';
import {
  computeBadges,
  computeRank,
  formatCallingCard,
  getDailyHeist,
  getRecentArchiveDates,
  getThiefFlair,
  getTodayDateKey,
  isValidDateKey,
  offsetDateKey,
  replayActions,
} from '../shared/engine';
import type {
  ArchiveHeistSummary,
  CommunityHeistStats,
  CompleteRequest,
  CompleteResponse,
  FlairResponse,
  HeistLevel,
  InitResponse,
  LeaderboardEntry,
  SavedHeistRun,
  ShareRequest,
  ShareResponse,
  ThiefProfile,
} from '../shared/types';

const PROFILE_KEY = 'velvet-paws:standalone:profile:v1';
const RUNS_PREFIX = 'velvet-paws:standalone:run:v1:';

export function getSafeUsername(): string {
  try {
    const u = context?.username;
    if (typeof u === 'string' && u.trim().length > 0) {
      return u.trim();
    }
  } catch {
    // Standalone browser preview outside Devvit iframe
  }
  return 'GentlemanLupaw';
}

function readLocalProfile(username: string): ThiefProfile {
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ThiefProfile;
      if (parsed && typeof parsed.streak === 'number') {
        return { ...parsed, username };
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return {
    username,
    streak: 0,
    bestStreak: 0,
    totalHeists: 0,
    phantomCount: 0,
    anchovyCount: 0,
  };
}

function writeLocalProfile(profile: ThiefProfile): void {
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage write errors
  }
}

function readLocalRun(dateKey: string): SavedHeistRun | undefined {
  try {
    const raw = window.localStorage.getItem(`${RUNS_PREFIX}${dateKey}`);
    if (!raw) return undefined;
    return JSON.parse(raw) as SavedHeistRun;
  } catch {
    return undefined;
  }
}

function writeLocalRun(dateKey: string, run: SavedHeistRun): void {
  try {
    window.localStorage.setItem(`${RUNS_PREFIX}${dateKey}`, JSON.stringify(run));
  } catch {
    // Ignore storage write errors
  }
}

function hashDateSeed(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function bucketForTurns(turns: number, par: number): string {
  const diff = turns - par;
  if (diff <= 0) return '<=PAR';
  if (diff === 1) return 'PAR+1';
  if (diff === 2) return 'PAR+2';
  return 'PAR+3+';
}

function buildStandaloneCommunity(
  level: HeistLevel,
  localRun: SavedHeistRun | undefined
): CommunityHeistStats {
  const seed = hashDateSeed(level.dateKey);
  const b0 = 14 + (seed % 9);
  const b1 = 17 + ((seed >> 3) % 10);
  const b2 = 8 + ((seed >> 6) % 6);
  const b3 = 4 + ((seed >> 9) % 5);

  const histogram: Record<string, number> = {
    '<=PAR': b0,
    'PAR+1': b1,
    'PAR+2': b2,
    'PAR+3+': b3,
  };

  let totalEscapes = b0 + b1 + b2 + b3;
  let phantomCount = Math.round(totalEscapes * 0.34);
  let gourmetCount = Math.round(totalEscapes * 0.42);
  let tricksterCount = Math.round(totalEscapes * 0.29);
  let weightedTurns =
    b0 * level.par + b1 * (level.par + 1) + b2 * (level.par + 2) + b3 * (level.par + 4);

  if (localRun) {
    const bucket = bucketForTurns(localRun.turns, level.par);
    histogram[bucket] = (histogram[bucket] ?? 0) + 1;
    totalEscapes += 1;
    weightedTurns += localRun.turns;
    if (localRun.badges.includes('phantom')) phantomCount += 1;
    if (localRun.badges.includes('gourmet')) gourmetCount += 1;
    if (localRun.badges.includes('trickster')) tricksterCount += 1;
  }

  return {
    totalEscapes,
    phantomCount,
    gourmetCount,
    tricksterCount,
    averageTurns: Number((weightedTurns / Math.max(1, totalEscapes)).toFixed(1)),
    histogram,
  };
}

function buildStandaloneLeaderboard(
  level: HeistLevel,
  username: string,
  localRun: SavedHeistRun | undefined
): readonly LeaderboardEntry[] {
  const base: LeaderboardEntry[] = [
    {
      username: 'DuchessMittens',
      thiefNumber: 7,
      turns: level.par,
      badges: ['phantom', 'speedpaw', 'gourmet'],
      rank: 'Master Phantom',
    },
    {
      username: 'MonsieurPaws',
      thiefNumber: 19,
      turns: level.par,
      badges: ['speedpaw', 'trickster'],
      rank: 'Master Phantom',
    },
    {
      username: 'BaronVonWhiskers',
      thiefNumber: 28,
      turns: level.par + 1,
      badges: ['phantom', 'gourmet'],
      rank: 'Master Phantom',
    },
    {
      username: 'VelvetTail_99',
      thiefNumber: 35,
      turns: level.par + 2,
      badges: ['trickster'],
      rank: 'Velvet Burglar',
    },
  ];

  if (localRun) {
    const filtered = base.filter((e) => e.username !== username);
    filtered.push({
      username,
      thiefNumber: localRun.thiefNumber,
      turns: localRun.turns,
      badges: localRun.badges,
      rank: localRun.rank,
    });
    filtered.sort((a, b) => a.turns - b.turns || b.badges.length - a.badges.length);
    return filtered.slice(0, 6);
  }

  return base;
}

function buildStandaloneInit(requestedDateKey?: string): InitResponse {
  const todayDateKey = getTodayDateKey();
  const activeDateKey =
    requestedDateKey && isValidDateKey(requestedDateKey) && requestedDateKey <= todayDateKey
      ? requestedDateKey
      : todayDateKey;

  const username = getSafeUsername();
  const level = getDailyHeist(activeDateKey);
  const profile = readLocalProfile(username);
  const completion = readLocalRun(activeDateKey);

  const archiveDates = getRecentArchiveDates(todayDateKey, 7);
  const archive: ArchiveHeistSummary[] = archiveDates.map((d) => {
    const h = d === activeDateKey ? level : getDailyHeist(d);
    const saved = readLocalRun(d);
    return {
      dateKey: d,
      heistNumber: h.heistNumber,
      wingName: h.wingName,
      relicName: h.relicName,
      par: h.par,
      solved: saved !== undefined,
      ...(saved !== undefined ? { turns: saved.turns, badges: saved.badges } : {}),
    };
  });

  return {
    todayDateKey,
    activeDateKey,
    level,
    archive,
    profile,
    ...(completion !== undefined ? { completion } : {}),
    community: buildStandaloneCommunity(level, completion),
    leaderboard: buildStandaloneLeaderboard(level, username, completion),
    isStandalone: true,
  };
}

async function safeJson<T>(res: Response): Promise<T | null> {
  const ct = res.headers.get('content-type') ?? '';
  if (!ct.includes('application/json')) {
    return null;
  }
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchInit(dateKey?: string): Promise<InitResponse> {
  try {
    const query = dateKey ? `?date=${encodeURIComponent(dateKey)}` : '';
    const res = await fetch(`/api/init${query}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = await safeJson<InitResponse>(res);
      if (data && data.level && typeof data.level.heistNumber === 'number') {
        return data;
      }
    }
  } catch {
    // Fallback to standalone local heist ledger
  }
  return buildStandaloneInit(dateKey);
}

export async function submitCompletion(payload: CompleteRequest): Promise<CompleteResponse> {
  try {
    const res = await fetch('/api/complete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = await safeJson<CompleteResponse>(res);
      if (data && data.ok && data.completion) {
        return data;
      }
    }
  } catch {
    // Fallback to standalone local heist ledger
  }

  // Standalone deterministic completion ledger
  const todayDateKey = getTodayDateKey();
  const level = getDailyHeist(payload.dateKey);
  const replayed = replayActions(level, payload.actions);
  const username = getSafeUsername();
  const currentProfile = readLocalProfile(username);
  const existing = readLocalRun(payload.dateKey);

  const turns = replayed.turn > 0 ? replayed.turn : payload.actions.length;
  const badges = computeBadges(replayed, level.par);
  const rank = computeRank(badges, turns, level.par, payload.rewindsUsed);

  let nextProfile = currentProfile;
  if (!existing) {
    let streak = currentProfile.streak;
    let bestStreak = currentProfile.bestStreak;
    let lastSolvedDate = currentProfile.lastSolvedDate;

    if (payload.dateKey === todayDateKey) {
      const yesterday = offsetDateKey(todayDateKey, -1);
      if (currentProfile.lastSolvedDate === todayDateKey) {
        streak = Math.max(1, currentProfile.streak);
      } else if (currentProfile.lastSolvedDate === yesterday) {
        streak = currentProfile.streak + 1;
      } else {
        streak = 1;
      }
      bestStreak = Math.max(bestStreak, streak);
      lastSolvedDate = todayDateKey;
    }

    nextProfile = {
      username,
      streak,
      bestStreak,
      totalHeists: currentProfile.totalHeists + 1,
      phantomCount: currentProfile.phantomCount + (badges.includes('phantom') ? 1 : 0),
      anchovyCount: currentProfile.anchovyCount + (badges.includes('gourmet') ? 1 : 0),
      ...(lastSolvedDate !== undefined ? { lastSolvedDate } : {}),
      ...(currentProfile.equippedFlair !== undefined
        ? { equippedFlair: currentProfile.equippedFlair }
        : {}),
    };
    writeLocalProfile(nextProfile);
  }

  const thiefNumber = existing?.thiefNumber ?? 42;
  const shareText = formatCallingCard({
    level,
    thiefNumber,
    turns,
    rewindsUsed: payload.rewindsUsed,
    badges,
    rank,
    beats: replayed.beats,
    streak: Math.max(1, nextProfile.streak),
  });

  const shouldSaveNew =
    !existing ||
    turns < existing.turns ||
    (turns === existing.turns && badges.length > existing.badges.length);

  const completion: SavedHeistRun = shouldSaveNew
    ? {
        dateKey: payload.dateKey,
        heistNumber: level.heistNumber,
        thiefNumber,
        turns,
        par: level.par,
        elapsedSec: Math.max(1, Math.round(payload.elapsedSec)),
        rewindsUsed: payload.rewindsUsed,
        hasAnchovy: replayed.hasAnchovy,
        badges,
        rank,
        beats: replayed.beats,
        actions: payload.actions,
        shareText,
        sharedToComments: existing?.sharedToComments ?? false,
        completedAt: new Date().toISOString(),
      }
    : existing;

  writeLocalRun(payload.dateKey, completion);

  return {
    ok: true,
    completion,
    profile: nextProfile,
    community: buildStandaloneCommunity(level, completion),
    leaderboard: buildStandaloneLeaderboard(level, username, completion),
  };
}

export async function shareCallingCard(payload: ShareRequest): Promise<ShareResponse> {
  try {
    const res = await fetch('/api/share', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = await safeJson<ShareResponse>(res);
      if (data && typeof data.message === 'string') {
        return data;
      }
    }
  } catch {
    // Fallback below
  }

  const existing = readLocalRun(payload.dateKey);
  if (existing) {
    writeLocalRun(payload.dateKey, { ...existing, sharedToComments: true });
  }
  return {
    ok: true,
    message: 'Standalone preview: Calling Card copied & marked as left in the Gallery Ledger!',
  };
}

export async function equipThiefFlair(): Promise<FlairResponse> {
  try {
    const res = await fetch('/api/flair', {
      method: 'POST',
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = await safeJson<FlairResponse>(res);
      if (data && typeof data.message === 'string') {
        return data;
      }
    }
  } catch {
    // Fallback below
  }

  const username = getSafeUsername();
  const profile = readLocalProfile(username);
  const flairText = getThiefFlair(profile);
  writeLocalProfile({ ...profile, equippedFlair: flairText });
  return {
    ok: true,
    flairText,
    message: `Equipped Thief Flair: "${flairText}"`,
  };
}
