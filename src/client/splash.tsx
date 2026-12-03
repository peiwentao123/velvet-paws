import './index.css';

import { StrictMode, useEffect, useState, type MouseEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { requestExpandedMode } from '@devvit/web/client';
import { formatHeistNumber, getDailyHeist, getTodayDateKey } from '../shared/engine';
import type { InitResponse } from '../shared/types';
import { fetchInit, getSafeUsername } from './api';
import { CheckIcon, SealIcon } from './components/Icons';
import {
  GuardSvg,
  LupawCatSvg,
  RelicSvg,
  SkylightRopeSvg,
} from './components/MuseumSprites';

export function SplashApp() {
  const fallbackDate = getTodayDateKey();
  const [initData, setInitData] = useState<InitResponse | null>(null);
  const username = getSafeUsername();

  useEffect(() => {
    let active = true;
    void fetchInit().then((res) => {
      if (active) {
        setInitData(res);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const level = initData?.level ?? getDailyHeist(fallbackDate);
  const heistNo = formatHeistNumber(level.heistNumber);
  const totalEscapes = initData?.community.totalEscapes ?? 43;
  const phantomPct =
    initData && initData.community.totalEscapes > 0
      ? Math.round((initData.community.phantomCount / initData.community.totalEscapes) * 100)
      : 34;
  const solvedRun = initData?.completion;

  const handleEnterHeist = (e: MouseEvent<HTMLButtonElement>) => {
    try {
      void requestExpandedMode(e.nativeEvent, 'game');
    } catch {
      window.location.href = './game.html';
    }
  };

  return (
    <div className="h-full w-full museum-wall-bg flex items-center justify-center p-2.5 sm:p-4 overflow-hidden">
      {/* Midnight Museum Exhibition / Wanted Poster */}
      <div className="w-full max-w-[460px] rounded-2xl bg-[#F7F1E5] border-2 border-[#231E1A] shadow-[0_10px_28px_rgba(35,30,26,0.25)] p-3 sm:p-4 flex flex-col justify-between gap-2.5 relative">
        {/* Inner antique-brass hairline border */}
        <div className="pointer-events-none absolute inset-1.5 rounded-xl border border-[#B6863A]/70" />

        {/* Top Exhibition Masthead */}
        <div className="relative z-10 flex items-center justify-between gap-2 border-b border-[#D5C3A3] pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <SealIcon className="w-7 h-7 shrink-0" />
            <div className="min-w-0">
              <div className="text-[10px] sm:text-[11px] font-extrabold tracking-[0.16em] uppercase text-[#9E2A2B] truncate">
                VELVET PAWS · HEIST NO. {heistNo}
              </div>
              <div className="text-[11px] text-[#5D5145] font-medium truncate">
                {level.wingName} · {level.dateKey}
              </div>
            </div>
          </div>

          {solvedRun ? (
            <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#235E4E] text-[#FDF9F0] text-[10px] font-bold">
              <CheckIcon className="w-3 h-3" />
              <span>Escaped {solvedRun.turns}t</span>
            </span>
          ) : (
            <span className="shrink-0 px-2 py-0.5 rounded-full bg-[#EDE3CF] border border-[#B6863A] text-[10px] font-bold text-[#231E1A]">
              PAR {level.par}
            </span>
          )}
        </div>

        {/* Framed Miniature Gallery Preview Diorama */}
        <div className="relative z-10 museum-brass-frame rounded-xl p-1.5">
          <div className="relative h-32 sm:h-36 rounded-lg border-2 border-[#231E1A] overflow-hidden parquet-light flex items-center justify-between px-3 sm:px-5">
            {/* Subtle parquet checkerboard columns */}
            <div className="pointer-events-none absolute inset-0 grid grid-cols-6 opacity-55">
              <div className="parquet-dark" />
              <div className="parquet-light" />
              <div className="parquet-dark" />
              <div className="parquet-light" />
              <div className="parquet-dark" />
              <div className="parquet-light" />
            </div>

            {/* Warm diagonal guard flashlight cone across center floor */}
            <div
              className="pointer-events-none absolute inset-y-0 right-14 w-28 flashlight-beam animate-spotlight-pulse"
              style={{ clipPath: 'polygon(100% 24%, 0% 0%, 0% 100%, 100% 76%)' }}
            />

            {/* Left: Gentleman Lupaw Prowling */}
            <div className="relative z-10 flex flex-col items-center">
              <div className="w-16 h-16 sm:w-20 sm:h-20 drop-shadow">
                <LupawCatSvg dir="E" hasRelic={Boolean(solvedRun)} />
              </div>
              <span className="px-1.5 py-0.2 rounded bg-[#231E1A] text-[#FDF9F0] text-[9px] font-bold tracking-wider uppercase">
                u/{username}
              </span>
            </div>

            {/* Center: Target Relic under Glass Cloche + Skylight Rope */}
            <div className="relative z-10 flex flex-col items-center -mt-1">
              <div className="w-8 h-8 -mb-2 opacity-90">
                <SkylightRopeSvg unlocked={true} />
              </div>
              <div className="w-16 h-16 sm:w-20 sm:h-20 drop-shadow-md">
                <RelicSvg kind={level.relicIcon} stolen={Boolean(solvedRun)} />
              </div>
            </div>

            {/* Right: Mustachioed French Kepi Guard */}
            <div className="relative z-10 flex flex-col items-center">
              <div className="w-15 h-15 sm:w-18 sm:h-18 drop-shadow">
                <GuardSvg
                  dir="W"
                  kind="patrol"
                  alertTurns={1}
                  stunTurns={0}
                />
              </div>
              <span className="px-1.5 py-0.2 rounded bg-[#FAF6EC] border border-[#231E1A] text-[#231E1A] text-[9px] font-bold">
                Night Watch
              </span>
            </div>
          </div>
        </div>

        {/* Tonight's Target Title & 1-Line Hook */}
        <div className="relative z-10 text-center px-1">
          <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#886022]">
            Tonight’s Prize Exhibit
          </div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-[#231E1A] leading-tight mt-0.5">
            “{level.relicName}”
          </h1>
          <p className="text-xs sm:text-[13px] text-[#4A4036] leading-snug mt-1">
            Outsmart the night watch. Snatch tonight’s relic &amp; vanish up the skylight rope.
          </p>
        </div>

        {/* Community Ledger Strip + Single Unmistakable CTA */}
        <div className="relative z-10 space-y-2">
          <div className="flex items-center justify-center gap-3 text-[11px] font-semibold text-[#5D5145] bg-[#EDE3CF]/80 rounded-lg py-1 px-2.5 border border-[#D4C3A3]">
            <span className="tabular-nums">
              <strong className="text-[#231E1A]">{totalEscapes}</strong> Thieves Escaped
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              <strong className="text-[#235E4E]">{phantomPct}%</strong> Phantom Stealth
            </span>
          </div>

          <button
            type="button"
            onClick={handleEnterHeist}
            className="w-full py-2.5 sm:py-3 px-5 rounded-xl btn-velvet text-sm sm:text-base font-bold tracking-wide flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{solvedRun ? 'Inspect Calling Card & Replay' : 'Drop Down the Rope'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <SplashApp />
    </StrictMode>
  );
}
