import React, { useState } from 'react';
import {
  Medal,
  FileText,
  Printer,
  ShieldCheck,
  Buildings,
  ClockCounterClockwise,
  WarningOctagon,
  CheckCircle,
  Flame,
  Trophy,
  Gift,
} from '@phosphor-icons/react';
import type { GamificationState, LeaderboardEntry, RelayDonation } from '../types';
import type { TranslationPack } from '../data/translations';
import { PlateRelayLogo } from './PlateRelayLogo';

interface CommunityScreenProps {
  t: TranslationPack;
  gamification: GamificationState;
  donations: RelayDonation[];
  leaderboard: LeaderboardEntry[];
  currentUserId: string;
  activeDonation: RelayDonation | null;
  volunteerName: string;
  areaLabel: string;
  onCompleteLesson: () => void;
  onResetLesson?: () => void;
}

export const CommunityScreen: React.FC<CommunityScreenProps> = ({
  t,
  gamification,
  donations,
  leaderboard,
  currentUserId,
  activeDonation,
  volunteerName,
  areaLabel,
  onCompleteLesson,
}) => {
  const [showCvLetter, setShowCvLetter] = useState(false);
  const [showDonorCsr, setShowDonorCsr] = useState(false);

  const progressRatio = Math.min(
    1,
    gamification.neighbourhoodConfirmedPlates / Math.max(1, gamification.neighbourhoodGoalPlates)
  );
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  // Dynamically aggregate confirmed batches by donor
  const confirmedBatches = donations.filter(
    (d) => d.stage === 'ready_for_neighbour' || d.stage === 'collected'
  );
  const donorTotals = confirmedBatches.reduce<Record<string, { portions: number; posts: number }>>(
    (acc, batch) => {
      const existing = acc[batch.donorName] || { portions: 0, posts: 0 };
      acc[batch.donorName] = {
        portions: existing.portions + batch.portionsConfirmed,
        posts: existing.posts + 1,
      };
      return acc;
    },
    {}
  );
  const donorSummaryEntries = Object.entries(donorTotals);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-medium tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">
          {t.community.heading}
        </h1>
        <p className="text-sm text-[#5e554a] mt-2">{t.common.noRankingsNote}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left column: Weekly Mission + Care Points & Badges */}
        <div className="md:col-span-7 space-y-6">
          {/* Weekly Mission Progress Ring */}
          <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 flex items-center gap-6">
            <div
              className="relative w-24 h-24 shrink-0 flex items-center justify-center"
              role="progressbar"
              aria-label={`Weekly neighbourhood mission: ${gamification.neighbourhoodConfirmedPlates} of ${gamification.neighbourhoodGoalPlates} plates confirmed`}
              aria-valuenow={gamification.neighbourhoodConfirmedPlates}
              aria-valuemin={0}
              aria-valuemax={gamification.neighbourhoodGoalPlates}
            >
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  stroke="#efe9df"
                  strokeWidth="8"
                  fill="none"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  stroke="#15693b"
                  strokeWidth="8"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono tabular-nums text-sm font-medium text-[#1f1b16]">
                  {gamification.neighbourhoodConfirmedPlates}/{gamification.neighbourhoodGoalPlates}
                </span>
                <span className="text-xs text-[#7b7266]">plates</span>
              </div>
            </div>

            <div className="min-w-0 space-y-1">
              <span className="inline-block text-xs font-medium text-[#15693b]">
                {t.community.weeklyMission}
              </span>
              <p className="text-lg font-medium text-[#1f1b16] leading-snug">
                {gamification.neighbourhoodMissionTitle}
              </p>
              <p className="text-sm text-[#5e554a]">
                Only plates confirmed inside the Safe-Until Clock count
              </p>
              <p className="text-xs font-mono tabular-nums text-[#7b7266] pt-1">
                {t.community.thisWeekLabel} · {gamification.neighbourhoodConfirmedPlates} plates shared ·{' '}
                {gamification.hubsServedThisWeek} {gamification.hubsServedThisWeek === 1 ? 'hub' : 'hubs'}
              </p>
            </div>
          </div>

          {/* Personal Points, Streak & Rewards */}
          <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-xl bg-[#15693b] text-[#fde68a] flex items-center justify-center shrink-0">
                  <Trophy className="w-5 h-5" weight="fill" aria-hidden="true" />
                </span>
                <div>
                  <span className="text-xs font-medium text-[#15693b]">
                    {gamification.currentTierTitle}
                  </span>
                  <p className="font-mono tabular-nums text-xl font-semibold text-[#1f1b16]">
                    {gamification.totalPoints} pts
                  </p>
                </div>
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#efe9df] border border-[#1f1b16]/10 text-xs font-mono font-medium text-[#1f1b16]">
                <Flame className="w-4 h-4 text-[#a14d0a]" weight="fill" aria-hidden="true" />
                <span>{gamification.streakDays}-day streak</span>
              </div>
            </div>

            {gamification.nextTierTitle && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[#5e554a]">
                  <span>Next reward: {gamification.nextTierTitle}</span>
                  <span className="font-mono tabular-nums">
                    {gamification.pointsToNextTier} pts to go
                  </span>
                </div>
                <div
                  className="h-2 w-full rounded-full bg-[#efe9df] overflow-hidden"
                  role="progressbar"
                  aria-label="Progress to next reward level"
                  aria-valuenow={gamification.tierProgressPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full rounded-full bg-[#15693b] transition-[width] duration-300"
                    style={{ width: `${gamification.tierProgressPct}%` }}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {gamification.streakRewards.map((sr) => (
                <div
                  key={sr.days}
                  className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                    sr.unlocked
                      ? 'border-[#15693b]/35 bg-[#15693b]/10 text-[#1f1b16]'
                      : 'border-[#1f1b16]/10 bg-[#f7f4ee] text-[#5e554a]'
                  }`}
                >
                  <p className="font-medium flex items-center justify-between gap-1">
                    <span className="flex items-center gap-1.5">
                      <Gift
                        className={`w-4 h-4 shrink-0 ${
                          sr.unlocked ? 'text-[#15693b]' : 'text-[#7b7266]'
                        }`}
                        weight={sr.unlocked ? 'fill' : 'regular'}
                        aria-hidden="true"
                      />
                      <span>{sr.title}</span>
                    </span>
                    {sr.unlocked ? (
                      <CheckCircle className="w-4 h-4 text-[#15693b] shrink-0" weight="fill" aria-hidden="true" />
                    ) : (
                      <span className="font-mono text-[10px] opacity-75">{sr.days}d</span>
                    )}
                  </p>
                  <p className="font-medium text-[#15693b]">
                    Gift: {sr.giftName}
                  </p>
                  <p className="text-[11px] opacity-85 leading-snug">
                    {sr.giftDescription}
                  </p>
                  <p className="font-mono text-[11px] opacity-85">
                    🏅 {sr.badgeName} · +{sr.bonusPoints} pts
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Care Points & Badges */}
          <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-medium text-[#1f1b16] flex items-center gap-2">
                <Medal className="w-4 h-4 text-[#7b7266]" weight="regular" />
                {t.community.careBadges}
              </h2>
              <span className="font-mono tabular-nums text-xs text-[#5e554a]">
                {gamification.carePointsToday}/{gamification.dailyPointsCap} pts today
              </span>
            </div>

            {gamification.carePointsFrozenReason && (
              <div className="rounded-lg bg-[#fef2f2] border border-[#dc2626]/20 p-3 text-xs text-[#7f1d1d] flex items-start gap-2">
                <WarningOctagon className="w-4 h-4 text-[#dc2626] shrink-0 mt-0.5" weight="regular" />
                <span>{gamification.carePointsFrozenReason}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {gamification.badges.map((badge) => (
                <div
                  key={badge.id}
                  className={`p-4 rounded-xl border text-xs ${
                    badge.earned
                      ? 'border-[#15693b]/25 bg-[#f7f4ee] text-[#1f1b16]'
                      : 'border-[#1f1b16]/10 bg-[#f7f4ee] text-[#5e554a]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-sm text-[#1f1b16]">{badge.name}</span>
                    {badge.earned ? (
                      <CheckCircle className="w-4 h-4 text-[#15693b] shrink-0" weight="fill" />
                    ) : badge.category ? (
                      <span className="px-2 py-0.5 rounded-full bg-[#efe9df] text-[10px] font-mono text-[#5e554a]">
                        {badge.category}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs text-[#5e554a] mt-1">{badge.description}</p>
                  {badge.id === 'food-handling' && !badge.earned && (
                    <button
                      type="button"
                      onClick={onCompleteLesson}
                      className="pr-btn mt-3 h-9 px-3 rounded-[10px] bg-[#15693b] text-[#fdfbf7] text-xs font-medium"
                    >
                      Complete lesson
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Points Leaderboard */}
          <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-medium text-[#1f1b16] flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#a14d0a]" weight="fill" aria-hidden="true" />
                <span>Points Leaderboard</span>
              </h2>
              <span className="text-xs font-mono text-[#5e554a]">
                {leaderboard.length} {leaderboard.length === 1 ? 'helper' : 'helpers'}
              </span>
            </div>

            <div className="space-y-2">
              {leaderboard.map((entry, index) => {
                const isMe = entry.userId === currentUserId;
                const rank = index + 1;
                return (
                  <div
                    key={entry.userId}
                    className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 ${
                      isMe
                        ? 'border-[#15693b]/40 bg-[#15693b]/8'
                        : 'border-[#1f1b16]/10 bg-[#f7f4ee]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-full font-mono text-xs font-semibold flex items-center justify-center shrink-0 ${
                          rank === 1
                            ? 'bg-[#fde68a] text-[#78350f]'
                            : rank === 2
                            ? 'bg-[#e5e0d5] text-[#1f1b16]'
                            : rank === 3
                            ? 'bg-[#fed7aa] text-[#7c2d12]'
                            : 'bg-[#efe9df] text-[#5e554a]'
                        }`}
                      >
                        #{rank}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#1f1b16] flex items-center gap-1.5 truncate">
                          <span className="truncate">{entry.displayName}</span>
                          {isMe && (
                            <span className="px-1.5 py-0.5 rounded bg-[#15693b] text-[#fdfbf7] text-[10px] font-medium shrink-0">
                              You
                            </span>
                          )}
                          {entry.isGuest && !isMe && (
                            <span className="px-1.5 py-0.5 rounded bg-[#efe9df] text-[#5e554a] text-[10px] font-mono shrink-0">
                              Guest
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-[#5e554a] flex items-center gap-2">
                          <span>{entry.currentTierTitle}</span>
                          <span>·</span>
                          <span>{entry.streakDays}d streak</span>
                          <span>·</span>
                          <span>{entry.badgesCount} badges</span>
                        </p>
                      </div>
                    </div>

                    <span className="font-mono tabular-nums text-sm font-semibold text-[#15693b] shrink-0">
                      {entry.totalPoints} pts
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right column: Volunteer Passport + Donor Statement + Handover Log */}
        <div className="md:col-span-5 space-y-6">
          <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-[#1f1b16] flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#7b7266]" weight="regular" />
                  {t.community.volunteerPassport}
                </p>
                <p className="font-mono tabular-nums text-2xl font-medium text-[#15693b] mt-1">
                  {gamification.verifiedHours} {t.community.verifiedHours}
                </p>
                <p className="text-xs text-[#5e554a] mt-1">{t.common.volunteerRecordedNote}</p>
              </div>
              <button
                type="button"
                aria-expanded={showCvLetter}
                onClick={() => setShowCvLetter((v) => !v)}
                className="pr-btn h-11 px-4 rounded-[10px] bg-[#15693b] text-[#fdfbf7] text-xs font-medium hover:bg-[#115530]"
              >
                {showCvLetter ? 'Close' : t.community.downloadLetter}
              </button>
            </div>

            {showCvLetter && (
              <div className="rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-4 text-xs space-y-3">
                <div className="flex items-center justify-between border-b border-[#1f1b16]/10 pb-2">
                  <span className="inline-flex items-center gap-2 font-medium text-[#1f1b16]">
                    <PlateRelayLogo size={20} />
                    Verified Volunteer Hours
                  </span>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg bg-[#fdfbf7] border border-[#1f1b16]/15 text-xs font-medium text-[#1f1b16]"
                  >
                    <Printer className="w-4 h-4 text-[#7b7266]" weight="regular" /> Print
                  </button>
                </div>
                <p className="text-[#1f1b16] leading-relaxed">
                  <span className="font-medium">{volunteerName}</span> completed{' '}
                  <span className="font-medium">
                    {gamification.verifiedHours} hub-confirmed hours
                  </span>{' '}
                  of food relay in {areaLabel} via Plate Relay.
                </p>
                <p className="text-xs text-[#5e554a]">
                  Volunteer-recorded hours for CV reference · Not a government certificate
                </p>
              </div>
            )}

            <div className="pt-3 border-t border-[#1f1b16]/10 flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-[#1f1b16] flex items-center gap-2">
                <Buildings className="w-4 h-4 text-[#7b7266]" weight="regular" />
                {t.community.donorStatement}
              </span>
              <button
                type="button"
                aria-expanded={showDonorCsr}
                onClick={() => setShowDonorCsr((v) => !v)}
                className="pr-btn h-10 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#fdfbf7] text-xs font-medium text-[#1f1b16] hover:bg-[#efe9df]"
              >
                {showDonorCsr ? 'Close' : 'View'}
              </button>
            </div>

            {showDonorCsr && (
              <div className="rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-3 text-xs text-[#1f1b16] space-y-2">
                {donorSummaryEntries.length === 0 ? (
                  <p className="text-[#5e554a]">
                    No hub-confirmed donor batches recorded yet in this session.
                  </p>
                ) : (
                  donorSummaryEntries.map(([donor, stats]) => (
                    <div key={donor} className="space-y-0.5">
                      <p className="font-medium">{donor} — Verified Summary</p>
                      <p className="text-[#5e554a]">
                        {stats.portions} confirmed portions shared inside the Safe-Until Clock across{' '}
                        {stats.posts} {stats.posts === 1 ? 'post' : 'posts'}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Handover Log */}
          <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-[#1f1b16] flex items-center gap-2">
                <ClockCounterClockwise className="w-4 h-4 text-[#7b7266]" weight="regular" />
                Handover log
              </h2>
              <span className="text-xs text-[#5e554a] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#15693b]" weight="regular" />
                Time-stamped
              </span>
            </div>

            {!activeDonation || activeDonation.handoverLog.length === 0 ? (
              <p className="text-xs text-[#5e554a]">
                No handover events recorded yet. Post a batch to start the timestamped audit trail.
              </p>
            ) : (
              <ol className="space-y-3 border-l border-[#1f1b16]/15 pl-4 ml-1">
                {activeDonation.handoverLog.map((entry) => (
                  <li key={entry.id} className="text-xs relative">
                    <span className="absolute -left-5 top-1 w-2 h-2 rounded-full bg-[#15693b] ring-4 ring-[#fdfbf7]" />
                    <div className="flex items-center gap-2">
                      <span className="font-mono tabular-nums text-xs text-[#5e554a]">
                        {entry.timestamp}
                      </span>
                      <span className="font-medium text-[#1f1b16]">{entry.action}</span>
                    </div>
                    <p className="text-xs text-[#5e554a] mt-0.5">{entry.detail}</p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
