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
  LockSimple,
  Sparkle,
  Crown,
} from '@phosphor-icons/react';
import type { GamificationState, LeaderboardEntry, RelayDonation } from '../types';
import type { TranslationPack } from '../data/translations';
import { REWARD_TIERS } from '../logic/gamification';
import { PlateRelayLogo } from './PlateRelayLogo';
import { GameBadgeEmblem } from './GameBadgeEmblem';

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

type BadgeFilter = 'all' | 'earned' | 'scenario' | 'streak_safety';

const STREAK_BADGE_MAP: Record<number, string> = {
  1: 'streak-day-1',
  2: 'streak-2',
  3: 'streak-3',
  7: 'streak-7',
};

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
  const [badgeFilter, setBadgeFilter] = useState<BadgeFilter>('all');

  const progressRatio = Math.min(
    1,
    gamification.neighbourhoodConfirmedPlates / Math.max(1, gamification.neighbourhoodGoalPlates)
  );
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  const earnedBadgesCount = gamification.badges.filter((b) => b.earned).length;
  const filteredBadges = gamification.badges.filter((b) => {
    if (badgeFilter === 'earned') return b.earned;
    if (badgeFilter === 'scenario') return b.category === 'scenario';
    if (badgeFilter === 'streak_safety') {
      return b.category === 'streak' || b.category === 'safety';
    }
    return true;
  });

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

  const myTierIndex = REWARD_TIERS.reduce(
    (best, tier, idx) => (gamification.totalPoints >= tier.minPoints ? idx : best),
    0
  );
  const nextStreakReward = gamification.streakRewards.find((r) => !r.unlocked) || null;
  const streakPctTo7 = Math.min(100, Math.round((gamification.streakDays / 7) * 100));

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-mono font-medium text-[#15693b]">
            <Sparkle className="w-3.5 h-3.5" weight="fill" aria-hidden="true" />
            PLATE RELAY QUEST BOARD · {areaLabel.toUpperCase()}
          </span>
          <h1 className="text-3xl font-semibold tracking-[-0.025em] leading-[1.12] text-[#1f1b16] mt-1">
            {t.community.heading}
          </h1>
          <p className="text-sm text-[#5e554a] mt-1">{t.common.noRankingsNote}</p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#15693b]/25 bg-[#fdfbf7] text-xs font-mono">
          <span className="text-[#5e554a]">Today:</span>
          <span className="font-semibold text-[#15693b]">
            {gamification.carePointsToday}/{gamification.dailyPointsCap} XP
          </span>
        </div>
      </div>

      {/* HERO GAME BOARD BANNER: Player Tier Trail & 7-Day Streak Checkpoints */}
      <section
        aria-label="Player level and streak board"
        className="rounded-2xl bg-[#1c1a18] text-[#efe9de] border border-[#1f1b16]/15 p-4 sm:p-6 space-y-5 sm:space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative shrink-0">
              <GameBadgeEmblem id="tier-hero" earned size={64} />
              <span className="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded-md bg-[#15693b] text-[#fdfbf7] font-mono text-[10px] font-semibold border border-[#1c1a18]">
                LV {myTierIndex + 1}
              </span>
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono uppercase tracking-wider text-[#4cc38a]">
                  {gamification.currentTierTitle}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#262421] border border-[#efe9de]/15 text-[11px] font-mono text-[#fde68a]">
                  {earnedBadgesCount}/{gamification.badges.length} Badges
                </span>
              </div>
              <p className="font-display text-2xl sm:text-3xl font-semibold text-[#fdfbf7] truncate">
                {volunteerName}
              </p>
              <p className="text-xs text-[#aaa398]">
                {gamification.nextTierTitle
                  ? `${gamification.pointsToNextTier} XP needed to reach ${gamification.nextTierTitle}`
                  : 'Maximum Community Champion level unlocked!'}
              </p>
            </div>
          </div>

          {/* Scoreboard Tiles */}
          <div className="grid grid-cols-3 gap-2 sm:gap-2.5 w-full sm:w-auto">
            <div className="rounded-xl bg-[#262421] border border-[#efe9de]/10 px-2.5 py-2.5 sm:px-4 sm:py-3 text-center min-w-0">
              <span className="block text-[10px] font-mono uppercase text-[#aaa398]">Score</span>
              <span className="font-mono tabular-nums text-lg sm:text-xl font-semibold text-[#4cc38a]">
                {gamification.totalPoints}
              </span>
              <span className="block text-[10px] text-[#aaa398]">pts</span>
            </div>
            <div className="rounded-xl bg-[#262421] border border-[#efe9de]/10 px-2.5 py-2.5 sm:px-4 sm:py-3 text-center min-w-0">
              <span className="block text-[10px] font-mono uppercase text-[#aaa398]">Streak</span>
              <span className="font-mono tabular-nums text-lg sm:text-xl font-semibold text-[#fbbf24] inline-flex items-center justify-center gap-1">
                <Flame className="w-4 h-4 text-[#f59e0b]" weight="fill" aria-hidden="true" />
                {gamification.streakDays}d
              </span>
              <span className="block text-[10px] text-[#aaa398]">active</span>
            </div>
            <div className="rounded-xl bg-[#262421] border border-[#efe9de]/10 px-2.5 py-2.5 sm:px-4 sm:py-3 text-center min-w-0">
              <span className="block text-[10px] font-mono uppercase text-[#aaa398]">Relays</span>
              <span className="font-mono tabular-nums text-lg sm:text-xl font-semibold text-[#efe9de]">
                {confirmedBatches.length}
              </span>
              <span className="block text-[10px] text-[#aaa398]">batches</span>
            </div>
          </div>
        </div>

        {/* Interactive Board Track: 5 Tier Checkpoints */}
        <div className="space-y-2.5 pt-2 border-t border-[#efe9de]/10">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#efe9de]">Adventure Level Track</span>
            <span className="font-mono text-[#4cc38a]">{gamification.tierProgressPct}% to next rank</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {REWARD_TIERS.map((tier, idx) => {
              const reached = gamification.totalPoints >= tier.minPoints;
              const isCurrent = idx === myTierIndex;
              return (
                <div
                  key={tier.title}
                  className={`rounded-xl border px-2.5 py-2.5 text-center transition-colors ${
                    idx === REWARD_TIERS.length - 1 ? 'col-span-2 sm:col-span-1' : ''
                  } ${
                    isCurrent
                      ? 'border-[#4cc38a] bg-[#15693b]/30 text-[#fdfbf7]'
                      : reached
                      ? 'border-[#4cc38a]/40 bg-[#262421] text-[#efe9de]'
                      : 'border-[#efe9de]/10 bg-[#171513] text-[#8d867c]'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1 text-[10px] font-mono">
                    {reached ? (
                      <CheckCircle className="w-3.5 h-3.5 text-[#4cc38a]" weight="fill" aria-hidden="true" />
                    ) : (
                      <LockSimple className="w-3 h-3 opacity-70" weight="regular" aria-hidden="true" />
                    )}
                    <span>{tier.minPoints}pt</span>
                  </div>
                  <p className="text-[11px] font-medium leading-tight mt-1 line-clamp-2">
                    {tier.title}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* 7-Day Daily Streak Progress Bar & Pips */}
        <div className="pt-2 border-t border-[#efe9de]/10 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-[#efe9de]">
              Streak Progress ({gamification.streakDays}/7 days · {streakPctTo7}%)
            </span>
            <span className="font-mono text-[#fbbf24]">
              {nextStreakReward
                ? `${Math.max(1, nextStreakReward.days - gamification.streakDays)} more ${
                    nextStreakReward.days - gamification.streakDays === 1 ? 'day' : 'days'
                  } → ${nextStreakReward.giftName}`
                : 'All 7-day gifts unlocked ★'}
            </span>
          </div>

          <div
            className="h-2.5 w-full rounded-full bg-[#262421] border border-[#efe9de]/10 overflow-hidden"
            role="progressbar"
            aria-label={`Streak progress ${gamification.streakDays} of 7 days`}
            aria-valuenow={Math.min(7, gamification.streakDays)}
            aria-valuemin={0}
            aria-valuemax={7}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#d97706] to-[#fbbf24] transition-[width] duration-300"
              style={{ width: `${streakPctTo7}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-1.5 flex-wrap pt-0.5">
            {[1, 2, 3, 4, 5, 6, 7].map((dayNum) => {
              const lit = gamification.streakDays >= dayNum;
              const isMilestone = dayNum === 1 || dayNum === 2 || dayNum === 3 || dayNum === 7;
              return (
                <div
                  key={dayNum}
                  title={`Day ${dayNum}${isMilestone ? ' · Gift milestone' : ''}`}
                  className={`flex-1 min-w-[38px] h-9 rounded-lg border font-mono text-xs flex flex-col items-center justify-center ${
                    lit
                      ? 'border-[#fbbf24]/70 bg-[#b45309]/35 text-[#fde68a]'
                      : isMilestone
                      ? 'border-[#efe9de]/25 bg-[#262421] text-[#cfc7ba]'
                      : 'border-[#efe9de]/10 bg-[#171513] text-[#7c756b]'
                  }`}
                >
                  <span className="leading-none font-semibold">D{dayNum}</span>
                  {isMilestone && (
                    <span className="text-[9px] leading-none mt-0.5">
                      {lit ? '★' : 'gift'}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Game Board Column */}
        <div className="lg:col-span-7 space-y-6">
          {/* STREAK QUEST PATH & GIFT CHESTS */}
          <section className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-[#1f1b16] flex items-center gap-2">
                  <Flame className="w-5 h-5 text-[#c2410c]" weight="fill" aria-hidden="true" />
                  <span>Streak Trail &amp; Gift Chests</span>
                </h2>
                <p className="text-xs text-[#5e554a] mt-0.5">
                  Relay food on consecutive days to unlock bonus XP and partner gift rewards
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#fffbeb] border border-[#b45309]/25 text-xs font-mono font-medium text-[#a14d0a]">
                {gamification.streakRewards.filter((s) => s.unlocked).length}/
                {gamification.streakRewards.length} Gifts Unlocked
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {gamification.streakRewards.map((sr) => {
                const emblemId = STREAK_BADGE_MAP[sr.days] || 'streak-day-1';
                const currentDays = Math.min(gamification.streakDays, sr.days);
                const progressPct = Math.min(100, Math.round((currentDays / sr.days) * 100));
                const daysRemaining = Math.max(0, sr.days - gamification.streakDays);
                return (
                  <div
                    key={sr.days}
                    className={`rounded-2xl border p-4 flex items-start gap-3.5 transition-all ${
                      sr.unlocked
                        ? 'border-[#15693b]/35 bg-[#15693b]/8 text-[#1f1b16]'
                        : 'border-[#1f1b16]/10 bg-[#f7f4ee] text-[#5e554a]'
                    }`}
                  >
                    <div className="shrink-0 flex flex-col items-center gap-1">
                      <GameBadgeEmblem id={emblemId} earned={sr.unlocked} size={52} />
                      <span
                        className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-semibold ${
                          sr.unlocked
                            ? 'bg-[#15693b] text-[#fdfbf7]'
                            : 'bg-[#efe9df] text-[#5e554a]'
                        }`}
                      >
                        +{sr.bonusPoints} pts
                      </span>
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#1f1b16] truncate">
                          {sr.title}
                        </span>
                        {sr.unlocked ? (
                          <CheckCircle
                            className="w-4 h-4 text-[#15693b] shrink-0"
                            weight="fill"
                            aria-hidden="true"
                          />
                        ) : (
                          <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[#efe9df] text-[#5e554a] shrink-0">
                            {currentDays}/{sr.days}d
                          </span>
                        )}
                      </div>

                      <div
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium ${
                          sr.unlocked
                            ? 'bg-[#fde68a]/55 text-[#78350f] border border-[#b45309]/25'
                            : 'bg-[#efe9df] text-[#5e554a]'
                        }`}
                      >
                        <Gift className="w-3.5 h-3.5 shrink-0" weight="fill" aria-hidden="true" />
                        <span>{sr.giftName}</span>
                      </div>

                      <p className="text-xs text-[#5e554a] leading-snug">{sr.giftDescription}</p>

                      <div className="pt-1 space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-mono">
                          <span className={sr.unlocked ? 'text-[#15693b] font-semibold' : 'text-[#5e554a]'}>
                            {sr.unlocked
                              ? `Unlocked (${sr.days}/${sr.days}d)`
                              : `${daysRemaining} more ${daysRemaining === 1 ? 'day' : 'days'} to unlock`}
                          </span>
                          <span className="text-[#5e554a]">{progressPct}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[#efe9df] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-[width] duration-300 ${
                              sr.unlocked ? 'bg-[#15693b]' : 'bg-[#d97706]'
                            }`}
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* TROPHY & ACHIEVEMENT EMBLEM GALLERY */}
          <section className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-[#1f1b16] flex items-center gap-2">
                  <Medal className="w-5 h-5 text-[#15693b]" weight="fill" aria-hidden="true" />
                  <span>Achievement Badges &amp; Emblems</span>
                </h2>
                <p className="text-xs text-[#5e554a] mt-0.5">
                  Collect role emblems for donating, delivering, receiving &amp; safe streak keeping
                </p>
              </div>
              <span className="font-mono tabular-nums text-xs font-medium px-2.5 py-1 rounded-lg bg-[#efe9df] text-[#1f1b16]">
                {earnedBadgesCount}/{gamification.badges.length} collected
              </span>
            </div>

            {gamification.carePointsFrozenReason && (
              <div className="rounded-xl bg-[#fef2f2] border border-[#dc2626]/20 p-3 text-xs text-[#7f1d1d] flex items-start gap-2">
                <WarningOctagon className="w-4 h-4 text-[#dc2626] shrink-0 mt-0.5" weight="regular" />
                <span>{gamification.carePointsFrozenReason}</span>
              </div>
            )}

            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter badges">
              {[
                { id: 'all', label: `All (${gamification.badges.length})` },
                { id: 'earned', label: `Unlocked (${earnedBadgesCount})` },
                { id: 'scenario', label: 'Role Milestones' },
                { id: 'streak_safety', label: 'Streaks & Safety' },
              ].map((tabItem) => (
                <button
                  key={tabItem.id}
                  type="button"
                  role="tab"
                  aria-selected={badgeFilter === tabItem.id}
                  onClick={() => setBadgeFilter(tabItem.id as BadgeFilter)}
                  className={`h-8 px-3 rounded-lg text-xs font-medium border transition-colors ${
                    badgeFilter === tabItem.id
                      ? 'bg-[#1f1b16] text-[#fdfbf7] border-[#1f1b16]'
                      : 'bg-[#f7f4ee] text-[#5e554a] border-[#1f1b16]/10 hover:bg-[#efe9df]'
                  }`}
                >
                  {tabItem.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {filteredBadges.map((badge) => (
                <div
                  key={badge.id}
                  className={`relative rounded-2xl border p-4 flex items-center gap-3.5 transition-all ${
                    badge.earned
                      ? 'border-[#15693b]/35 bg-[#fdfbf7] text-[#1f1b16] shadow-xs'
                      : 'border-[#1f1b16]/10 bg-[#f7f4ee] text-[#5e554a]'
                  }`}
                >
                  <div className="shrink-0">
                    <GameBadgeEmblem id={badge.id} earned={badge.earned} size={56} />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-[#1f1b16] truncate">
                        {badge.name}
                      </span>
                      {badge.earned ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#15693b]/15 text-[#15693b] text-[10px] font-mono font-semibold shrink-0">
                          <CheckCircle className="w-3 h-3" weight="fill" aria-hidden="true" />
                          EARNED
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#efe9df] text-[#5e554a] text-[10px] font-mono shrink-0">
                          <LockSimple className="w-3 h-3" weight="regular" aria-hidden="true" />
                          {badge.category || 'locked'}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[#5e554a] leading-snug">{badge.description}</p>

                    {badge.id === 'food-handling' && !badge.earned && (
                      <button
                        type="button"
                        onClick={onCompleteLesson}
                        className="pr-btn mt-2 h-8 px-3 rounded-lg bg-[#15693b] text-[#fdfbf7] text-xs font-medium"
                      >
                        Complete safety lesson
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* CHAMPIONS PODIUM & POINTS LEADERBOARD */}
          <section className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-[#1f1b16] flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#a14d0a]" weight="fill" aria-hidden="true" />
                <span>Neighbourhood Champions Board</span>
              </h2>
              <span className="text-xs font-mono text-[#5e554a]">
                {leaderboard.length} {leaderboard.length === 1 ? 'helper' : 'helpers'}
              </span>
            </div>

            {leaderboard.length >= 2 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {leaderboard.slice(0, 3).map((entry, idx) => {
                  const isMe = entry.userId === currentUserId;
                  const medalBg =
                    idx === 0
                      ? 'border-[#b45309]/40 bg-[#fffbeb]'
                      : idx === 1
                      ? 'border-[#1f1b16]/20 bg-[#f7f4ee]'
                      : 'border-[#c2410c]/30 bg-[#fff7ed]';
                  const badgePill =
                    idx === 0
                      ? 'bg-[#fde68a] text-[#78350f]'
                      : idx === 1
                      ? 'bg-[#e5e0d5] text-[#1f1b16]'
                      : 'bg-[#fed7aa] text-[#7c2d12]';
                  return (
                    <div
                      key={entry.userId}
                      className={`rounded-xl border p-3.5 space-y-1.5 ${medalBg}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[11px] font-semibold ${badgePill}`}
                        >
                          {idx === 0 && <Crown className="w-3 h-3" weight="fill" aria-hidden="true" />}
                          #{idx + 1}
                        </span>
                        {isMe && (
                          <span className="px-1.5 py-0.5 rounded bg-[#15693b] text-[#fdfbf7] text-[10px] font-medium">
                            You
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-[#1f1b16] truncate">
                        {entry.displayName}
                      </p>
                      <p className="font-mono text-base font-bold text-[#15693b]">
                        {entry.totalPoints} pts
                      </p>
                      <p className="text-[11px] text-[#5e554a]">
                        {entry.streakDays}d streak · {entry.badgesCount} badges
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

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
          </section>
        </div>

        {/* Right column: Weekly Mission + Volunteer Passport + Donor Statement + Handover Log */}
        <div className="lg:col-span-5 space-y-6">
          {/* Weekly Mission Progress Ring */}
          <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 flex items-center gap-5">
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
                <span className="font-mono tabular-nums text-sm font-semibold text-[#1f1b16]">
                  {gamification.neighbourhoodConfirmedPlates}/{gamification.neighbourhoodGoalPlates}
                </span>
                <span className="text-[11px] text-[#7b7266]">plates</span>
              </div>
            </div>

            <div className="min-w-0 space-y-1">
              <span className="inline-block text-xs font-mono font-medium text-[#15693b]">
                {t.community.weeklyMission}
              </span>
              <p className="text-base font-semibold text-[#1f1b16] leading-snug">
                {gamification.neighbourhoodMissionTitle}
              </p>
              <p className="text-xs text-[#5e554a]">
                Only plates confirmed inside the Safe-Until Clock count
              </p>
              <p className="text-xs font-mono tabular-nums text-[#7b7266] pt-1">
                {t.community.thisWeekLabel} · {gamification.hubsServedThisWeek}{' '}
                {gamification.hubsServedThisWeek === 1 ? 'hub' : 'hubs'} served
              </p>
            </div>
          </div>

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
