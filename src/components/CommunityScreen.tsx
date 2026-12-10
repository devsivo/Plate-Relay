import React, { useRef, useState } from 'react';
import {
  FileText,
  Printer,
  ShieldCheck,
  Buildings,
  ClockCounterClockwise,
  CheckCircle,
  Flame,
  Gift,
  LockSimple,
  Medal,
} from '@phosphor-icons/react';
import type { GamificationState, LeaderboardEntry, RelayDonation } from '../types';
import type { TranslationPack } from '../data/translations';
import { REWARD_TIERS } from '../logic/gamification';
import { PlateRelayLogo } from './PlateRelayLogo';
import { GameBadgeEmblem } from './GameBadgeEmblem';
import { useScreenCardEffects } from '../logic/useScreenCardEffects';
import { useLanguageCopy } from '../logic/languageContext';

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

type CommunityTab = 'badges' | 'streaks' | 'activity';
type BadgeFilter = 'all' | 'earned';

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
  activeDonation,
  volunteerName,
  areaLabel,
  onCompleteLesson,
}) => {
  const { copy } = useLanguageCopy();
  const screenRef = useRef<HTMLDivElement | null>(null);
  const [activeTab, setActiveTab] = useState<CommunityTab>('badges');
  const [badgeFilter, setBadgeFilter] = useState<BadgeFilter>('all');
  const [showCvLetter, setShowCvLetter] = useState(false);
  const [showDonorCsr, setShowDonorCsr] = useState(false);

  const progressRatio = Math.min(
    1,
    gamification.neighbourhoodConfirmedPlates / Math.max(1, gamification.neighbourhoodGoalPlates)
  );
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  const earnedBadgesCount = gamification.badges.filter((b) => b.earned).length;
  const filteredBadges = gamification.badges.filter((b) =>
    badgeFilter === 'earned' ? b.earned : true
  );

  const unlockedGiftsCount = gamification.streakRewards.filter((s) => s.unlocked).length;
  const nextStreakReward = gamification.streakRewards.find((r) => !r.unlocked) || null;
  const streakPctTo7 = Math.min(100, Math.round((gamification.streakDays / 7) * 100));
  const myTierIndex = REWARD_TIERS.reduce(
    (best, tier, idx) => (gamification.totalPoints >= tier.minPoints ? idx : best),
    0
  );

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

  useScreenCardEffects(screenRef, [activeTab, badgeFilter]);

  return (
    <div ref={screenRef} className="max-w-4xl mx-auto space-y-5">
      {/* Minimalist Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-[-0.025em] leading-[1.12] text-[#1f1b16]">
            {t.community.heading}
          </h1>
          <p className="text-sm text-[#5e554a] mt-1">
            {copy.communityExtra.subtitleInArea} {areaLabel}.
          </p>
        </div>

        <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border border-[#1f1b16]/10 bg-[#fdfbf7] text-xs font-mono">
          <span className="font-semibold text-[#15693b]">{gamification.totalPoints} {copy.communityExtra.pts}</span>
          <span className="text-[#1f1b16]/25">·</span>
          <span className="inline-flex items-center gap-1 font-semibold text-[#b45309]">
            <Flame className="w-3.5 h-3.5" weight="fill" aria-hidden="true" />
            {gamification.streakDays}{copy.header.dayShort} {copy.communityExtra.streak}
          </span>
        </div>
      </div>

      {/* Compact Summary Card */}
      <section
        aria-label={t.community.heading}
        className="rounded-2xl bg-[#1c1a18] text-[#efe9de] border border-[#1f1b16]/15 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <GameBadgeEmblem id="tier-hero" earned size={48} />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-display text-xl font-semibold text-[#fdfbf7] truncate">
                  {volunteerName}
                </p>
                <span className="px-2 py-0.5 rounded-full bg-[#15693b] text-[#fdfbf7] text-[10px] font-mono font-semibold">
                  {copy.communityExtra.lv} {myTierIndex + 1} · {copy.tierTitles[gamification.currentTierTitle] || gamification.currentTierTitle}
                </span>
              </div>
              <p className="text-xs text-[#aaa398] mt-0.5">
                {gamification.nextTierTitle
                  ? `${gamification.pointsToNextTier} ${copy.communityExtra.ptsToReach} ${copy.tierTitles[gamification.nextTierTitle] || gamification.nextTierTitle}`
                  : copy.communityExtra.topRank}
                {' · '}
                {earnedBadgesCount}/{gamification.badges.length} {copy.communityExtra.badgesLabel}
              </p>
            </div>
          </div>

          <div className="text-right font-mono text-xs text-[#cfc7ba]">
            <span className="text-[#4cc38a] font-semibold">
              {copy.communityExtra.todayLabel} {gamification.carePointsToday}/{gamification.dailyPointsCap}
            </span>{' '}
            <span className="text-[#8d867c]">XP</span>
          </div>
        </div>

        {/* Clean 7-Day Streak Bar */}
        <div className="pt-3 border-t border-[#efe9de]/10 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#efe9de] font-medium">
              {copy.communityExtra.streakOf7} {gamification.streakDays}/7 ({streakPctTo7}%)
            </span>
            <span className="font-mono text-[#fbbf24]">
              {nextStreakReward
                ? `${copy.communityExtra.nextGiftPrefix} ${copy.streakGifts[nextStreakReward.days]?.giftName || nextStreakReward.giftName} (${copy.header.dayShort}${nextStreakReward.days})`
                : copy.communityExtra.allGiftsUnlocked}
            </span>
          </div>

          <div
            className="h-2 w-full rounded-full bg-[#262421] overflow-hidden"
            role="progressbar"
            aria-label={`Streak progress ${gamification.streakDays} of 7 days`}
            aria-valuenow={Math.min(7, gamification.streakDays)}
            aria-valuemin={0}
            aria-valuemax={7}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#d97706] to-[#fbbf24] transition-[width] duration-500 ease-out"
              style={{ width: `${streakPctTo7}%` }}
            />
          </div>

          <div className="grid grid-cols-7 gap-1.5 pt-0.5">
            {[1, 2, 3, 4, 5, 6, 7].map((dayNum) => {
              const lit = gamification.streakDays >= dayNum;
              const isGift = dayNum === 1 || dayNum === 2 || dayNum === 3 || dayNum === 7;
              return (
                <div
                  key={dayNum}
                  title={`Day ${dayNum}${isGift ? ' gift milestone' : ''}`}
                  className={`h-7 rounded-lg font-mono text-[11px] flex items-center justify-center gap-1 border ${
                    lit
                      ? 'border-[#fbbf24]/60 bg-[#b45309]/30 text-[#fde68a] font-semibold'
                      : 'border-[#efe9de]/10 bg-[#262421] text-[#8d867c]'
                  }`}
                >
                  <span>D{dayNum}</span>
                  {isGift && <span className="text-[9px]">{lit ? '★' : '·'}</span>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Focused View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex p-1 rounded-xl border border-[#1f1b16]/10 bg-[#fdfbf7] gap-1"
          role="tablist"
          aria-label="Badges and streaks sections"
        >
          {(
            [
              { id: 'badges', label: `${copy.communityExtra.tabBadges} (${earnedBadgesCount})`, Icon: Medal },
              { id: 'streaks', label: `${copy.communityExtra.tabStreaks} (${unlockedGiftsCount})`, Icon: Gift },
              { id: 'activity', label: copy.communityExtra.tabActivity, Icon: FileText },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className={`h-9 px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-[#15693b] text-[#fdfbf7]'
                    : 'text-[#5e554a] hover:bg-[#efe9df] hover:text-[#1f1b16]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" weight={active ? 'fill' : 'regular'} aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === 'badges' && (
          <div className="flex items-center gap-1.5" role="group" aria-label="Filter badges">
            {(
              [
                { id: 'all', label: `${copy.communityExtra.filterAll} (${gamification.badges.length})` },
                { id: 'earned', label: `${copy.communityExtra.filterUnlocked} (${earnedBadgesCount})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={badgeFilter === f.id}
                onClick={() => setBadgeFilter(f.id)}
                className={`h-8 px-3 rounded-lg text-xs font-medium border transition-colors ${
                  badgeFilter === f.id
                    ? 'bg-[#1f1b16] text-[#fdfbf7] border-[#1f1b16]'
                    : 'bg-[#fdfbf7] text-[#5e554a] border-[#1f1b16]/10 hover:bg-[#efe9df]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* TAB 1: Minimalist Badge Grid */}
      {activeTab === 'badges' && (
        <section aria-label="Achievement badges" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredBadges.length === 0 ? (
            <div className="sm:col-span-2 lg:col-span-3 rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-8 text-center text-sm text-[#5e554a]">
              {copy.communityExtra.noBadgesYet}
            </div>
          ) : (
            filteredBadges.map((badge) => {
              const badgeLoc = copy.badges[badge.id];
              return (
              <div
                key={badge.id}
                className={`pr-card-interactive pr-card-anim rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                  badge.earned
                    ? 'border-[#15693b]/30 bg-[#fdfbf7] text-[#1f1b16]'
                    : 'border-[#1f1b16]/10 bg-[#f7f4ee] text-[#5e554a] opacity-85'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="shrink-0">
                    <GameBadgeEmblem id={badge.id} earned={badge.earned} size={48} />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <h2 className="text-sm font-semibold text-[#1f1b16] truncate">
                        {badgeLoc?.name || badge.name}
                      </h2>
                      {badge.earned ? (
                        <CheckCircle
                          className="w-4 h-4 text-[#15693b] shrink-0"
                          weight="fill"
                          aria-label={copy.communityExtra.unlockedLabel}
                        />
                      ) : (
                        <LockSimple
                          className="w-3.5 h-3.5 text-[#8d867c] shrink-0"
                          weight="regular"
                          aria-label="Locked"
                        />
                      )}
                    </div>
                    <p className="text-xs text-[#5e554a] leading-snug">{badgeLoc?.description || badge.description}</p>
                  </div>
                </div>

                {badge.id === 'food-handling' && !badge.earned && (
                  <button
                    type="button"
                    onClick={onCompleteLesson}
                    className="pr-btn w-full h-8 rounded-lg bg-[#15693b] text-[#fdfbf7] text-xs font-medium hover:bg-[#115530]"
                  >
                    {copy.communityExtra.completeLessonBtn}
                  </button>
                )}
              </div>
              );
            })
          )}
        </section>
      )}

      {/* TAB 2: Clean Streak Gifts & Level Trail */}
      {activeTab === 'streaks' && (
        <div className="space-y-5">
          <section aria-label="Streak gifts" className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {gamification.streakRewards.map((sr) => {
              const emblemId = STREAK_BADGE_MAP[sr.days] || 'streak-day-1';
              const progressPct = Math.min(100, Math.round((Math.min(gamification.streakDays, sr.days) / sr.days) * 100));
              const daysRemaining = Math.max(0, sr.days - gamification.streakDays);

              return (
                <div
                  key={sr.days}
                  className={`pr-card-interactive pr-card-anim rounded-2xl border p-4 flex items-center gap-3.5 ${
                    sr.unlocked
                      ? 'border-[#15693b]/35 bg-[#15693b]/8 text-[#1f1b16]'
                      : 'border-[#1f1b16]/10 bg-[#fdfbf7] text-[#5e554a]'
                  }`}
                >
                  <GameBadgeEmblem id={emblemId} earned={sr.unlocked} size={50} />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#1f1b16] truncate">
                        {copy.streakGifts[sr.days]?.giftName || sr.giftName}
                      </p>
                      <span className="font-mono text-[11px] font-semibold text-[#15693b] shrink-0">
                        +{sr.bonusPoints} {copy.communityExtra.pts}
                      </span>
                    </div>
                    <p className="text-xs text-[#5e554a]">
                      {sr.unlocked
                        ? `${sr.days}${copy.header.dayShort} · ${copy.communityExtra.unlockedLabel}`
                        : `${daysRemaining} ${copy.communityExtra.daysNeededSuffix}`}
                    </p>
                    <div className="h-1.5 w-full rounded-full bg-[#efe9df] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-[width] duration-500 ease-out ${
                          sr.unlocked ? 'bg-[#15693b]' : 'bg-[#d97706]'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </section>

          <section className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <h2 className="font-semibold text-[#1f1b16]">{copy.communityExtra.rankMilestones}</h2>
              <span className="font-mono text-[#15693b]">{gamification.tierProgressPct}%</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {REWARD_TIERS.map((tier, idx) => {
                const reached = gamification.totalPoints >= tier.minPoints;
                const isCurrent = idx === myTierIndex;
                return (
                  <div
                    key={tier.title}
                    className={`rounded-xl border px-3 py-2.5 text-center ${
                      isCurrent
                        ? 'border-[#15693b] bg-[#15693b]/10 text-[#15693b]'
                        : reached
                        ? 'border-[#15693b]/25 bg-[#f7f4ee] text-[#1f1b16]'
                        : 'border-[#1f1b16]/10 bg-[#f7f4ee] text-[#7b7266]'
                    }`}
                  >
                    <span className="block font-mono text-[11px] font-semibold">{tier.minPoints} {copy.communityExtra.pts}</span>
                    <span className="block text-[11px] font-medium mt-0.5 leading-tight">
                      {copy.tierTitles[tier.title] || tier.title}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: Minimalist Activity, Hours & Handover Audit */}
      {activeTab === 'activity' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <div className="space-y-4">
            {/* Weekly Mission */}
            <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-5 flex items-center gap-4">
              <div
                className="relative w-20 h-20 shrink-0 flex items-center justify-center"
                role="progressbar"
                aria-label={`Weekly mission: ${gamification.neighbourhoodConfirmedPlates} of ${gamification.neighbourhoodGoalPlates} plates`}
                aria-valuenow={gamification.neighbourhoodConfirmedPlates}
                aria-valuemin={0}
                aria-valuemax={gamification.neighbourhoodGoalPlates}
              >
                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                  <circle cx="50" cy="50" r={radius} stroke="#efe9df" strokeWidth="8" fill="none" />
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
                <span className="absolute font-mono text-xs font-semibold text-[#1f1b16]">
                  {gamification.neighbourhoodConfirmedPlates}/{gamification.neighbourhoodGoalPlates}
                </span>
              </div>

              <div className="min-w-0 space-y-0.5">
                <p className="text-xs font-mono text-[#15693b]">{t.community.weeklyMission}</p>
                <p className="text-sm font-semibold text-[#1f1b16]">
                  {gamification.neighbourhoodMissionTitle}
                </p>
                <p className="text-xs text-[#5e554a]">
                  {gamification.hubsServedThisWeek} {copy.communityExtra.hubsServed}
                </p>
              </div>
            </div>

            {/* Verified Hours & Donor Summary */}
            <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#5e554a] flex items-center gap-1.5">
                    <FileText className="w-4 h-4" weight="regular" />
                    {t.community.volunteerPassport}
                  </p>
                  <p className="font-mono text-2xl font-semibold text-[#15693b] mt-0.5">
                    {gamification.verifiedHours} {t.community.verifiedHours}
                  </p>
                </div>
                <button
                  type="button"
                  aria-expanded={showCvLetter}
                  onClick={() => setShowCvLetter((v) => !v)}
                  className="pr-btn h-9 px-3.5 rounded-xl bg-[#15693b] text-[#fdfbf7] text-xs font-medium hover:bg-[#115530]"
                >
                  {showCvLetter ? copy.communityExtra.closeBtn : t.community.downloadLetter}
                </button>
              </div>

              {showCvLetter && (
                <div className="pr-card-reveal rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-3.5 text-xs space-y-2.5">
                  <div className="flex items-center justify-between border-b border-[#1f1b16]/10 pb-2">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#1f1b16]">
                      <PlateRelayLogo size={18} />
                      {copy.communityExtra.verifiedHoursTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="h-7 inline-flex items-center gap-1 px-2.5 rounded-lg bg-[#fdfbf7] border border-[#1f1b16]/15 text-xs font-medium text-[#1f1b16]"
                    >
                      <Printer className="w-3.5 h-3.5" weight="regular" /> {copy.communityExtra.printBtn}
                    </button>
                  </div>
                  <p className="text-[#1f1b16] leading-relaxed">
                    <span className="font-medium">{volunteerName}</span> —{' '}
                    <span className="font-medium">{gamification.verifiedHours} {t.community.verifiedHours}</span>{' '}
                    ({areaLabel})
                  </p>
                </div>
              )}

              <div className="pt-3 border-t border-[#1f1b16]/10 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#1f1b16] flex items-center gap-1.5">
                  <Buildings className="w-4 h-4 text-[#5e554a]" weight="regular" />
                  {t.community.donorStatement}
                </span>
                <button
                  type="button"
                  aria-expanded={showDonorCsr}
                  onClick={() => setShowDonorCsr((v) => !v)}
                  className="pr-btn h-8 px-3 rounded-lg border border-[#1f1b16]/15 bg-[#fdfbf7] text-xs font-medium text-[#1f1b16] hover:bg-[#efe9df]"
                >
                  {showDonorCsr ? copy.communityExtra.closeBtn : copy.communityExtra.viewBtn}
                </button>
              </div>

              {showDonorCsr && (
                <div className="pr-card-reveal rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-3 text-xs text-[#1f1b16] space-y-2">
                  {donorSummaryEntries.length === 0 ? (
                    <p className="text-[#5e554a]">{copy.communityExtra.noConfirmedBatches}</p>
                  ) : (
                    donorSummaryEntries.map(([donor, stats]) => (
                      <p key={donor}>
                        <span className="font-medium">{donor}:</span> {stats.portions} {copy.communityExtra.platesWord}{' '}
                        {stats.posts} {copy.communityExtra.sharesWord}
                      </p>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Timestamped Handover Log */}
          <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#1f1b16] flex items-center gap-2">
                <ClockCounterClockwise className="w-4 h-4 text-[#5e554a]" weight="regular" />
                {copy.communityExtra.handoverLogTitle}
              </h2>
              <span className="text-xs text-[#15693b] flex items-center gap-1 font-medium">
                <ShieldCheck className="w-4 h-4" weight="regular" />
                {copy.communityExtra.timestampedTag}
              </span>
            </div>

            {!activeDonation || activeDonation.handoverLog.length === 0 ? (
              <p className="text-xs text-[#5e554a]">
                {copy.communityExtra.noHandoverEvents}
              </p>
            ) : (
              <ol className="space-y-3 border-l border-[#1f1b16]/15 pl-4 ml-1">
                {activeDonation.handoverLog.map((entry) => (
                  <li key={entry.id} className="text-xs relative">
                    <span className="absolute -left-5 top-1 w-2 h-2 rounded-full bg-[#15693b] ring-4 ring-[#fdfbf7]" />
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[#5e554a]">{entry.timestamp}</span>
                      <span className="font-medium text-[#1f1b16]">{entry.action}</span>
                    </div>
                    <p className="text-xs text-[#5e554a] mt-0.5">{entry.detail}</p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
