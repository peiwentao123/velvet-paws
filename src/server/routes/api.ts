import { Hono } from 'hono';
import { context, reddit } from '@devvit/web/server';
import {
  DIRECTIONS,
  computeBadges,
  computeRank,
  formatCallingCard,
  getDailyHeist,
  getRecentArchiveDates,
  getThiefFlair,
  getTodayDateKey,
  inBounds,
  isValidDateKey,
  offsetDateKey,
  replayActions,
} from '../../shared/engine';
import type {
  ArchiveHeistSummary,
  BadgeId,
  CompleteRequest,
  CompleteResponse,
  Direction,
  FlairResponse,
  InitResponse,
  PlayerAction,
  SavedHeistRun,
  ShareRequest,
  ShareResponse,
  ThiefProfile,
} from '../../shared/types';
import {
  allocateThiefNumber,
  getCommunityHeistStats,
  getHeistLeaderboard,
  getPostPinnedDate,
  getSavedHeistRun,
  getSavedHeistRunsBatch,
  getThiefProfile,
  recordHeistStats,
  recordLeaderboardEntry,
  saveHeistRun,
  saveThiefProfile,
  toLeaderboardScore,
} from '../core/storage';

type ErrorResponse = {
  readonly status: 'error';
  readonly message: string;
};

const MAX_ACTIONS_PER_SUBMISSION = 60;

async function getSafeRedditUsername(): Promise<string | null> {
  try {
    const username = await reddit.getCurrentUsername();
    return username && username.length > 0 ? username : null;
  } catch (error) {
    console.warn('Could not resolve Reddit username from context:', error);
    return null;
  }
}

function isValidDirection(value: unknown): value is Direction {
  return typeof value === 'string' && (DIRECTIONS as readonly string[]).includes(value);
}

function validateAndSanitizeActions(
  rawActions: unknown
):
  | { readonly ok: true; readonly actions: readonly PlayerAction[] }
  | { readonly ok: false; readonly message: string } {
  if (!Array.isArray(rawActions)) {
    return { ok: false, message: 'actions must be an array.' };
  }
  if (rawActions.length === 0) {
    return { ok: false, message: 'At least one heist action is required.' };
  }
  if (rawActions.length > MAX_ACTIONS_PER_SUBMISSION) {
    return {
      ok: false,
      message: `Too many actions submitted (max ${MAX_ACTIONS_PER_SUBMISSION}).`,
    };
  }

  const sanitized: PlayerAction[] = [];

  for (let i = 0; i < rawActions.length; i++) {
    const item = rawActions[i] as Record<string, unknown> | null | undefined;
    if (!item || typeof item !== 'object') {
      return { ok: false, message: `Action #${i + 1} is malformed.` };
    }

    const kind = item.kind;
    if (kind === 'move') {
      if (!isValidDirection(item.dir)) {
        return { ok: false, message: `Action #${i + 1} has an invalid move direction.` };
      }
      sanitized.push({ kind: 'move', dir: item.dir });
    } else if (kind === 'wait') {
      sanitized.push({ kind: 'wait' });
    } else if (kind === 'yarn') {
      const target = item.target;
      if (
        !Array.isArray(target) ||
        target.length !== 2 ||
        typeof target[0] !== 'number' ||
        typeof target[1] !== 'number' ||
        !Number.isInteger(target[0]) ||
        !Number.isInteger(target[1]) ||
        !inBounds(target[0], target[1])
      ) {
        return { ok: false, message: `Action #${i + 1} has an invalid yarn target.` };
      }
      sanitized.push({ kind: 'yarn', target: [target[0], target[1]] });
    } else {
      return { ok: false, message: `Action #${i + 1} has an unknown action kind.` };
    }
  }

  return { ok: true, actions: sanitized };
}

function computeFirstRunProfile(
  current: ThiefProfile,
  dateKey: string,
  todayDateKey: string,
  badges: readonly BadgeId[],
  hasAnchovy: boolean
): ThiefProfile {
  let streak = current.streak;
  let bestStreak = current.bestStreak;
  let lastSolvedDate = current.lastSolvedDate;

  if (dateKey === todayDateKey) {
    const yesterday = offsetDateKey(todayDateKey, -1);
    if (current.lastSolvedDate === todayDateKey) {
      streak = Math.max(1, current.streak);
    } else if (current.lastSolvedDate === yesterday) {
      streak = current.streak + 1;
    } else {
      streak = 1;
    }
    bestStreak = Math.max(bestStreak, streak);
    lastSolvedDate = todayDateKey;
  }

  return {
    username: current.username,
    streak,
    bestStreak,
    totalHeists: current.totalHeists + 1,
    phantomCount: current.phantomCount + (badges.includes('phantom') ? 1 : 0),
    anchovyCount: current.anchovyCount + (hasAnchovy ? 1 : 0),
    ...(lastSolvedDate !== undefined ? { lastSolvedDate } : {}),
    ...(current.equippedFlair !== undefined ? { equippedFlair: current.equippedFlair } : {}),
  };
}

export const api = new Hono();

api.get('/init', async (c) => {
  try {
    const todayDateKey = getTodayDateKey();
    const queryDate = c.req.query('date');
    const postId = context.postId;

    let activeDateKey = todayDateKey;
    if (queryDate && isValidDateKey(queryDate) && queryDate <= todayDateKey) {
      activeDateKey = queryDate;
    } else if (postId) {
      const pinnedDate = await getPostPinnedDate(postId);
      if (pinnedDate && isValidDateKey(pinnedDate) && pinnedDate <= todayDateKey) {
        activeDateKey = pinnedDate;
      }
    }

    const level = getDailyHeist(activeDateKey);
    const redditUsername = await getSafeRedditUsername();
    const username = redditUsername ?? 'lupaw';

    const archiveDates = getRecentArchiveDates(todayDateKey, 7);

    const [archiveRuns, profile, activeCompletion, community, leaderboard] = await Promise.all([
      getSavedHeistRunsBatch(username, archiveDates),
      getThiefProfile(username),
      getSavedHeistRun(username, activeDateKey),
      getCommunityHeistStats(activeDateKey),
      getHeistLeaderboard(activeDateKey, 10),
    ]);

    const archive: ArchiveHeistSummary[] = archiveDates.map((d, idx) => {
      const lv = getDailyHeist(d);
      const run = archiveRuns[idx];
      return {
        dateKey: d,
        heistNumber: lv.heistNumber,
        wingName: lv.wingName,
        relicName: lv.relicName,
        par: lv.par,
        solved: run !== undefined,
        ...(run !== undefined ? { turns: run.turns, badges: run.badges } : {}),
      };
    });

    const response: InitResponse = {
      todayDateKey,
      activeDateKey,
      level,
      archive,
      profile,
      ...(activeCompletion !== undefined ? { completion: activeCompletion } : {}),
      community,
      leaderboard,
      isStandalone: false,
    };

    return c.json<InitResponse>(response, 200);
  } catch (error) {
    console.error('API /init error:', error);
    const message =
      error instanceof Error ? error.message : 'Failed to initialize Velvet Paws heist';
    return c.json<ErrorResponse>({ status: 'error', message }, 500);
  }
});

api.post('/complete', async (c) => {
  try {
    let body: Partial<CompleteRequest>;
    try {
      body = await c.req.json<Partial<CompleteRequest>>();
    } catch {
      return c.json<ErrorResponse>({ status: 'error', message: 'Invalid JSON request body.' }, 400);
    }

    const todayDateKey = getTodayDateKey();
    const dateKey = typeof body.dateKey === 'string' ? body.dateKey : '';
    if (!isValidDateKey(dateKey)) {
      return c.json<ErrorResponse>({ status: 'error', message: 'Invalid heist dateKey.' }, 400);
    }
    if (dateKey > todayDateKey) {
      return c.json<ErrorResponse>(
        { status: 'error', message: 'Cannot submit a completion for a future heist.' },
        400
      );
    }

    const validated = validateAndSanitizeActions(body.actions);
    if (!validated.ok) {
      return c.json<ErrorResponse>({ status: 'error', message: validated.message }, 400);
    }

    const level = getDailyHeist(dateKey);

    // Server-authoritative deterministic anti-cheat replay
    const finalState = replayActions(level, validated.actions);
    if (finalState.status !== 'escaped' || !finalState.hasRelic) {
      return c.json<ErrorResponse>(
        { status: 'error', message: 'Action log did not result in a valid relic escape.' },
        400
      );
    }

    const turns = Math.max(1, finalState.turn);
    const executedActions = finalState.actionLog;
    const elapsedSec = Math.max(
      1,
      Math.min(
        86_400,
        Math.round(
          typeof body.elapsedSec === 'number' && Number.isFinite(body.elapsedSec)
            ? body.elapsedSec
            : 1
        )
      )
    );
    const rewindsUsed = Math.max(
      0,
      Math.min(
        999,
        Math.round(
          typeof body.rewindsUsed === 'number' && Number.isFinite(body.rewindsUsed)
            ? body.rewindsUsed
            : 0
        )
      )
    );

    const badges = computeBadges(finalState, level.par);
    const rank = computeRank(badges, turns, level.par, rewindsUsed);

    const redditUsername = await getSafeRedditUsername();
    const username = redditUsername ?? 'lupaw';

    const existing = await getSavedHeistRun(username, dateKey);
    if (existing) {
      const existingScore = toLeaderboardScore(
        existing.turns,
        existing.badges,
        existing.rewindsUsed
      );
      const candidateScore = toLeaderboardScore(turns, badges, rewindsUsed);

      if (candidateScore < existingScore) {
        const currentProfile = await getThiefProfile(username);
        const gainedPhantom =
          badges.includes('phantom') && !existing.badges.includes('phantom') ? 1 : 0;
        const gainedAnchovy = finalState.hasAnchovy && !existing.hasAnchovy ? 1 : 0;
        const updatedProfile: ThiefProfile = {
          ...currentProfile,
          phantomCount: currentProfile.phantomCount + gainedPhantom,
          anchovyCount: currentProfile.anchovyCount + gainedAnchovy,
        };

        const mergedBadges = Array.from(new Set<BadgeId>([...existing.badges, ...badges]));
        const shareText = formatCallingCard({
          level,
          thiefNumber: existing.thiefNumber,
          turns,
          rewindsUsed,
          badges,
          rank,
          beats: finalState.beats,
          streak: updatedProfile.streak,
        });

        const improvedRun: SavedHeistRun = {
          dateKey,
          heistNumber: level.heistNumber,
          thiefNumber: existing.thiefNumber,
          turns,
          par: level.par,
          elapsedSec,
          rewindsUsed,
          hasAnchovy: existing.hasAnchovy || finalState.hasAnchovy,
          badges: mergedBadges,
          rank,
          beats: finalState.beats,
          actions: executedActions,
          shareText,
          sharedToComments: existing.sharedToComments,
          completedAt: new Date().toISOString(),
        };

        await Promise.all([
          saveHeistRun(username, dateKey, improvedRun),
          saveThiefProfile(updatedProfile),
          recordLeaderboardEntry(
            dateKey,
            {
              username,
              thiefNumber: existing.thiefNumber,
              turns,
              badges: mergedBadges,
              rank,
            },
            rewindsUsed
          ),
        ]);

        const [community, leaderboard] = await Promise.all([
          getCommunityHeistStats(dateKey),
          getHeistLeaderboard(dateKey, 10),
        ]);

        return c.json<CompleteResponse>(
          {
            ok: true,
            completion: improvedRun,
            profile: updatedProfile,
            community,
            leaderboard,
          },
          200
        );
      }

      const [profile, community, leaderboard] = await Promise.all([
        getThiefProfile(username),
        getCommunityHeistStats(dateKey),
        getHeistLeaderboard(dateKey, 10),
      ]);

      return c.json<CompleteResponse>(
        {
          ok: true,
          completion: existing,
          profile,
          community,
          leaderboard,
        },
        200
      );
    }

    const [thiefNumber, currentProfile] = await Promise.all([
      allocateThiefNumber(dateKey),
      getThiefProfile(username),
    ]);

    const nextProfile = computeFirstRunProfile(
      currentProfile,
      dateKey,
      todayDateKey,
      badges,
      finalState.hasAnchovy
    );

    const shareText = formatCallingCard({
      level,
      thiefNumber,
      turns,
      rewindsUsed,
      badges,
      rank,
      beats: finalState.beats,
      streak: nextProfile.streak,
    });

    const completion: SavedHeistRun = {
      dateKey,
      heistNumber: level.heistNumber,
      thiefNumber,
      turns,
      par: level.par,
      elapsedSec,
      rewindsUsed,
      hasAnchovy: finalState.hasAnchovy,
      badges,
      rank,
      beats: finalState.beats,
      actions: executedActions,
      shareText,
      sharedToComments: false,
      completedAt: new Date().toISOString(),
    };

    await Promise.all([
      saveHeistRun(username, dateKey, completion),
      saveThiefProfile(nextProfile),
      recordHeistStats(dateKey, turns, level.par, badges),
      recordLeaderboardEntry(
        dateKey,
        {
          username,
          thiefNumber,
          turns,
          badges,
          rank,
        },
        rewindsUsed
      ),
    ]);

    const [community, leaderboard] = await Promise.all([
      getCommunityHeistStats(dateKey),
      getHeistLeaderboard(dateKey, 10),
    ]);

    return c.json<CompleteResponse>(
      {
        ok: true,
        completion,
        profile: nextProfile,
        community,
        leaderboard,
      },
      200
    );
  } catch (error) {
    console.error('API /complete error:', error);
    const message = error instanceof Error ? error.message : 'Failed to record heist escape';
    return c.json<ErrorResponse>({ status: 'error', message }, 500);
  }
});

api.post('/share', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ShareResponse>(
      { ok: false, message: 'No Reddit post context available for comment sharing.' },
      400
    );
  }

  let body: Partial<ShareRequest>;
  try {
    body = await c.req.json<Partial<ShareRequest>>();
  } catch {
    return c.json<ShareResponse>({ ok: false, message: 'Invalid request body.' }, 400);
  }

  const dateKey = typeof body.dateKey === 'string' ? body.dateKey : '';
  if (!isValidDateKey(dateKey)) {
    return c.json<ShareResponse>({ ok: false, message: 'Invalid heist dateKey.' }, 400);
  }

  const username = await getSafeRedditUsername();
  if (!username) {
    return c.json<ShareResponse>(
      { ok: false, message: 'Sign in to Reddit to leave your calling card in the comments.' },
      401
    );
  }

  try {
    const completion = await getSavedHeistRun(username, dateKey);
    if (!completion) {
      return c.json<ShareResponse>(
        { ok: false, message: 'Escape with the relic before posting your calling card.' },
        400
      );
    }

    if (completion.sharedToComments) {
      return c.json<ShareResponse>(
        {
          ok: true,
          alreadyShared: true,
          message: 'Your calling card has already been left in this thread.',
        },
        200
      );
    }

    await reddit.submitComment({
      id: postId,
      text: completion.shareText,
    });

    const updatedCompletion: SavedHeistRun = {
      ...completion,
      sharedToComments: true,
    };
    await saveHeistRun(username, dateKey, updatedCompletion);

    return c.json<ShareResponse>(
      {
        ok: true,
        message: 'Thief’s calling card posted to the thread comments!',
      },
      200
    );
  } catch (error) {
    console.error('API /share error:', error);
    return c.json<ShareResponse>(
      {
        ok: false,
        message:
          'Could not post automatically right now — your spoiler-free calling card is ready to copy instead.',
      },
      200
    );
  }
});

api.post('/flair', async (c) => {
  const { subredditName } = context;
  const username = await getSafeRedditUsername();

  if (!username || !subredditName) {
    return c.json<FlairResponse>(
      { ok: false, message: 'Reddit user or subreddit context unavailable.' },
      400
    );
  }

  try {
    const profile = await getThiefProfile(username);
    const flairText = getThiefFlair(profile);

    try {
      await reddit.setUserFlair({
        subredditName,
        username,
        text: flairText,
      });

      await saveThiefProfile({
        ...profile,
        equippedFlair: flairText,
      });

      return c.json<FlairResponse>(
        {
          ok: true,
          flairText,
          message: `Thief flair equipped: "${flairText}"`,
        },
        200
      );
    } catch (flairError) {
      console.error('API /flair setUserFlair error:', flairError);
      return c.json<FlairResponse>(
        {
          ok: false,
          flairText,
          message:
            'Subreddit flair could not be updated (mod flair settings may restrict it), but your thief record is saved.',
        },
        200
      );
    }
  } catch (error) {
    console.error('API /flair error:', error);
    return c.json<FlairResponse>(
      {
        ok: false,
        message: 'Could not update thief flair right now.',
      },
      500
    );
  }
});
