import React, { useRef, useState } from 'react';
import {
  FileText,
  Printer,
  Buildings,
  CheckCircle,
  Gift,
  LockSimple,
  Medal,
} from '@phosphor-icons/react';
import type { GamificationState, LeaderboardEntry, RelayDonation } from '../types';
import type { TranslationPack } from '../data/translations';
import { REWARD_TIERS } from '../logic/gamification';
import { HandoverExplorer } from './HandoverExplorer';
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
  const { copy, translate } = useLanguageCopy();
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
  const currentTier = REWARD_TIERS[myTierIndex] || REWARD_TIERS[0];
  const nextTier = REWARD_TIERS[myTierIndex + 1] || null;
  const tierProgressPct = nextTier
    ? Math.max(
        6,
        Math.min(
          100,
          Math.round(
            ((gamification.totalPoints - currentTier.minPoints) /
              Math.max(1, nextTier.minPoints - currentTier.minPoints)) *
              100
          )
        )
      )
    : 100;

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
    <div
      ref={screenRef}
      className={`pr-community-screen w-full max-w-6xl mx-auto flex flex-col gap-3.5 lg:h-[calc(100dvh-150px)] lg:overflow-hidden ${
        activeTab === 'streaks' ? 'pr-community-screen--streaks' : ''
      }`}
    >
      {activeDonation?.stage === 'cancelled_expired' && (
        <section role="status" className="shrink-0 rounded-2xl border border-red-300 bg-red-50 px-4 py-2.5 space-y-0.5">
          <p className="text-sm font-semibold text-red-800">{translate('Food Expired')}</p>
          <p className="text-xs text-red-800">
            {activeDonation.title} expired at {activeDonation.safeUntilLabel}. Its delivery was automatically cancelled.
          </p>
        </section>
      )}

      {/* Minimalist Page Header */}
      <div className="pr-community-header shrink-0 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] leading-[1.12] text-[#1f1b16]">
            {t.community.heading}
          </h1>
          <p className="text-sm text-[#5e554a] mt-0.5">
            {copy.communityExtra.subtitleInArea} {areaLabel}.
          </p>
        </div>

        <div className="inline-flex items-center px-3.5 py-2 rounded-xl border border-[#1f1b16]/10 bg-[#fdfbf7] text-xs font-mono shrink-0">
          <span className="font-semibold text-[#15693b]">{gamification.totalPoints} {copy.communityExtra.pts}</span>
        </div>
      </div>

      {/* Two-Column Main Body: Left Summary Card, Right Tabs & Content */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left Column: Profile, Tier Progress, Stats & 7-Day Streak Journey */}
        <section
          aria-label={t.community.heading}
          className="lg:col-span-5 pr-community-summary rounded-3xl bg-[#fffdf7] text-[#17452f] border border-[#e9e1d2] p-4 sm:p-5 flex flex-col justify-between gap-3 shadow-[0_8px_24px_rgba(36,55,35,0.06)] min-w-0"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <GameBadgeEmblem id="tier-hero" earned size={46} />
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-display text-lg sm:text-xl font-semibold text-[#17452f] truncate">
                    {volunteerName}
                  </p>
                  <span className="px-2 py-0.5 rounded-full bg-[#15693b] text-[#fdfbf7] text-[10px] font-mono font-semibold shrink-0">
                    {copy.communityExtra.lv} {myTierIndex + 1} · {copy.tierTitles[gamification.currentTierTitle] || gamification.currentTierTitle}
                  </span>
                </div>
                <p className="text-xs text-[#68776b] mt-0.5">
                  {earnedBadgesCount}/{gamification.badges.length} {copy.communityExtra.badgesLabel} · {areaLabel}
                </p>
              </div>
            </div>

            <div className="text-right text-xs text-[#68776b] shrink-0">
              <span className="block">{copy.communityExtra.todayLabel}</span>
              <span className="text-base sm:text-lg font-bold text-[#17613d]">
                {gamification.carePointsToday} {copy.communityExtra.pts}
              </span>
            </div>
          </div>

          {/* Tier & Points Progress */}
          <div className="rounded-2xl border border-[#e8dfcf] bg-[#f8f6ef] p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#17452f]">
                {copy.tierTitles[currentTier.title] || currentTier.title}
              </span>
              <span className="font-mono text-[#5e554a]">
                {nextTier
                  ? `${gamification.totalPoints} / ${nextTier.minPoints} ${copy.communityExtra.pts}`
                  : `${gamification.totalPoints} ${copy.communityExtra.pts}`}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#e6e0d2] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#15693b] transition-[width] duration-300"
                style={{ width: `${tierProgressPct}%` }}
              />
            </div>
          </div>

          {/* 3 Compact Summary Tiles */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-[#e9e1d2] bg-[#fffefa] px-2.5 py-2 text-center">
              <span className="block font-mono text-sm sm:text-base font-bold text-[#15693b]">
                {earnedBadgesCount}/{gamification.badges.length}
              </span>
              <span className="block text-[10px] text-[#5e554a]">
                {copy.communityExtra.tabBadges}
              </span>
            </div>
            <div className="rounded-xl border border-[#e9e1d2] bg-[#fffefa] px-2.5 py-2 text-center">
              <span className="block font-mono text-sm sm:text-base font-bold text-[#b45309]">
                {unlockedGiftsCount}/{gamification.streakRewards.length}
              </span>
              <span className="block text-[10px] text-[#5e554a]">
                {copy.communityExtra.tabStreaks}
              </span>
            </div>
            <div className="rounded-xl border border-[#e9e1d2] bg-[#fffefa] px-2.5 py-2 text-center">
              <span className="block font-mono text-sm sm:text-base font-bold text-[#17452f]">
                {gamification.verifiedHours}h
              </span>
              <span className="block text-[10px] text-[#5e554a]">
                {t.community.verifiedHours}
              </span>
            </div>
          </div>

          {/* Game-style 7-day streak journey */}
          <div className="pr-streak-game rounded-2xl border border-[#e8dfcf] bg-[linear-gradient(135deg,#fff9e9_0%,#f5f7ed_55%,#edf5eb_100%)] p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="pr-streak-flame shrink-0" aria-hidden="true">🔥</span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-extrabold tracking-tight text-[#214d34]">
                    {copy.communityExtra.streakOf7} {Math.min(7, gamification.streakDays)}/7
                  </p>
                  <p className="text-[10px] font-medium text-[#718071] truncate">
                    {translate('Keep going to unlock your next reward!')}
                  </p>
                </div>
              </div>
              <div className="pr-streak-next rounded-full border border-[#e5c77f] bg-[#fff4d4] px-2.5 py-0.5 text-[10px] font-bold text-[#8a5a13] shrink-0">
                🎁 {nextStreakReward ? `${copy.communityExtra.nextGiftPrefix} ${copy.header.dayShort}${nextStreakReward.days}` : copy.communityExtra.allGiftsUnlocked}
              </div>
            </div>

            <div
              className="pr-streak-track"
              role="progressbar"
              aria-label={`Streak progress ${gamification.streakDays} of 7 days`}
              aria-valuenow={Math.min(7, gamification.streakDays)}
              aria-valuemin={0}
              aria-valuemax={7}
            >
              <div className="pr-streak-track-fill" style={{ width: `${streakPctTo7}%` }} />
            </div>

            <div className="pr-streak-journey">
              {[1, 2, 3, 4, 5, 6, 7].map((dayNum) => {
                const completed = gamification.streakDays >= dayNum;
                const current = !completed && dayNum === Math.min(7, gamification.streakDays + 1);
                const isGift = dayNum === 1 || dayNum === 2 || dayNum === 3 || dayNum === 7;
                return (
                  <div
                    key={dayNum}
                    title={`Day ${dayNum}${isGift ? ' gift milestone' : ''}`}
                    className={`pr-streak-stop ${completed ? 'is-complete' : ''} ${current ? 'is-current' : ''} ${isGift ? 'is-gift' : ''}`}
                    aria-label={`Day ${dayNum}: ${completed ? 'completed' : current ? 'next day' : 'locked'}${isGift ? ', reward day' : ''}`}
                  >
                    <span className="pr-streak-stop-icon" aria-hidden="true">
                      {completed ? '✓' : isGift ? '🎁' : dayNum}
                    </span>
                    <span className="pr-streak-stop-label">
                      {copy.header.dayShort} {dayNum}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right Column: Tab Switcher + Active Panel */}
        <div className="lg:col-span-7 min-h-0 min-w-0 flex flex-col gap-3">
          {/* Focused View Switcher */}
          <div className="pr-community-tabs shrink-0 flex flex-wrap items-center justify-between gap-2">
            <div
              className="inline-flex p-1 rounded-xl border border-[#1f1b16]/10 bg-[#fdfbf7] gap-1"
              role="tablist"
              aria-label={translate('Badges and streaks sections')}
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
                    className={`h-8 px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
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
              <div className="flex items-center gap-1.5" role="group" aria-label={translate('Filter badges')}>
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

          {/* Scrollable/Fitted Right Content Area */}
          <div className="flex-1 min-h-0 lg:overflow-y-auto pr-0.5">
            {/* TAB 1: Two-Column Badge Grid */}
            {activeTab === 'badges' && (
              <section
                aria-label={translate('Achievement badges')}
                className="grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                {filteredBadges.length === 0 ? (
                  <div className="sm:col-span-2 rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-8 text-center text-sm text-[#5e554a]">
                    {copy.communityExtra.noBadgesYet}
                  </div>
                ) : (
                  filteredBadges.map((badge) => {
                    const badgeLoc = copy.badges[badge.id];
                    return (
                      <div
                        key={badge.id}
                        className={`pr-card-interactive pr-card-anim rounded-2xl border p-3.5 flex flex-col justify-between gap-2.5 min-w-0 ${
                          badge.earned
                            ? 'border-[#15693b]/30 bg-[#fdfbf7] text-[#1f1b16]'
                            : 'border-[#1f1b16]/10 bg-[#f7f4ee] text-[#5e554a] opacity-85'
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="shrink-0">
                            <GameBadgeEmblem id={badge.id} earned={badge.earned} size={44} />
                          </div>
                          <div className="min-w-0 flex-1 space-y-0.5">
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
                                  aria-label={translate('Locked')}
                                />
                              )}
                            </div>
                            <p className="text-xs text-[#5e554a] leading-snug">
                              {badgeLoc?.description || badge.description}
                            </p>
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

            {/* TAB 2: Two-Column Streak Gifts */}
            {activeTab === 'streaks' && (
              <div className="pr-community-streak-content h-full">
                <section
                  aria-label={translate('Streak gifts')}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                >
                  {gamification.streakRewards.map((sr) => {
                    const emblemId = STREAK_BADGE_MAP[sr.days] || 'streak-day-1';
                    const progressPct = Math.min(
                      100,
                      Math.round((Math.min(gamification.streakDays, sr.days) / sr.days) * 100)
                    );
                    const daysRemaining = Math.max(0, sr.days - gamification.streakDays);

                    return (
                      <div
                        key={sr.days}
                        className={`pr-card-interactive pr-card-anim rounded-2xl border p-3.5 flex items-center gap-3 min-w-0 ${
                          sr.unlocked
                            ? 'border-[#15693b]/35 bg-[#15693b]/8 text-[#1f1b16]'
                            : 'border-[#1f1b16]/10 bg-[#fdfbf7] text-[#5e554a]'
                        }`}
                      >
                        <GameBadgeEmblem id={emblemId} earned={sr.unlocked} size={46} />
                        <div className="min-w-0 flex-1 space-y-1">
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
              </div>
            )}

            {/* TAB 3: Two-Column Activity, Hours & Handover Audit */}
            {activeTab === 'activity' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-start">
                <div className="space-y-3.5 min-w-0">
                  {/* Weekly Mission */}
                  <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-4 flex items-center gap-3.5">
                    <div
                      className="relative w-16 h-16 shrink-0 flex items-center justify-center"
                      role="progressbar"
                      aria-label={`Weekly mission: ${gamification.neighbourhoodConfirmedPlates} of ${gamification.neighbourhoodGoalPlates} plates`}
                      aria-valuenow={gamification.neighbourhoodConfirmedPlates}
                      aria-valuemin={0}
                      aria-valuemax={gamification.neighbourhoodGoalPlates}
                    >
                      <svg className="w-16 h-16 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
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
                      <span className="absolute font-mono text-[11px] font-semibold text-[#1f1b16]">
                        {gamification.neighbourhoodConfirmedPlates}/{gamification.neighbourhoodGoalPlates}
                      </span>
                    </div>

                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-mono text-[#15693b]">{t.community.weeklyMission}</p>
                      <p className="text-sm font-semibold text-[#1f1b16] truncate">
                        {gamification.neighbourhoodMissionTitle}
                      </p>
                      <p className="text-xs text-[#5e554a]">
                        {gamification.hubsServedThisWeek} {copy.communityExtra.hubsServed}
                      </p>
                    </div>
                  </div>

                  {/* Verified Hours & Donor Summary */}
                  <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#5e554a] flex items-center gap-1.5">
                          <FileText className="w-4 h-4 shrink-0" weight="regular" />
                          <span className="truncate">{t.community.volunteerPassport}</span>
                        </p>
                        <p className="font-mono text-xl font-semibold text-[#15693b] mt-0.5">
                          {gamification.verifiedHours} {t.community.verifiedHours}
                        </p>
                        <p className="text-[11px] text-[#78350f] mt-0.5">{t.common.volunteerRecordedNote}</p>
                      </div>
                      <button
                        type="button"
                        aria-expanded={showCvLetter}
                        onClick={() => setShowCvLetter((v) => !v)}
                        className="pr-btn h-8 px-3 rounded-xl bg-[#15693b] text-[#fdfbf7] text-xs font-medium hover:bg-[#115530] shrink-0"
                      >
                        {showCvLetter ? copy.communityExtra.closeBtn : t.community.downloadLetter}
                      </button>
                    </div>

                    {showCvLetter && (
                      <div className="pr-card-reveal rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-3 text-xs space-y-2">
                        <div className="flex items-center justify-between border-b border-[#1f1b16]/10 pb-1.5">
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
                          ({areaLabel}) · {t.common.volunteerRecordedNote}
                        </p>
                      </div>
                    )}

                    <div className="pt-2.5 border-t border-[#1f1b16]/10 flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#1f1b16] flex items-center gap-1.5 min-w-0">
                        <Buildings className="w-4 h-4 text-[#5e554a] shrink-0" weight="regular" />
                        <span className="truncate">{t.community.donorStatement}</span>
                      </span>
                      <button
                        type="button"
                        aria-expanded={showDonorCsr}
                        onClick={() => setShowDonorCsr((v) => !v)}
                        className="pr-btn h-8 px-3 rounded-lg border border-[#1f1b16]/15 bg-[#fdfbf7] text-xs font-medium text-[#1f1b16] hover:bg-[#efe9df] shrink-0"
                      >
                        {showDonorCsr ? copy.communityExtra.closeBtn : copy.communityExtra.viewBtn}
                      </button>
                    </div>

                    {showDonorCsr && (
                      <div className="pr-card-reveal rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-3 text-xs text-[#1f1b16] space-y-1.5">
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

                <div className="min-w-0">
                  <HandoverExplorer donations={donations} activeDonation={activeDonation} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};