import React, { useRef } from 'react';
import {
  Trophy,

  ArrowUpRight,
  Sparkle,
} from '@phosphor-icons/react';
import type { LeaderboardEntry } from '../types';
import { useScreenCardEffects } from '../logic/useScreenCardEffects';
import { useLanguageCopy } from '../logic/languageContext';

interface LeaderboardScreenProps {
  leaderboard: LeaderboardEntry[];
  currentUserId: string;
  areaLabel: string;
  onGoToCommunity: () => void;
  onGoToShareFood: () => void;
}

export const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({
  leaderboard,
  currentUserId,
  areaLabel,
  onGoToCommunity,
  onGoToShareFood,
}) => {
  const { copy, translate } = useLanguageCopy();
  const screenRef = useRef<HTMLDivElement | null>(null);

  const myIndex = leaderboard.findIndex((e) => e.userId === currentUserId);
  const myRank = myIndex >= 0 ? myIndex + 1 : leaderboard.length + 1;
  const me = myIndex >= 0 ? leaderboard[myIndex] : null;
  const topScore = Math.max(1, leaderboard[0]?.totalPoints || 1);

  const filtered = leaderboard;
  useScreenCardEffects(screenRef, []);

  return (
    <div ref={screenRef} className="pr-leaderboard-screen max-w-5xl mx-auto space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-mono font-medium text-[#15693b]">
            <Trophy className="w-3.5 h-3.5" weight="fill" aria-hidden="true" />
            {copy.leaderboardExtra.liveStandings} · {areaLabel.toUpperCase()}
          </span>
          <h1 className="text-2xl sm:text-[1.65rem] font-semibold tracking-[-0.025em] leading-[1.1] text-[#1f1b16] mt-1">
            {copy.leaderboardExtra.heading}
          </h1>
          <p className="text-xs sm:text-sm text-[#5e554a] mt-1">
            {copy.leaderboardExtra.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToCommunity}
          className="pr-btn h-9 px-3 rounded-lg border border-[#1f1b16]/15 bg-[#fdfbf7] text-xs font-medium text-[#1f1b16] hover:bg-[#efe9df] inline-flex items-center gap-1.5"
        >
          <span>{copy.leaderboardExtra.badgesBtn}</span>
          <ArrowUpRight className="w-4 h-4 text-[#15693b]" weight="bold" aria-hidden="true" />
        </button>
      </div>

      {/* Personal Standing Banner */}
      <section
        aria-label={copy.leaderboardExtra.rankLabel}
        className="pr-leaderboard-personal rounded-2xl bg-[#fffdf7] text-[#17452f] border border-[#e9e1d2] p-3 sm:px-4 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[0_5px_16px_rgba(36,55,35,0.05)]"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-[#e7f2e4] text-[#17613d] flex flex-col items-center justify-center shrink-0">
            <span className="text-[10px] font-mono uppercase opacity-80">{copy.leaderboardExtra.rankLabel}</span>
            <span className="font-mono text-xl font-bold leading-none">#{myRank}</span>
          </div>
          <div className="min-w-0 space-y-1">
            <p className="text-base sm:text-lg font-semibold text-[#17452f] truncate">
              {me ? me.displayName : copy.roles.personalSubtitle}
            </p>
            <p className="text-xs text-[#68776b]">
              {myRank === 1 ? copy.leaderboardExtra.leadingMsg : copy.leaderboardExtra.moveUpMsg}
            </p>
          </div>
        </div>

        <div className="pr-leaderboard-stats grid grid-cols-3 sm:flex sm:items-center gap-2 sm:gap-2.5 w-full sm:w-auto sm:flex-wrap">
          <div className="pr-leaderboard-stat rounded-lg bg-[#f6f4eb] border border-[#e9e1d2] px-2 py-1.5 text-center min-w-0">
            <span className="block text-[10px] font-mono uppercase text-[#738074]">{copy.leaderboardExtra.scoreLabel}</span>
            <span className="font-mono text-base font-bold text-[#17613d]">
              {me?.totalPoints ?? 0} {copy.leaderboardExtra.ptsWord}
            </span>
          </div>
          <div className="pr-leaderboard-stat rounded-lg bg-[#e7f2e4] border border-[#d7e7d4] px-2 py-1.5 text-center min-w-0">
            <span className="block text-[10px] font-mono uppercase text-[#aaa398]">{copy.leaderboardExtra.streakLabel}</span>
            <span className="font-mono text-base font-bold text-[#c46a17]">
              {me?.streakDays ?? 0}{copy.header.dayShort}
            </span>
          </div>
          <button
            type="button"
            onClick={onGoToShareFood}
            className="pr-leaderboard-earn pr-btn h-9 px-3 rounded-lg bg-[#15693b] text-[#fdfbf7] text-[11px] sm:text-xs font-semibold hover:bg-[#115530] col-span-1 w-full sm:w-auto"
          >
            {copy.leaderboardExtra.earnPtsBtn}
          </button>
        </div>
      </section>

      {/* Full Filterable Leaderboard List */}
      <section className="pr-leaderboard-list-card rounded-2xl border border-[#e9e1d2] bg-[#fffdf7] p-3 sm:p-4 space-y-2 shadow-[0_6px_18px_rgba(36,55,35,0.05)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#1f1b16] flex items-center gap-2">
            <Sparkle className="w-4 h-4 text-[#15693b]" weight="fill" aria-hidden="true" />
            <span>{copy.leaderboardExtra.allHelpersHeading}</span>
          </h2>

          <p className="text-xs text-[#68776b]">{filtered.length}</p>
        </div>

        <div className="pr-leaderboard-list-scroll space-y-2">
          {filtered.length === 0 ? (
            <p className="text-sm text-[#5e554a] py-4 text-center">
              {copy.leaderboardExtra.emptyFilter}
            </p>
          ) : (
            filtered.map((entry) => {
              const globalRank = leaderboard.findIndex((e) => e.userId === entry.userId) + 1;
              const isMe = entry.userId === currentUserId;
              const barPct = Math.max(4, Math.min(100, Math.round((entry.totalPoints / topScore) * 100)));
              return (
                <div
                  key={entry.userId}
                  className={`pr-card pr-card-interactive pr-card-anim rounded-lg border px-3 py-2 space-y-1.5 ${
                    isMe
                      ? 'border-[#15693b]/45 bg-[#15693b]/8'
                      : 'border-[#1f1b16]/10 bg-[#f7f4ee]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-full font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                          globalRank === 1
                            ? 'bg-[#fde68a] text-[#78350f]'
                            : globalRank === 2
                            ? 'bg-[#e5e0d5] text-[#1f1b16]'
                            : globalRank === 3
                            ? 'bg-[#fed7aa] text-[#7c2d12]'
                            : 'bg-[#efe9df] text-[#5e554a]'
                        }`}
                      >
                        #{globalRank}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1f1b16] flex items-center gap-1.5 truncate">
                          <span className="truncate">{entry.displayName}</span>
                          {isMe && (
                            <span className="px-1.5 py-0.5 rounded bg-[#15693b] text-[#fdfbf7] text-[10px] font-medium shrink-0">
                              {copy.leaderboardExtra.youTag}
                            </span>
                          )}
                          {entry.isGuest && !isMe && (
                            <span className="px-1.5 py-0.5 rounded bg-[#efe9df] text-[#5e554a] text-[10px] font-mono shrink-0">
                              {copy.leaderboardExtra.guestTag}
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-[#5e554a] flex items-center gap-2 flex-wrap">
                          <span>{entry.streakDays}{copy.header.dayShort} {copy.leaderboardExtra.streakLabel}</span>
                        </p>
                      </div>
                    </div>

                    <span className="font-mono tabular-nums text-sm font-bold text-[#15693b] shrink-0">
                      {entry.totalPoints} {copy.leaderboardExtra.ptsWord}
                    </span>
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-[#efe9df] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-[width] duration-300 ${
                        isMe ? 'bg-[#15693b]' : 'bg-[#d97706]'
                      }`}
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
};
