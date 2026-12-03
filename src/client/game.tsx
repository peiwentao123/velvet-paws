import './index.css';

import { StrictMode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { showToast } from '@devvit/web/client';
import {
  computeBadges,
  computeRank,
  createInitialState,
  formatCallingCard,
  formatHeistNumber,
  generateVaultHeist,
  getDailyHeist,
  getLiveHintAction,
  getTile,
  getTodayDateKey,
  getValidMoves,
  previewGuardIntents,
  stepHeist,
} from '../shared/engine';
import {
  BADGE_CATALOG,
  type ArchiveHeistSummary,
  type BadgeId,
  type CommunityHeistStats,
  type Direction,
  type HeistLevel,
  type HeistState,
  type LeaderboardEntry,
  type PlayerAction,
  type SavedHeistRun,
  type ThiefProfile,
} from '../shared/types';
import {
  equipThiefFlair,
  fetchInit,
  getSafeUsername,
  shareCallingCard,
  submitCompletion,
} from './api';
import {
  CallingCardModal,
  type CallingCardSummary,
} from './components/CallingCardModal';
import {
  ArchiveIcon,
  ArrowDirIcon,
  BadgeEmblemSvg,
  CheckIcon,
  CloseIcon,
  HintIcon,
  ResetIcon,
  SealIcon,
  SoundOffIcon,
  SoundOnIcon,
  UndoIcon,
  VaultIcon,
  WaitIcon,
  YarnIcon,
} from './components/Icons';
import { MuseumBoard } from './components/MuseumBoard';
import { AnchovyTinSvg, RelicSvg } from './components/MuseumSprites';
import {
  isMuted,
  playBusted,
  playEscape,
  playGuardAlert,
  playGuardBonk,
  playLoot,
  playPawStep,
  playPlateClick,
  playRewind,
  playVaseSmash,
  playWait,
  playYarnToss,
  toggleMute,
} from './sound';

const ALL_BADGES: readonly BadgeId[] = ['phantom', 'speedpaw', 'gourmet', 'trickster'];

const DIR_NAME: Readonly<Record<Direction, string>> = {
  N: 'North',
  E: 'East',
  S: 'South',
  W: 'West',
};

function safeToast(text: string): void {
  try {
    showToast(text);
  } catch {
    // Standalone browser preview outside Devvit
  }
}

function summaryFromSavedRun(run: SavedHeistRun): CallingCardSummary {
  return {
    thiefNumber: run.thiefNumber,
    turns: run.turns,
    par: run.par,
    elapsedSec: run.elapsedSec,
    rewindsUsed: run.rewindsUsed,
    badges: run.badges,
    rank: run.rank,
    beats: run.beats,
    shareText: run.shareText,
    sharedToComments: run.sharedToComments,
  };
}

function describeHint(action: PlayerAction): string {
  if (action.kind === 'wait') {
    return 'Wait 1 beat in place [Space] so the Night Watch advances.';
  }
  if (action.kind === 'yarn') {
    return `Toss your Crimson Yarn to Row ${action.target[0] + 1}, Col ${
      action.target[1] + 1
    } to lure nearby guards!`;
  }
  return `Prowl ${DIR_NAME[action.dir]} onto the golden-lit tile.`;
}

export function GameApp() {
  const initialDate = getTodayDateKey();
  const initialLevel = useMemo(() => getDailyHeist(initialDate), [initialDate]);

  const [level, setLevel] = useState<HeistLevel>(initialLevel);
  const [state, setState] = useState<HeistState>(() => createInitialState(initialLevel));
  const [history, setHistory] = useState<readonly HeistState[]>([]);
  const [rewindsUsed, setRewindsUsed] = useState(0);
  const [yarnAiming, setYarnAiming] = useState(false);
  const [hintAction, setHintAction] = useState<PlayerAction | null>(null);

  const [archive, setArchive] = useState<readonly ArchiveHeistSummary[]>([]);
  const [profile, setProfile] = useState<ThiefProfile>(() => ({
    username: getSafeUsername(),
    streak: 0,
    bestStreak: 0,
    totalHeists: 0,
    phantomCount: 0,
    anchovyCount: 0,
  }));
  const [community, setCommunity] = useState<CommunityHeistStats>({
    totalEscapes: 43,
    phantomCount: 15,
    gourmetCount: 18,
    tricksterCount: 12,
    averageTurns: initialLevel.par + 1,
    histogram: { '<=PAR': 16, 'PAR+1': 15, 'PAR+2': 8, 'PAR+3+': 4 },
  });
  const [leaderboard, setLeaderboard] = useState<readonly LeaderboardEntry[]>([]);
  const [activeSummary, setActiveSummary] = useState<CallingCardSummary | null>(null);

  const [showCallingCard, setShowCallingCard] = useState(false);
  const [showArchiveDrawer, setShowArchiveDrawer] = useState(false);
  const [vaultCounter, setVaultCounter] = useState(1);
  const [muted, setMuted] = useState<boolean>(() => isMuted());

  const startedAtMsRef = useRef<number | null>(null);

  useEffect(() => {
    if (startedAtMsRef.current === null) {
      startedAtMsRef.current = Date.now();
    }
  }, []);

  const applyInitResponse = useCallback(
    (res: Awaited<ReturnType<typeof fetchInit>>, autoOpenIfSolved: boolean) => {
      setLevel(res.level);
      setState(createInitialState(res.level));
      setHistory([]);
      setRewindsUsed(0);
      setYarnAiming(false);
      setHintAction(null);
      setArchive(res.archive);
      setProfile(res.profile);
      setCommunity(res.community);
      setLeaderboard(res.leaderboard);
      startedAtMsRef.current = Date.now();

      if (res.completion) {
        setActiveSummary(summaryFromSavedRun(res.completion));
        if (autoOpenIfSolved) {
          setShowCallingCard(false);
        }
      } else {
        setActiveSummary(null);
        setShowCallingCard(false);
      }
    },
    []
  );

  // Initial load from /api/init (with standalone localStorage fallback)
  useEffect(() => {
    let active = true;
    void fetchInit().then((res) => {
      if (!active) return;
      applyInitResponse(res, false);
    });
    return () => {
      active = false;
    };
  }, [applyInitResponse]);

  const loadDailyDate = useCallback(
    (dateKey: string) => {
      setShowArchiveDrawer(false);
      setShowCallingCard(false);
      void fetchInit(dateKey).then((res) => {
        applyInitResponse(res, false);
      });
    },
    [applyInitResponse]
  );

  const startPracticeVault = useCallback(() => {
    const nextNum = vaultCounter;
    const seedKey = `${getTodayDateKey()}-v${nextNum}-${Date.now() % 997}`;
    const vaultLevel = generateVaultHeist(seedKey, nextNum);
    setVaultCounter((c) => c + 1);
    setLevel(vaultLevel);
    setState(createInitialState(vaultLevel));
    setHistory([]);
    setRewindsUsed(0);
    setYarnAiming(false);
    setHintAction(null);
    setActiveSummary(null);
    setShowCallingCard(false);
    setShowArchiveDrawer(false);
    startedAtMsRef.current = Date.now();
  }, [vaultCounter]);

  const handleReset = useCallback(() => {
    playRewind();
    setState(createInitialState(level));
    setHistory([]);
    setYarnAiming(false);
    setHintAction(null);
    startedAtMsRef.current = Date.now();
  }, [level]);

  const handleRewind = useCallback(() => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    if (!prev) return;
    playRewind();
    setState(prev);
    setHistory((h) => h.slice(0, -1));
    setRewindsUsed((r) => r + 1);
    setYarnAiming(false);
    setHintAction(null);
  }, [history]);

  const handleHint = useCallback(() => {
    if (state.status !== 'playing') return;
    const suggested = getLiveHintAction(level, state, 18);
    if (!suggested) {
      safeToast('No clean escape from this beat — try Rewind [Z]!');
      return;
    }
    setHintAction(suggested);
    setYarnAiming(suggested.kind === 'yarn');
  }, [level, state]);

  const handleAction = useCallback(
    (action: PlayerAction) => {
      if (state.status !== 'playing') return;
      const next = stepHeist(level, state, action);
      if (next === state) return;

      setHistory((prev) => [...prev, state]);
      setState(next);
      setYarnAiming(false);
      setHintAction(null);

      // Procedural Web Audio heist foley
      if (next.status === 'escaped') {
        const earned = computeBadges(next, level.par);
        playEscape(earned.length);
      } else if (next.status === 'busted') {
        playBusted();
      } else {
        if (!state.hasRelic && next.hasRelic) {
          playLoot(true);
        } else if (!state.hasAnchovy && next.hasAnchovy) {
          playLoot(false);
        } else if (action.kind === 'yarn') {
          playYarnToss();
        } else if (next.smashedVases.some((v, idx) => v && !state.smashedVases[idx])) {
          playVaseSmash();
        } else if (next.lasersActive !== state.lasersActive) {
          playPlateClick(next.lasersActive);
        } else if (action.kind === 'wait') {
          playWait();
        } else {
          playPawStep(getTile(level.tiles, next.catPos) === 'hideout');
        }

        if (next.bonksCount > state.bonksCount) {
          playGuardBonk();
        } else if (
          next.guards.some(
            (g, idx) => g.alertTurns > 0 && (state.guards[idx]?.alertTurns ?? 0) === 0
          )
        ) {
          playGuardAlert();
        }
      }

      // Open single cohesive Thief's Calling Card on escape
      if (next.status === 'escaped') {
        const nowMs = Date.now();
        const startMs = startedAtMsRef.current ?? nowMs - 1000;
        const elapsedSec = Math.max(1, Math.round((nowMs - startMs) / 1000));
        const badges = computeBadges(next, level.par);
        const rank = computeRank(badges, next.turn, level.par, rewindsUsed);
        const provisionalThiefNo = activeSummary?.thiefNumber ?? 42;
        const nextStreak = Math.max(1, profile.streak || 1);
        const shareText = formatCallingCard({
          level,
          thiefNumber: provisionalThiefNo,
          turns: next.turn,
          rewindsUsed,
          badges,
          rank,
          beats: next.beats,
          streak: nextStreak,
        });

        const optimisticSummary: CallingCardSummary = {
          thiefNumber: provisionalThiefNo,
          turns: next.turn,
          par: level.par,
          elapsedSec,
          rewindsUsed,
          badges,
          rank,
          beats: next.beats,
          shareText,
          sharedToComments: activeSummary?.sharedToComments ?? false,
        };

        setActiveSummary(optimisticSummary);
        setShowCallingCard(true);

        if (level.mode === 'daily') {
          void submitCompletion({
            dateKey: level.dateKey,
            actions: next.actionLog,
            elapsedSec,
            rewindsUsed,
          }).then((res) => {
            setProfile(res.profile);
            setCommunity(res.community);
            setLeaderboard(res.leaderboard);
            setActiveSummary(summaryFromSavedRun(res.completion));
            setArchive((prev) =>
              prev.map((item) =>
                item.dateKey === level.dateKey
                  ? {
                      ...item,
                      solved: true,
                      turns: res.completion.turns,
                      badges: res.completion.badges,
                    }
                  : item
              )
            );
          });
        }
      }
    },
    [activeSummary, level, profile.streak, rewindsUsed, state]
  );

  // Keyboard controls (Arrow keys / WASD, Space/., Y, Z/Backspace, R, H, Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showCallingCard || showArchiveDrawer) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = e.key;
      if (key === 'Escape') {
        if (yarnAiming || hintAction) {
          e.preventDefault();
          setYarnAiming(false);
          setHintAction(null);
        }
        return;
      }

      if (key === 'z' || key === 'Z' || key === 'Backspace') {
        if (history.length > 0) {
          e.preventDefault();
          handleRewind();
        }
        return;
      }

      if (key === 'r' || key === 'R') {
        e.preventDefault();
        handleReset();
        return;
      }

      if (key === 'h' || key === 'H') {
        e.preventDefault();
        handleHint();
        return;
      }

      if (key === 'y' || key === 'Y') {
        if (state.status === 'playing' && state.yarnRemaining > 0) {
          e.preventDefault();
          setYarnAiming((v) => !v);
        }
        return;
      }

      if (state.status !== 'playing') return;

      if (key === ' ' || key === '.') {
        e.preventDefault();
        handleAction({ kind: 'wait' });
        return;
      }

      let dir: Direction | null = null;
      if (key === 'ArrowUp' || key === 'w' || key === 'W') dir = 'N';
      else if (key === 'ArrowRight' || key === 'd' || key === 'D') dir = 'E';
      else if (key === 'ArrowDown' || key === 's' || key === 'S') dir = 'S';
      else if (key === 'ArrowLeft' || key === 'a' || key === 'A') dir = 'W';

      if (dir) {
        e.preventDefault();
        handleAction({ kind: 'move', dir });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleAction,
    handleHint,
    handleReset,
    handleRewind,
    hintAction,
    history.length,
    showArchiveDrawer,
    showCallingCard,
    state.status,
    state.yarnRemaining,
    yarnAiming,
  ]);

  const validDirs = useMemo(() => getValidMoves(level.tiles, state), [level.tiles, state]);
  const guardIntents = useMemo(
    () => previewGuardIntents(level.tiles, state),
    [level.tiles, state]
  );

  // Live badge eligibility indicators during play
  const liveBadgeState = useMemo(
    () => ({
      phantom: state.noiseMadeCount === 0 && !state.guardsEverAlerted,
      speedpaw: state.turn <= level.par,
      gourmet: state.hasAnchovy,
      trickster: state.bonksCount > 0 || state.smashedVases.some(Boolean),
    }),
    [level.par, state]
  );

  const heistCode =
    level.mode === 'vault'
      ? `V${formatHeistNumber(level.heistNumber)}`
      : `#${formatHeistNumber(level.heistNumber)}`;

  const handleToggleMute = () => {
    const next = toggleMute();
    setMuted(next);
  };

  const handleShareToComments = async () => {
    const res = await shareCallingCard({ dateKey: level.dateKey });
    if (res.ok) {
      setActiveSummary((prev) =>
        prev ? { ...prev, sharedToComments: true } : prev
      );
      safeToast(res.message);
    }
    return res;
  };

  const handleEquipFlair = async () => {
    const res = await equipThiefFlair();
    if (res.flairText) {
      setProfile((prev) => ({ ...prev, equippedFlair: res.flairText }));
      safeToast(res.message);
    }
    return res;
  };

  return (
    <div className="h-full w-full museum-wall-bg flex flex-col overflow-hidden">
      {/* 1. Compact Top Masthead Bar (never truncates on 390px!) */}
      <header className="shrink-0 bg-[#F7F1E5] border-b-2 border-[#CBB692] px-2.5 sm:px-4 py-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <SealIcon className="w-6 h-6 shrink-0" />
          <span className="font-display font-bold text-xs sm:text-sm tracking-wide text-[#231E1A] whitespace-nowrap">
            VELVET PAWS
          </span>
          <span className="px-1.5 py-0.5 rounded bg-[#9E2A2B] text-[#FDF9F0] font-mono-ledger text-[10px] sm:text-xs font-bold whitespace-nowrap">
            {heistCode}
          </span>
          <span className="hidden sm:inline text-xs font-medium text-[#5D5145] truncate">
            — {level.wingName}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Turn counter vs PAR */}
          <div
            className={`px-2 py-0.5 rounded-lg border font-mono-ledger text-xs font-bold ${
              state.turn <= level.par
                ? 'bg-[#FAF6EC] border-[#B6863A] text-[#231E1A]'
                : 'bg-[#EDE3CF] border-[#C5B28F] text-[#5D5145]'
            }`}
            title="Turns taken vs Optimal PAR"
          >
            <span>{state.turn}</span>
            <span className="text-[10px] font-normal text-[#5D5145]">/{level.par}</span>
          </div>

          {/* Loot Status Mini Pills (Relic + Anchovy) */}
          <div className="hidden xs:flex sm:flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-[#EDE3CF] border border-[#CBB692]">
            <span
              className={`w-2 h-2 rounded-full ${
                state.hasRelic ? 'bg-[#235E4E]' : 'bg-[#B9AA92]'
              }`}
              title={state.hasRelic ? 'Relic Stolen!' : 'Relic still in display case'}
            />
            <span
              className={`w-2 h-2 rounded-full ${
                state.hasAnchovy ? 'bg-[#D19326]' : 'bg-[#B9AA92]'
              }`}
              title={state.hasAnchovy ? 'Golden Anchovy Snatched!' : 'Bonus Anchovy available'}
            />
          </div>

          {activeSummary && (
            <button
              type="button"
              onClick={() => setShowCallingCard(true)}
              className="px-2 py-1 rounded-lg btn-emerald text-[11px] font-bold flex items-center gap-1"
              title="Open Thief's Calling Card"
            >
              <CheckIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Calling Card</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowArchiveDrawer(true)}
            aria-label="Open Past Heists and Practice Vault"
            className="px-2 py-1 rounded-lg btn-brass text-[11px] font-bold flex items-center gap-1"
          >
            <ArchiveIcon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Vault</span>
          </button>

          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? 'Unmute heist audio' : 'Mute heist audio'}
            className="w-7 h-7 rounded-lg btn-brass flex items-center justify-center"
          >
            {muted ? (
              <SoundOffIcon className="w-3.5 h-3.5 text-[#741B1C]" />
            ) : (
              <SoundOnIcon className="w-3.5 h-3.5 text-[#235E4E]" />
            )}
          </button>
        </div>
      </header>

      {/* 2. Auto-Dismissing 1-Line Contextual Whisper / Busted Alert Strip */}
      {state.status === 'busted' ? (
        <div className="shrink-0 bg-[#9E2A2B] text-[#FDF9F0] border-b border-[#231E1A] px-2.5 sm:px-4 py-1 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold truncate">
            Spotted by the Night Watch! Rewind 1 turn to outsmart them.
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={history.length === 0}
              onClick={handleRewind}
              className="px-2.5 py-0.5 rounded-md bg-[#F6C453] text-[#231E1A] border border-[#231E1A] text-xs font-extrabold flex items-center gap-1 cursor-pointer"
            >
              <UndoIcon className="w-3.5 h-3.5" />
              <span>Rewind Turn [Z]</span>
            </button>
          </div>
        </div>
      ) : yarnAiming ? (
        <div className="shrink-0 bg-[#FAF6EC] border-b border-[#B6863A] px-2.5 sm:px-4 py-1 flex items-center justify-between gap-2 text-xs text-[#741B1C] font-medium">
          <span className="truncate">
            Yarn Aim: Tap any crimson-ringed tile (range 3) to lure nearby guards — or tap Yarn to cancel.
          </span>
          <button
            type="button"
            onClick={() => setYarnAiming(false)}
            className="text-[11px] font-bold underline shrink-0"
          >
            Cancel
          </button>
        </div>
      ) : hintAction ? (
        <div className="shrink-0 bg-[#FAF6EC] border-b border-[#B6863A] px-2.5 sm:px-4 py-1 flex items-center justify-between gap-2 text-xs text-[#231E1A] font-medium">
          <span className="truncate">
            <strong className="text-[#886022]">Cat’s Instinct:</strong> {describeHint(hintAction)}
          </span>
          <button
            type="button"
            onClick={() => setHintAction(null)}
            className="text-[11px] text-[#5D5145] font-bold shrink-0"
          >
            Dismiss
          </button>
        </div>
      ) : state.turn === 0 ? (
        <div className="shrink-0 bg-[#FAF6EC]/90 border-b border-[#D4C3A3] px-2.5 sm:px-4 py-1 text-center text-[11px] sm:text-xs text-[#4A4036]">
          Tap a lit tile (or WASD / swipe) to steal the Relic, then escape up the Skylight Rope.
        </div>
      ) : state.hasRelic && state.status === 'playing' ? (
        <div className="shrink-0 bg-[#235E4E] text-[#FDF9F0] border-b border-[#231E1A] px-2.5 sm:px-4 py-1 text-center text-[11px] sm:text-xs font-semibold">
          Relic secured! Sprint to the glowing Skylight Rope to escape.
        </div>
      ) : null}

      {/* 3. Main Responsive Heist Table (3-col zero-scroll on Desktop, overlap-free scroll-safe on Mobile) */}
      <main className="flex-1 min-h-0 overflow-y-auto md:overflow-hidden flex flex-col md:grid md:grid-cols-[232px_minmax(0,1fr)_256px] lg:grid-cols-[248px_minmax(0,1fr)_272px] md:items-center gap-2 sm:gap-4 px-2.5 sm:px-4 py-1.5 sm:py-2 max-w-[1180px] w-full mx-auto">
        {/* LEFT COLUMN (Desktop Dossier + Compact Mobile Strip) */}
        <section aria-label="Mission Brief" className="shrink-0">
          {/* Compact Mobile Target Strip */}
          <div className="md:hidden gallery-card rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 shrink-0 rounded-lg bg-[#EDE3CF] border border-[#C5B28F] p-0.5">
                <RelicSvg kind={level.relicIcon} stolen={state.hasRelic} />
              </div>
              <div className="min-w-0">
                <div className="font-display text-xs font-bold text-[#231E1A] truncate">
                  {level.relicName}
                </div>
                <div className="text-[10px] text-[#5D5145] truncate">
                  {level.wingName} · PAR {level.par}
                  {level.ghostPar !== undefined ? ` · Ghost ${level.ghostPar}` : ''}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {ALL_BADGES.map((b) => (
                <span key={b} title={`${BADGE_CATALOG[b].label}: ${BADGE_CATALOG[b].subtitle}`}>
                  <BadgeEmblemSvg
                    badge={b}
                    earned={liveBadgeState[b]}
                    className="w-5 h-5"
                  />
                </span>
              ))}
            </div>
          </div>

          {/* Full Desktop Left Dossier */}
          <div className="hidden md:flex flex-col gap-2.5">
            <div className="gallery-card rounded-xl p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#9E2A2B]">
                  {level.mode === 'vault' ? 'Practice Vault' : `Heist No. ${formatHeistNumber(level.heistNumber)}`}
                </span>
                {profile.streak > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-[#235E4E]/12 text-[#235E4E] font-mono-ledger text-[10px] font-bold">
                    {profile.streak}d Streak
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <div className="w-14 h-14 shrink-0 rounded-xl bg-[#EDE3CF] border border-[#B6863A] p-1">
                  <RelicSvg kind={level.relicIcon} stolen={state.hasRelic} />
                </div>
                <div className="min-w-0">
                  <h1 className="font-display text-sm font-bold text-[#231E1A] leading-snug">
                    “{level.relicName}”
                  </h1>
                  <p className="text-xs text-[#5D5145] truncate">{level.wingName}</p>
                  <div className="mt-1 flex items-center gap-2 text-[11px] font-mono-ledger font-semibold text-[#231E1A]">
                    <span>PAR {level.par}</span>
                    {level.ghostPar !== undefined && (
                      <span className="text-[#235E4E]">· Ghost {level.ghostPar}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Loot Checklist */}
              <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-[#DFD1B6]">
                <div
                  className={`px-2 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 ${
                    state.hasRelic
                      ? 'bg-[#235E4E]/15 border-[#235E4E] text-[#174236]'
                      : 'bg-[#FAF6EC] border-[#D4C3A3] text-[#5D5145]'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-current shrink-0" />
                  <span className="truncate">{state.hasRelic ? 'Relic Bagged' : 'Steal Relic'}</span>
                </div>
                <div
                  className={`px-2 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 ${
                    state.hasAnchovy
                      ? 'bg-[#F6C453]/35 border-[#B6863A] text-[#231E1A]'
                      : 'bg-[#FAF6EC] border-[#D4C3A3] text-[#5D5145]'
                  }`}
                >
                  <div className="w-4 h-4 shrink-0">
                    {state.hasAnchovy ? (
                      <CheckIcon className="w-3.5 h-3.5 text-[#886022]" />
                    ) : (
                      <AnchovyTinSvg collected={false} />
                    )}
                  </div>
                  <span className="truncate">Anchovy</span>
                </div>
              </div>
            </div>

            {/* Calling-Card Badges Live Tracker */}
            <div className="gallery-card rounded-xl p-3">
              <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#5D5145] mb-2">
                Style Badges
              </div>
              <div className="space-y-1.5">
                {ALL_BADGES.map((b) => {
                  const info = BADGE_CATALOG[b];
                  const active = liveBadgeState[b];
                  return (
                    <div
                      key={b}
                      className={`flex items-center gap-2 px-2 py-1 rounded-lg border ${
                        active
                          ? 'bg-[#FAF6EC] border-[#C5B28F]'
                          : 'bg-[#EDE3CF]/55 border-transparent opacity-65'
                      }`}
                    >
                      <BadgeEmblemSvg badge={b} earned={active} className="w-6 h-6 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#231E1A] leading-tight">
                          {info.label}
                        </div>
                        <div className="text-[10px] text-[#5D5145] leading-tight truncate">
                          {info.subtitle}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* CENTER COLUMN: 6x6 Museum Parquet Board (shrink-0 md:flex-1 so mobile NEVER overlaps!) */}
        <section
          aria-label="Museum Gallery Board"
          className="shrink-0 md:flex-1 flex flex-col items-center justify-center"
        >
          <MuseumBoard
            level={level}
            state={state}
            yarnAiming={yarnAiming}
            hintAction={hintAction}
            onAction={handleAction}
          />
        </section>

        {/* RIGHT COLUMN: Tactical D-Pad, Gadget Belt & Guard Telegraph Readout */}
        <section aria-label="Heist Controls and Gadgets" className="shrink-0">
          <div className="gallery-card rounded-xl p-2 sm:p-3 flex flex-row md:flex-col items-center md:items-stretch gap-2.5">
            {/* Compact Prowl & Patience D-Pad */}
            <div className="shrink-0 flex flex-col items-center">
              <div className="hidden md:block w-full text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#5D5145] mb-1.5">
                Prowl &amp; Wait [WASD / Space]
              </div>
              <div className="grid grid-cols-3 gap-1 w-[112px] sm:w-[132px]">
                <div />
                <button
                  type="button"
                  disabled={!validDirs.includes('N') || yarnAiming}
                  onClick={() => handleAction({ kind: 'move', dir: 'N' })}
                  aria-label="Move North"
                  className="h-8 sm:h-9 rounded-lg btn-brass flex items-center justify-center"
                >
                  <ArrowDirIcon dir="N" className="w-4 h-4" />
                </button>
                <div />

                <button
                  type="button"
                  disabled={!validDirs.includes('W') || yarnAiming}
                  onClick={() => handleAction({ kind: 'move', dir: 'W' })}
                  aria-label="Move West"
                  className="h-8 sm:h-9 rounded-lg btn-brass flex items-center justify-center"
                >
                  <ArrowDirIcon dir="W" className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  disabled={state.status !== 'playing' || yarnAiming}
                  onClick={() => handleAction({ kind: 'wait' })}
                  aria-label="Wait 1 turn in place"
                  title="Wait 1 beat [Space]"
                  className="h-8 sm:h-9 rounded-lg btn-brass flex flex-col items-center justify-center text-[10px] font-extrabold"
                >
                  <WaitIcon className="w-3.5 h-3.5 text-[#886022]" />
                  <span className="leading-none text-[8px] sm:text-[9px]">WAIT</span>
                </button>

                <button
                  type="button"
                  disabled={!validDirs.includes('E') || yarnAiming}
                  onClick={() => handleAction({ kind: 'move', dir: 'E' })}
                  aria-label="Move East"
                  className="h-8 sm:h-9 rounded-lg btn-brass flex items-center justify-center"
                >
                  <ArrowDirIcon dir="E" className="w-4 h-4" />
                </button>

                <div />
                <button
                  type="button"
                  disabled={!validDirs.includes('S') || yarnAiming}
                  onClick={() => handleAction({ kind: 'move', dir: 'S' })}
                  aria-label="Move South"
                  className="h-8 sm:h-9 rounded-lg btn-brass flex items-center justify-center"
                >
                  <ArrowDirIcon dir="S" className="w-4 h-4" />
                </button>
                <div />
              </div>
            </div>

            {/* Thief's Gadget & Time Belt */}
            <div className="flex-1 w-full">
              <div className="hidden md:block text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#5D5145] mb-1.5">
                Gadgets &amp; Clockwork
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={state.status !== 'playing' || state.yarnRemaining <= 0}
                  onClick={() => setYarnAiming((v) => !v)}
                  className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 ${
                    yarnAiming ? 'btn-velvet' : 'btn-brass'
                  }`}
                  title="Toss Crimson Yarn (range 3) to lure guards [Y]"
                >
                  <YarnIcon className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    Yarn ({state.yarnRemaining})
                  </span>
                </button>

                <button
                  type="button"
                  disabled={state.status !== 'playing'}
                  onClick={handleHint}
                  className="py-2 px-2 rounded-lg btn-brass text-xs font-bold flex items-center justify-center gap-1.5"
                  title="Cat's Instinct live optimal hint [H]"
                >
                  <HintIcon className="w-4 h-4 text-[#886022] shrink-0" />
                  <span className="truncate">Instinct</span>
                </button>

                <button
                  type="button"
                  disabled={history.length === 0}
                  onClick={handleRewind}
                  className="py-2 px-2 rounded-lg btn-brass text-xs font-bold flex items-center justify-center gap-1.5"
                  title="Rewind 1 turn [Z]"
                >
                  <UndoIcon className="w-4 h-4 shrink-0" />
                  <span className="truncate">Rewind</span>
                </button>

                <button
                  type="button"
                  disabled={state.turn === 0 && history.length === 0}
                  onClick={handleReset}
                  className="py-2 px-2 rounded-lg btn-brass text-xs font-bold flex items-center justify-center gap-1.5"
                  title="Reset wing to Turn 0 [R]"
                >
                  <ResetIcon className="w-4 h-4 shrink-0" />
                  <span className="truncate">Reset</span>
                </button>
              </div>
            </div>

            {/* Desktop Night Watch Telegraph Readout */}
            <div className="hidden md:block pt-2 border-t border-[#DFD1B6]">
              <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#5D5145] mb-1.5">
                Night Watch Telegraphs
              </div>
              <div className="space-y-1.5">
                {state.guards.map((g) => {
                  const intent = guardIntents.find((i) => i.guardId === g.id);
                  const statusChip =
                    g.stunTurns > 0
                      ? `BONKED (${g.stunTurns}t)`
                      : g.alertTurns > 0
                        ? '? LURED'
                        : g.kind === 'sentry'
                          ? 'SENTRY'
                          : 'PATROL';

                  const nextDesc =
                    g.stunTurns > 0
                      ? 'Flashlight off'
                      : intent?.willRotateInPlace
                        ? `Swivels ${intent.nextDir}`
                        : `Steps ${intent?.nextDir ?? g.dir}`;

                  return (
                    <div
                      key={g.id}
                      className="px-2 py-1 rounded-lg bg-[#FAF6EC] border border-[#D4C3A3] flex items-center justify-between gap-1 text-[11px]"
                    >
                      <div className="font-bold text-[#231E1A] truncate">{g.name}</div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`px-1.5 py-0.2 rounded text-[9px] font-extrabold ${
                            g.stunTurns > 0
                              ? 'bg-[#F6C453] text-[#231E1A]'
                              : g.alertTurns > 0
                                ? 'bg-[#9E2A2B] text-[#FDF9F0]'
                                : 'bg-[#EDE3CF] text-[#5D5145]'
                          }`}
                        >
                          {statusChip}
                        </span>
                        <span className="font-mono-ledger text-[10px] text-[#5D5145]">
                          {nextDesc}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Single Cohesive Thief's Calling Card Modal */}
      {showCallingCard && activeSummary && (
        <CallingCardModal
          level={level}
          summary={activeSummary}
          streak={profile.streak}
          equippedFlair={profile.equippedFlair}
          community={community}
          leaderboard={leaderboard}
          onClose={() => setShowCallingCard(false)}
          onReplay={() => {
            setShowCallingCard(false);
            handleReset();
          }}
          onOpenArchive={() => {
            setShowCallingCard(false);
            setShowArchiveDrawer(true);
          }}
          onPlayVault={startPracticeVault}
          onShareToComments={handleShareToComments}
          onEquipFlair={handleEquipFlair}
        />
      )}

      {/* Past Heists Archive & Practice Vault Drawer Modal */}
      {showArchiveDrawer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#231E1A]/65 backdrop-blur-[2px] p-3"
          role="dialog"
          aria-modal="true"
          aria-labelledby="vault-drawer-title"
        >
          <div className="w-full max-w-[440px] rounded-2xl bg-[#F7F1E5] border-2 border-[#231E1A] shadow-[0_12px_36px_rgba(35,30,26,0.45)] overflow-hidden">
            <div className="bg-[#EDE3CF] border-b-2 border-[#CBB692] px-4 py-3 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#9E2A2B]">
                  Museum Archives &amp; Training
                </div>
                <h2 id="vault-drawer-title" className="font-display text-base font-bold text-[#231E1A]">
                  Past Daily Heists &amp; Practice Vault
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowArchiveDrawer(false)}
                aria-label="Close Archive Drawer"
                className="w-8 h-8 rounded-lg btn-brass flex items-center justify-center"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 max-h-[72vh] overflow-y-auto">
              {/* Unlimited BFS-Verified Practice Vault Generator */}
              <div className="rounded-xl bg-[#FAF6EC] border-2 border-[#B6863A] p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#231E1A]">
                    Endless Practice Vault
                  </div>
                  <p className="text-[11px] text-[#5D5145] leading-snug">
                    Generate a fresh BFS-verified 6×6 gallery wing with optimal PAR 7–14.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={startPracticeVault}
                  className="shrink-0 py-2 px-3 rounded-xl btn-velvet text-xs font-bold flex items-center gap-1.5"
                >
                  <VaultIcon className="w-4 h-4" />
                  <span>New Vault</span>
                </button>
              </div>

              {/* Last 7 Daily Heists */}
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#5D5145] mb-1.5">
                  Recent Daily Heists
                </div>
                <div className="space-y-1.5">
                  {archive.map((item) => {
                    const isCurrent =
                      level.mode === 'daily' && level.dateKey === item.dateKey;
                    return (
                      <button
                        key={item.dateKey}
                        type="button"
                        onClick={() => loadDailyDate(item.dateKey)}
                        className={`w-full text-left px-3 py-2 rounded-xl border flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-[#EDE3CF] border-[#9E2A2B]'
                            : 'bg-[#FAF6EC] border-[#D4C3A3] hover:border-[#B6863A]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono-ledger text-[11px] font-bold text-[#9E2A2B]">
                              No. {formatHeistNumber(item.heistNumber)}
                            </span>
                            <span className="font-display text-xs font-bold text-[#231E1A] truncate">
                              “{item.relicName}”
                            </span>
                          </div>
                          <div className="text-[11px] text-[#5D5145] truncate">
                            {item.wingName} · {item.dateKey} · PAR {item.par}
                          </div>
                        </div>

                        <div className="shrink-0 flex items-center gap-1.5">
                          {item.solved ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#235E4E] text-[#FDF9F0] font-mono-ledger text-[10px] font-bold">
                              <CheckIcon className="w-3 h-3" />
                              <span>{item.turns ?? item.par}t</span>
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-[#EDE3CF] text-[#5D5145] text-[10px] font-semibold">
                              Unsolved
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <GameApp />
    </StrictMode>
  );
}
