import { useEffect, useMemo, useState } from 'react';
import {
  BADGE_CATALOG,
  type BadgeId,
  type CommunityHeistStats,
  type HeistBeat,
  type HeistLevel,
  type HeistRank,
  type LeaderboardEntry,
} from '../../shared/types';
import { formatHeistNumber } from '../../shared/engine';
import {
  BadgeEmblemSvg,
  BeatGlyphSvg,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  FlairIcon,
  ResetIcon,
  SealIcon,
  ShareIcon,
  VaultIcon,
  ArchiveIcon,
} from './Icons';

export type CallingCardSummary = {
  readonly thiefNumber: number;
  readonly turns: number;
  readonly par: number;
  readonly elapsedSec: number;
  readonly rewindsUsed: number;
  readonly badges: readonly BadgeId[];
  readonly rank: HeistRank;
  readonly beats: readonly HeistBeat[];
  readonly shareText: string;
  readonly sharedToComments: boolean;
};

type CallingCardModalProps = {
  readonly level: HeistLevel;
  readonly summary: CallingCardSummary;
  readonly streak: number;
  readonly equippedFlair?: string | undefined;
  readonly community: CommunityHeistStats;
  readonly leaderboard: readonly LeaderboardEntry[];
  readonly onClose: () => void;
  readonly onReplay: () => void;
  readonly onOpenArchive: () => void;
  readonly onPlayVault: () => void;
  readonly onShareToComments: () => Promise<{ readonly ok: boolean; readonly message: string }>;
  readonly onEquipFlair: () => Promise<{ readonly ok: boolean; readonly message: string }>;
};

const ALL_BADGE_IDS: readonly BadgeId[] = ['phantom', 'speedpaw', 'gourmet', 'trickster'];

const BEAT_LABELS: Readonly<Record<HeistBeat, string>> = {
  step: 'Prowl',
  wait: 'Wait',
  yarn: 'Yarn Lure',
  vase: 'Ming Crash!',
  plate: 'Brass Plate',
  bonk: 'Guard BONK!',
  anchovy: 'Anchovy',
  relic: 'Relic Stolen',
  escape: 'Rope Escape',
  busted: 'Spotted',
};

type HistogramBar = {
  readonly key: string;
  readonly label: string;
  readonly count: number;
  readonly isPlayer: boolean;
};

function formatDuration(sec: number): string {
  const safe = Math.max(1, Math.round(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return m > 0 ? `${m}m ${String(s).padStart(2, '0')}s` : `${s}s`;
}

function normalizeHistogramBars(
  histogram: Readonly<Record<string, number>>,
  par: number,
  playerTurns: number
): readonly HistogramBar[] {
  const entries = Object.entries(histogram);
  const hasRelativeBuckets = entries.some(([k]) => k.toUpperCase().includes('PAR'));

  if (hasRelativeBuckets || entries.length === 0) {
    const bucketOrder = [
      { key: '<=PAR', label: `≤${par} (PAR)`, match: playerTurns <= par },
      { key: 'PAR+1', label: `${par + 1}`, match: playerTurns === par + 1 },
      { key: 'PAR+2', label: `${par + 2}`, match: playerTurns === par + 2 },
      { key: 'PAR+3+', label: `${par + 3}+`, match: playerTurns >= par + 3 },
    ];
    return bucketOrder.map((b) => ({
      key: b.key,
      label: b.label,
      count: histogram[b.key] ?? (b.match ? 1 : 0),
      isPlayer: b.match,
    }));
  }

  // Exact numeric turn keys from server Redis hash (e.g. "7", "8", "9", "12")
  const numericEntries = entries
    .map(([k, v]) => ({ turn: Number.parseInt(k, 10), rawKey: k, count: v }))
    .filter((item) => Number.isFinite(item.turn) && item.count >= 0);

  if (numericEntries.length > 0) {
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    for (const item of numericEntries) {
      if (item.turn <= par) b0 += item.count;
      else if (item.turn === par + 1) b1 += item.count;
      else if (item.turn === par + 2) b2 += item.count;
      else b3 += item.count;
    }
    return [
      { key: 'le-par', label: `≤${par} (PAR)`, count: b0, isPlayer: playerTurns <= par },
      { key: 'par-1', label: `${par + 1}`, count: b1, isPlayer: playerTurns === par + 1 },
      { key: 'par-2', label: `${par + 2}`, count: b2, isPlayer: playerTurns === par + 2 },
      { key: 'par-3p', label: `${par + 3}+`, count: b3, isPlayer: playerTurns >= par + 3 },
    ];
  }

  // Arbitrary string buckets fallback
  return entries.slice(0, 6).map(([k, v]) => ({
    key: k,
    label: k,
    count: v,
    isPlayer: k === String(playerTurns),
  }));
}

function copyTextSafe(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => fallbackTextareaCopy(text));
  }
  return Promise.resolve(fallbackTextareaCopy(text));
}

function fallbackTextareaCopy(text: string): boolean {
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', 'true');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export function CallingCardModal({
  level,
  summary,
  streak,
  equippedFlair,
  community,
  leaderboard,
  onClose,
  onReplay,
  onOpenArchive,
  onPlayVault,
  onShareToComments,
  onEquipFlair,
}: CallingCardModalProps) {
  const [busyAction, setBusyAction] = useState<'share' | 'flair' | null>(null);
  const [copied, setCopied] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const bars = useMemo(
    () => normalizeHistogramBars(community.histogram, summary.par, summary.turns),
    [community.histogram, summary.par, summary.turns]
  );

  const maxBarCount = useMemo(
    () => Math.max(1, ...bars.map((b) => b.count)),
    [bars]
  );

  const hNum = formatHeistNumber(level.heistNumber);
  const tSeq = String(summary.thiefNumber).padStart(3, '0');
  const phantomPct =
    community.totalEscapes > 0
      ? Math.round((community.phantomCount / community.totalEscapes) * 100)
      : 0;

  const handleCopy = async () => {
    const ok = await copyTextSafe(summary.shareText);
    if (ok) {
      setCopied(true);
      setFeedbackMsg('Spoiler-free Calling Card copied to clipboard!');
      window.setTimeout(() => setCopied(false), 2400);
    } else {
      setFeedbackMsg('Clipboard unavailable in this frame — select text manually if needed.');
    }
  };

  const handleShare = async () => {
    if (busyAction) return;
    setBusyAction('share');
    try {
      const res = await onShareToComments();
      setFeedbackMsg(res.message);
      if (!res.ok) {
        await copyTextSafe(summary.shareText);
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleFlair = async () => {
    if (busyAction) return;
    setBusyAction('flair');
    try {
      const res = await onEquipFlair();
      setFeedbackMsg(res.message);
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#231E1A]/65 backdrop-blur-[2px] p-2.5 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="calling-card-title"
    >
      <div className="w-full max-w-[468px] my-auto rounded-2xl bg-[#F7F1E5] border-2 border-[#231E1A] shadow-[0_12px_36px_rgba(35,30,26,0.45)] overflow-hidden">
        {/* Top Crimson & Brass Calling-Card Crest */}
        <div className="relative bg-[#EDE3CF] border-b-2 border-[#CBB692] px-4 pt-3.5 pb-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Calling Card"
            className="absolute top-2.5 right-2.5 w-8 h-8 rounded-lg btn-brass flex items-center justify-center"
          >
            <CloseIcon className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2.5 pr-8">
            <div className="animate-wax-seal shrink-0">
              <SealIcon className="w-10 h-10" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-bold tracking-[0.14em] uppercase px-2 py-0.5 rounded bg-[#9E2A2B] text-[#FDF9F0]">
                  {level.mode === 'vault' ? 'Practice Vault' : `Thief #${tSeq}`}
                </span>
                <span className="text-[11px] font-semibold text-[#5D5145]">
                  {level.wingName}
                </span>
              </div>
              <h2
                id="calling-card-title"
                className="font-display text-base sm:text-lg font-bold text-[#231E1A] leading-tight truncate mt-0.5"
              >
                {level.mode === 'vault'
                  ? `Vault Escape — "${level.relicName}"`
                  : `VELVET PAWS No. ${hNum} — "${level.relicName}"`}
              </h2>
            </div>
          </div>

          {/* Curator's Morning Note */}
          <p className="mt-2.5 px-2.5 py-1.5 rounded-lg bg-[#FAF6EC] border border-[#D4C3A3] font-display italic text-xs text-[#3C332B] leading-snug">
            “{level.curatorNote}”
          </p>
        </div>

        <div className="p-3 sm:p-3.5 space-y-2.5 max-h-[82vh] overflow-y-auto">
          {/* 3-Stat Ledger Strip + Rank Ribbon */}
          <div className="grid grid-cols-4 gap-1.5 text-center">
            <div className="gallery-placard rounded-lg py-1.5 px-1">
              <div className="text-[10px] uppercase tracking-wider font-semibold text-[#5D5145]">
                Turns
              </div>
              <div className="font-mono-ledger text-sm sm:text-base font-bold text-[#231E1A]">
                {summary.turns}
                <span className="text-xs font-normal text-[#5D5145]">/{summary.par}</span>
              </div>
            </div>
            <div className="gallery-placard rounded-lg py-1.5 px-1">
              <div className="text-[10px] uppercase tracking-wider font-semibold text-[#5D5145]">
                Clock
              </div>
              <div className="font-mono-ledger text-sm sm:text-base font-bold text-[#231E1A]">
                {formatDuration(summary.elapsedSec)}
              </div>
            </div>
            <div className="gallery-placard rounded-lg py-1.5 px-1">
              <div className="text-[10px] uppercase tracking-wider font-semibold text-[#5D5145]">
                Streak
              </div>
              <div className="font-mono-ledger text-sm sm:text-base font-bold text-[#235E4E]">
                {Math.max(1, streak)}d
              </div>
            </div>
            <div className="gallery-placard rounded-lg py-1.5 px-1 flex flex-col justify-center">
              <div className="text-[10px] uppercase tracking-wider font-semibold text-[#5D5145]">
                Rank
              </div>
              <div className="text-[11px] font-bold text-[#9E2A2B] leading-tight">
                {summary.rank}
              </div>
            </div>
          </div>

          {/* Earned Calling-Card Badges (plus silhouettes of unearned badges to tempt replay!) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#5D5145]">
                Calling-Card Badges ({summary.badges.length}/4)
              </span>
              {summary.badges.length < 4 && (
                <span className="text-[10px] text-[#741B1C] font-medium">
                  Replay to unlock silhouettes
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {ALL_BADGE_IDS.map((id) => {
                const info = BADGE_CATALOG[id];
                const earned = summary.badges.includes(id);
                return (
                  <div
                    key={id}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded-lg border ${
                      earned
                        ? 'bg-[#FAF6EC] border-[#B6863A] shadow-[0_1px_0_#CBB692]'
                        : 'bg-[#EDE3CF]/65 border-[#D2C2A4] opacity-75'
                    }`}
                  >
                    <BadgeEmblemSvg badge={id} earned={earned} className="w-7 h-7 shrink-0" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="text-xs font-bold text-[#231E1A] truncate">
                          {info.label}
                        </span>
                        {earned && <CheckIcon className="w-3.5 h-3.5 text-[#235E4E] shrink-0" />}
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

          {/* Heist Story Trail */}
          <div className="rounded-xl bg-[#EDE3CF]/75 border border-[#CBB692] px-2.5 py-2">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#5D5145]">
                Heist Story Trail ({summary.beats.length} beats)
              </span>
              {summary.rewindsUsed > 0 && (
                <span className="text-[10px] font-mono-ledger text-[#5D5145]">
                  {summary.rewindsUsed} rewind{summary.rewindsUsed === 1 ? '' : 's'}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-1">
              {summary.beats.map((beat, idx) => (
                <span
                  key={`${beat}-${idx}`}
                  title={`Turn ${idx + 1}: ${BEAT_LABELS[beat]}`}
                  className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[#FAF6EC] border border-[#C5B28F]"
                >
                  <BeatGlyphSvg beat={beat} className="w-4 h-4" />
                </span>
              ))}
            </div>
          </div>

          {/* Community Turn Distribution Histogram (Daily mode) */}
          {level.mode === 'daily' && (
            <div className="rounded-xl bg-[#FAF6EC] border border-[#CBB692] px-3 py-2">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#5D5145] mb-1.5">
                <span>Night Watch Ledger · {community.totalEscapes} Escapes</span>
                <span>{phantomPct}% Phantom</span>
              </div>
              <div className="space-y-1">
                {bars.map((bar) => {
                  const pct = Math.max(8, Math.round((bar.count / maxBarCount) * 100));
                  return (
                    <div key={bar.key} className="grid grid-cols-[62px_1fr_28px] items-center gap-2 text-[11px]">
                      <span
                        className={`font-mono-ledger truncate ${
                          bar.isPlayer ? 'font-bold text-[#9E2A2B]' : 'text-[#5D5145]'
                        }`}
                      >
                        {bar.label}
                      </span>
                      <div className="h-3.5 rounded bg-[#E6DAC2] overflow-hidden p-0.5">
                        <div
                          className={`h-full rounded-sm transition-all ${
                            bar.isPlayer ? 'bg-[#9E2A2B]' : 'bg-[#B6863A]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono-ledger text-right text-[10px] text-[#5D5145]">
                        {bar.count}
                      </span>
                    </div>
                  );
                })}
              </div>

              {leaderboard.length > 0 && (
                <div className="mt-2 pt-1.5 border-t border-[#DFD1B6] flex items-center gap-1.5 flex-wrap text-[10px] text-[#5D5145]">
                  <span className="font-bold uppercase shrink-0">Fastest Paws:</span>
                  {leaderboard.slice(0, 3).map((entry) => (
                    <span
                      key={`${entry.username}-${entry.thiefNumber}`}
                      className="px-1.5 py-0.5 rounded bg-[#EDE3CF] text-[#231E1A] font-medium"
                    >
                      u/{entry.username} · {entry.turns}t
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Status Feedback Banner */}
          {feedbackMsg && (
            <div className="px-3 py-1.5 rounded-lg bg-[#235E4E]/12 border border-[#235E4E]/45 text-xs font-medium text-[#174236]">
              {feedbackMsg}
            </div>
          )}

          {/* Primary & Secondary Calling-Card Actions */}
          <div className="space-y-2 pt-0.5">
            {level.mode === 'daily' ? (
              <button
                type="button"
                disabled={busyAction !== null || summary.sharedToComments}
                onClick={() => {
                  void handleShare();
                }}
                className="w-full py-2.5 px-4 rounded-xl btn-velvet font-bold text-sm flex items-center justify-center gap-2"
              >
                <ShareIcon className="w-4 h-4" />
                <span>
                  {summary.sharedToComments
                    ? 'Calling Card Left in Thread Comments'
                    : busyAction === 'share'
                      ? 'Leaving Calling Card...'
                      : 'Leave Calling Card in Comments'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onPlayVault}
                className="w-full py-2.5 px-4 rounded-xl btn-velvet font-bold text-sm flex items-center justify-center gap-2"
              >
                <VaultIcon className="w-4 h-4" />
                <span>Generate Next Practice Vault Wing</span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  void handleCopy();
                }}
                className="py-2 px-3 rounded-xl btn-brass text-xs font-bold flex items-center justify-center gap-1.5"
              >
                {copied ? <CheckIcon className="w-4 h-4 text-[#235E4E]" /> : <CopyIcon className="w-4 h-4" />}
                <span>{copied ? 'Dossier Copied' : 'Copy Heist Dossier'}</span>
              </button>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => {
                  void handleFlair();
                }}
                className="py-2 px-3 rounded-xl btn-brass text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <FlairIcon className="w-4 h-4 text-[#9E2A2B]" />
                <span className="truncate">
                  {equippedFlair ? 'Update Thief Flair' : 'Equip Thief Flair'}
                </span>
              </button>
            </div>

            {/* Compact Footer Links */}
            <div className="pt-1 flex items-center justify-between gap-2 text-xs font-semibold text-[#5D5145]">
              <button
                type="button"
                onClick={onReplay}
                className="inline-flex items-center gap-1 hover:text-[#231E1A] py-1 px-1.5 rounded"
              >
                <ResetIcon className="w-3.5 h-3.5" />
                <span>Replay for Badges</span>
              </button>
              <button
                type="button"
                onClick={onOpenArchive}
                className="inline-flex items-center gap-1 hover:text-[#231E1A] py-1 px-1.5 rounded"
              >
                <ArchiveIcon className="w-3.5 h-3.5" />
                <span>Past Heists</span>
              </button>
              <button
                type="button"
                onClick={onPlayVault}
                className="inline-flex items-center gap-1 hover:text-[#231E1A] py-1 px-1.5 rounded"
              >
                <VaultIcon className="w-3.5 h-3.5" />
                <span>Practice Vault</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
