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
  const { copy } = useLanguageCopy();
  const screenRef = useRef<HTMLDivElement | null>(null);

  const myIndex = leaderboard.findIndex((e) => e.userId === currentUserId);
  const myRank = myIndex >= 0
    ? leaderboard.filter((entry) => entry.totalPoints > leaderboard[myIndex].totalPoints).length + 1
    : leaderboard.length + 1;
  const me = myIndex >= 0 ? leaderboard[myIndex] : null;
  const topScore = Math.max(1, leaderboard[0]?.totalPoints || 1);

  const filtered = leaderboard;
  useScreenCardEffects(screenRef, []);

  return (
    <div ref={screenRef} className="pr-leaderboard-screen max-w-6xl mx-auto space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-mono font-medium text-[#15693b]">
            <Trophy className="w-4 h-4" weight="fill" aria-hidden="true" />
            {copy.leaderboardExtra.liveStandings} · {areaLabel.toUpperCase()}
          </span>
          <h1 className="text-2xl sm:text-[1.75rem] font-semibold tracking-[-0.025em] leading-[1.15] text-[#1f1b16] mt-1">
            {copy.leaderboardExtra.heading}
          </h1>
          <p className="text-sm sm:text-base text-[#5e554a] mt-1">
            {copy.leaderboardExtra.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToCommunity}
          className="pr-btn h-10 px-4 rounded-xl border border-[#1f1b16]/15 bg-[#fffdf7] text-sm font-medium text-[#1f1b16] hover:bg-[#efe9df] inline-flex items-center gap-1.5"
        >
          <span>{copy.leaderboardExtra.badgesBtn}</span>
          <ArrowUpRight className="w-4 h-4 text-[#15693b]" weight="bold" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Details Card — Matched to Right Card Surface & Border */}
        <section
          aria-label={copy.leaderboardExtra.rankLabel}
          className="lg:col-span-5 pr-leaderboard-personal rounded-2xl bg-[#fffdf7] text-[#17452f] border border-[#e9e1d2] p-5 space-y-4 shadow-[0_6px_18px_rgba(36,55,35,0.05)]"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-xl bg-[#e7f2e4] text-[#17613d] flex flex-col items-center justify-center shrink-0">
              <span className="text-xs font-mono uppercase tracking-wide opacity-85">
                {copy.leaderboardExtra.rankLabel}
              </span>
              <span className="font-mono text-2xl font-bold leading-none mt-0.5">#{myRank}</span>
            </div>
            <div className="min-w-0 space-y-1">
              <p className="text-lg sm:text-xl font-semibold text-[#17452f] leading-snug break-words">
                {me ? me.displayName : copy.roles.personalSubtitle}
              </p>
              <p className="text-sm text-[#5e554a] leading-snug">
                {myRank === 1 ? copy.leaderboardExtra.leadingMsg : copy.leaderboardExtra.moveUpMsg}
              </p>
            </div>
          </div>

          <div className="pr-leaderboard-stats grid grid-cols-2 gap-3">
            <div className="pr-leaderboard-stat rounded-xl bg-[#f6f4eb] border border-[#e9e1d2] px-3.5 py-3 text-center">
              <span className="block text-xs font-mono uppercase tracking-wide text-[#5e554a]">
                {copy.leaderboardExtra.scoreLabel}
              </span>
              <span className="font-mono text-xl font-bold text-[#17613d] mt-1 block">
                {me?.totalPoints ?? 0} {copy.leaderboardExtra.ptsWord}
              </span>
            </div>
            <div className="pr-leaderboard-stat rounded-xl bg-[#e7f2e4] border border-[#d7e7d4] px-3.5 py-3 text-center">
              <span className="block text-xs font-mono uppercase tracking-wide text-[#5e554a]">
                {copy.leaderboardExtra.streakLabel}
              </span>
              <span className="font-mono text-xl font-bold text-[#c46a17] mt-1 block">
                {me?.streakDays ?? 0}{copy.header.dayShort}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onGoToShareFood}
            className="pr-leaderboard-earn pr-btn h-11 w-full px-4 rounded-xl bg-[#15693b] text-[#fdfbf7] text-sm sm:text-base font-semibold hover:bg-[#115530]"
          >
            {copy.leaderboardExtra.earnPtsBtn}
          </button>
        </section>

        {/* Right Leaderboard List Card — Forced Single-Column Full-Width Rows */}
        <section className="lg:col-span-7 pr-leaderboard-list-card rounded-2xl border border-[#e9e1d2] bg-[#fffdf7] p-4 sm:p-5 space-y-3 shadow-[0_6px_18px_rgba(36,55,35,0.05)] min-w-0">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base sm:text-lg font-semibold text-[#1f1b16] flex items-center gap-2">
              <Sparkle className="w-4 h-4 text-[#15693b]" weight="fill" aria-hidden="true" />
              <span>{copy.leaderboardExtra.allHelpersHeading}</span>
            </h2>

            <span className="text-sm font-mono text-[#5e554a]">{filtered.length}</span>
          </div>

          <div
            style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
            className="pr-leaderboard-list-scroll w-full"
          >
            {filtered.length === 0 ? (
              <p className="text-sm sm:text-base text-[#5e554a] py-6 text-center">
                {copy.leaderboardExtra.emptyFilter}
              </p>
            ) : (
              filtered.map((entry) => {
                const globalRank = leaderboard.filter((candidate) => candidate.totalPoints > entry.totalPoints).length + 1;
                const isMe = entry.userId === currentUserId;
                const barPct = Math.min(100, Math.max(0, Math.round((entry.totalPoints / topScore) * 100)));
                return (
                  <div
                    key={entry.userId}
                    style={{ width: '100%', maxWidth: '100%' }}
                    className={`pr-card pr-card-interactive pr-card-anim rounded-xl border px-4 py-3 space-y-2 ${
                      isMe
                        ? 'border-[#15693b]/45 bg-[#15693b]/8'
                        : 'border-[#1f1b16]/10 bg-[#f7f4ee]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 w-full">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span
                          className={`w-9 h-9 rounded-full font-mono text-sm font-bold flex items-center justify-center shrink-0 ${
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
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm sm:text-base font-semibold text-[#1f1b16]">
                              {entry.displayName}
                            </span>
                            {isMe && (
                              <span className="px-2 py-0.5 rounded bg-[#15693b] text-[#fdfbf7] text-xs font-medium shrink-0">
                                {copy.leaderboardExtra.youTag}
                              </span>
                            )}
                            {entry.isGuest && !isMe && (
                              <span className="px-2 py-0.5 rounded bg-[#efe9df] text-[#5e554a] text-xs font-mono shrink-0">
                                {copy.leaderboardExtra.guestTag}
                              </span>
                            )}
                          </div>
                          <p className="text-xs sm:text-sm text-[#5e554a] mt-0.5">
                            {entry.streakDays}
                            {copy.header.dayShort} {copy.leaderboardExtra.streakLabel}
                          </p>
                        </div>
                      </div>

                      <span className="font-mono tabular-nums text-sm sm:text-base font-bold text-[#15693b] shrink-0 whitespace-nowrap">
                        {entry.totalPoints} {copy.leaderboardExtra.ptsWord}
                      </span>
                    </div>

                    <div className="h-2 w-full rounded-full bg-[#efe9df] overflow-hidden">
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
    </div>
  );
};
