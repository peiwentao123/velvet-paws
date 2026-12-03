import { redis } from '@devvit/web/server';
import type {
  BadgeId,
  CommunityHeistStats,
  HeistRank,
  LeaderboardEntry,
  SavedHeistRun,
  ThiefProfile,
} from '../../shared/types';

function heistSeqKey(dateKey: string): string {
  return `heist:seq:${dateKey}`;
}

function heistStatsKey(dateKey: string): string {
  return `heist:stats:${dateKey}`;
}

function heistHistKey(dateKey: string): string {
  return `heist:hist:${dateKey}`;
}

function heistLbKey(dateKey: string): string {
  return `heist:lb:${dateKey}`;
}

function heistLbMetaKey(dateKey: string): string {
  return `heist:lbmeta:${dateKey}`;
}

function thiefProfileKey(username: string): string {
  return `thief:${username}:profile`;
}

function thiefHeistKey(username: string, dateKey: string): string {
  return `thief:${username}:heist:${dateKey}`;
}

function postDateKey(postId: string): string {
  return `post:${postId}:date`;
}

export function toTurnBucket(turns: number, par: number): string {
  const diff = Math.round(turns) - Math.round(par);
  if (diff <= 0) return '<=par';
  if (diff === 1) return 'par+1';
  if (diff === 2) return 'par+2';
  return 'par+3+';
}

export function toLeaderboardScore(
  turns: number,
  badges: readonly BadgeId[],
  rewindsUsed: number
): number {
  const safeTurns = Math.max(1, Math.round(turns));
  const safeRewinds = Math.min(99, Math.max(0, Math.round(rewindsUsed)));
  return safeTurns * 10_000 - badges.length * 100 + safeRewinds;
}

function parseSafeInt(raw: string | undefined, fallback = 0): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function isBadgeId(value: unknown): value is BadgeId {
  return (
    value === 'phantom' ||
    value === 'speedpaw' ||
    value === 'gourmet' ||
    value === 'trickster'
  );
}

function isHeistRank(value: unknown): value is HeistRank {
  return (
    value === 'Master Phantom' ||
    value === 'Velvet Burglar' ||
    value === 'Night Prowler'
  );
}

export async function getPostPinnedDate(postId: string): Promise<string | undefined> {
  const raw = await redis.get(postDateKey(postId));
  return raw && raw.length > 0 ? raw : undefined;
}

export async function setPostPinnedDate(postId: string, dateKey: string): Promise<void> {
  await redis.set(postDateKey(postId), dateKey);
}

export async function allocateThiefNumber(dateKey: string): Promise<number> {
  return await redis.incrBy(heistSeqKey(dateKey), 1);
}

export async function getThiefProfile(username: string): Promise<ThiefProfile> {
  const hash = await redis.hGetAll(thiefProfileKey(username));
  const lastSolvedDate =
    hash.lastSolvedDate && hash.lastSolvedDate.length > 0 ? hash.lastSolvedDate : undefined;
  const equippedFlair =
    hash.equippedFlair && hash.equippedFlair.length > 0 ? hash.equippedFlair : undefined;

  return {
    username,
    streak: parseSafeInt(hash.streak, 0),
    bestStreak: parseSafeInt(hash.bestStreak, 0),
    totalHeists: parseSafeInt(hash.totalHeists, 0),
    phantomCount: parseSafeInt(hash.phantomCount, 0),
    anchovyCount: parseSafeInt(hash.anchovyCount, 0),
    ...(lastSolvedDate !== undefined ? { lastSolvedDate } : {}),
    ...(equippedFlair !== undefined ? { equippedFlair } : {}),
  };
}

export async function saveThiefProfile(profile: ThiefProfile): Promise<void> {
  const fields: Record<string, string> = {
    streak: String(Math.max(0, Math.round(profile.streak))),
    bestStreak: String(Math.max(0, Math.round(profile.bestStreak))),
    totalHeists: String(Math.max(0, Math.round(profile.totalHeists))),
    phantomCount: String(Math.max(0, Math.round(profile.phantomCount))),
    anchovyCount: String(Math.max(0, Math.round(profile.anchovyCount))),
    lastSolvedDate: profile.lastSolvedDate ?? '',
    equippedFlair: profile.equippedFlair ?? '',
  };
  await redis.hSet(thiefProfileKey(profile.username), fields);
}

export async function getSavedHeistRun(
  username: string,
  dateKey: string
): Promise<SavedHeistRun | undefined> {
  const raw = await redis.get(thiefHeistKey(username, dateKey));
  if (!raw) return undefined;
  try {
    return JSON.parse(raw) as SavedHeistRun;
  } catch {
    return undefined;
  }
}

export async function getSavedHeistRunsBatch(
  username: string,
  dateKeys: readonly string[]
): Promise<readonly (SavedHeistRun | undefined)[]> {
  if (dateKeys.length === 0) return [];
  const keys = dateKeys.map((d) => thiefHeistKey(username, d));
  const values = await redis.mGet(keys);
  return values.map((raw) => {
    if (!raw) return undefined;
    try {
      return JSON.parse(raw) as SavedHeistRun;
    } catch {
      return undefined;
    }
  });
}

export async function saveHeistRun(
  username: string,
  dateKey: string,
  run: SavedHeistRun
): Promise<void> {
  await redis.set(thiefHeistKey(username, dateKey), JSON.stringify(run));
}

export async function recordHeistStats(
  dateKey: string,
  turns: number,
  par: number,
  badges: readonly BadgeId[]
): Promise<void> {
  const statsKey = heistStatsKey(dateKey);
  const histKey = heistHistKey(dateKey);
  const bucket = toTurnBucket(turns, par);

  const ops: Promise<number>[] = [
    redis.hIncrBy(statsKey, 'totalEscapes', 1),
    redis.hIncrBy(statsKey, 'totalTurns', Math.max(1, Math.round(turns))),
    redis.hIncrBy(histKey, bucket, 1),
  ];

  if (badges.includes('phantom')) {
    ops.push(redis.hIncrBy(statsKey, 'phantomCount', 1));
  }
  if (badges.includes('gourmet')) {
    ops.push(redis.hIncrBy(statsKey, 'gourmetCount', 1));
  }
  if (badges.includes('trickster')) {
    ops.push(redis.hIncrBy(statsKey, 'tricksterCount', 1));
  }

  await Promise.all(ops);
}

export async function getCommunityHeistStats(dateKey: string): Promise<CommunityHeistStats> {
  const [statsHash, histHash] = await Promise.all([
    redis.hGetAll(heistStatsKey(dateKey)),
    redis.hGetAll(heistHistKey(dateKey)),
  ]);

  const totalEscapes = parseSafeInt(statsHash.totalEscapes, 0);
  const phantomCount = parseSafeInt(statsHash.phantomCount, 0);
  const gourmetCount = parseSafeInt(statsHash.gourmetCount, 0);
  const tricksterCount = parseSafeInt(statsHash.tricksterCount, 0);
  const totalTurns = parseSafeInt(statsHash.totalTurns, 0);
  const averageTurns =
    totalEscapes > 0 ? Math.round((totalTurns / totalEscapes) * 10) / 10 : 0;

  const histogram: Record<string, number> = {
    '<=par': 0,
    'par+1': 0,
    'par+2': 0,
    'par+3+': 0,
  };
  for (const [bucket, countStr] of Object.entries(histHash)) {
    histogram[bucket] = parseSafeInt(countStr, 0);
  }

  return {
    totalEscapes,
    phantomCount,
    gourmetCount,
    tricksterCount,
    averageTurns,
    histogram,
  };
}

export async function recordLeaderboardEntry(
  dateKey: string,
  entry: LeaderboardEntry,
  rewindsUsed: number
): Promise<void> {
  const score = toLeaderboardScore(entry.turns, entry.badges, rewindsUsed);
  await Promise.all([
    redis.zAdd(heistLbKey(dateKey), { member: entry.username, score }),
    redis.hSet(heistLbMetaKey(dateKey), {
      [entry.username]: JSON.stringify(entry),
    }),
  ]);
}

export async function getHeistLeaderboard(
  dateKey: string,
  limit = 10
): Promise<readonly LeaderboardEntry[]> {
  const safeLimit = Math.max(1, Math.min(50, Math.round(limit)));
  const topMembers = await redis.zRange(heistLbKey(dateKey), 0, safeLimit - 1, {
    by: 'rank',
  });

  if (topMembers.length === 0) return [];

  const usernames = topMembers.map((entry) => entry.member);
  const rawMetas = await redis.hMGet(heistLbMetaKey(dateKey), usernames);

  const entries: LeaderboardEntry[] = [];
  for (let i = 0; i < topMembers.length; i++) {
    const memberObj = topMembers[i];
    if (!memberObj) continue;
    const rawMeta = rawMetas[i];

    if (rawMeta) {
      try {
        const parsed = JSON.parse(rawMeta) as Partial<LeaderboardEntry>;
        if (
          typeof parsed.username === 'string' &&
          typeof parsed.thiefNumber === 'number' &&
          typeof parsed.turns === 'number' &&
          Array.isArray(parsed.badges) &&
          parsed.badges.every(isBadgeId) &&
          isHeistRank(parsed.rank)
        ) {
          entries.push({
            username: parsed.username,
            thiefNumber: parsed.thiefNumber,
            turns: parsed.turns,
            badges: parsed.badges,
            rank: parsed.rank,
          });
          continue;
        }
      } catch {
        // Fall through to score reconstruction
      }
    }

    const turns = Math.max(1, Math.round(memberObj.score / 10_000));
    entries.push({
      username: memberObj.member,
      thiefNumber: i + 1,
      turns,
      badges: [],
      rank: 'Velvet Burglar',
    });
  }

  return entries;
}
