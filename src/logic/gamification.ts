import type { CelebrationEvent } from '../types';

export interface RewardTier {
  title: string;
  minPoints: number;
}

export const REWARD_TIERS: RewardTier[] = [
  { title: 'Seedling Helper', minPoints: 0 },
  { title: 'Kindness Spark', minPoints: 25 },
  { title: 'Neighbourhood Star', minPoints: 60 },
  { title: 'Relay Hero', minPoints: 120 },
  { title: 'Community Champion', minPoints: 250 },
];

export const STREAK_REWARDS = [
  {
    days: 1,
    title: 'Day 1 Kickoff',
    badgeName: 'Day 1 Spark',
    giftName: 'Starter Community Sticker Pack',
    giftDescription: 'Welcome eco gift unlocked on your first active relay day',
    bonusPoints: 5,
  },
  {
    days: 2,
    title: '2-Day Helper Streak',
    badgeName: '2-Day Streak Keeper',
    giftName: 'Café Beverage Voucher',
    giftDescription: 'Complimentary tea or coffee gift at participating partner cafés',
    bonusPoints: 10,
  },
  {
    days: 3,
    title: '3-Day Streak Star',
    badgeName: '3-Day Streak Star',
    giftName: 'Neighbourhood Pantry Tote Gift',
    giftDescription: 'Reusable insulated Plate Relay tote bag gift',
    bonusPoints: 20,
  },
  {
    days: 7,
    title: '7-Day Golden Flame',
    badgeName: '7-Day Golden Flame',
    giftName: 'Community Hero Gift Box',
    giftDescription: 'Partner bakery treat box + priority volunteer recognition',
    bonusPoints: 50,
  },
];

export function getDateKey(ms = Date.now()): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getYesterdayDateKey(ms = Date.now()): string {
  return getDateKey(ms - 24 * 60 * 60 * 1000);
}

export function getTierProgress(totalPoints: number): {
  currentTierTitle: string;
  nextTierTitle: string | null;
  pointsToNextTier: number;
  tierProgressPct: number;
} {
  let current = REWARD_TIERS[0];
  let next: RewardTier | null = null;
  for (let i = 0; i < REWARD_TIERS.length; i += 1) {
    if (totalPoints >= REWARD_TIERS[i].minPoints) {
      current = REWARD_TIERS[i];
      next = REWARD_TIERS[i + 1] || null;
    }
  }
  if (!next) {
    return {
      currentTierTitle: current.title,
      nextTierTitle: null,
      pointsToNextTier: 0,
      tierProgressPct: 100,
    };
  }
  const span = Math.max(1, next.minPoints - current.minPoints);
  const pct = Math.min(
    100,
    Math.max(0, Math.round(((totalPoints - current.minPoints) / span) * 100))
  );
  return {
    currentTierTitle: current.title,
    nextTierTitle: next.title,
    pointsToNextTier: Math.max(0, next.minPoints - totalPoints),
    tierProgressPct: pct,
  };
}

export function computeRewardUpdate(params: {
  basePoints: number;
  actionTitle: string;
  actionSubtitle: string;
  currentTotalPoints: number;
  carePointsToday: number;
  carePointsDateKey: string;
  carePointsFrozenReason: string | null;
  streakDays: number;
  lastActivityDateKey: string | null;
  newlyUnlockedBadge?: string;
}): {
  totalPoints: number;
  carePointsToday: number;
  carePointsDateKey: string;
  streakDays: number;
  lastActivityDateKey: string;
  celebration: CelebrationEvent;
} {
  const todayKey = getDateKey();
  const yesterdayKey = getYesterdayDateKey();

  const dailyResetToday =
    params.carePointsDateKey === todayKey ? params.carePointsToday : 0;

  let nextStreak = params.streakDays;
  let streakBonus = 0;
  let unlockedGift: string | undefined;
  let unlockedStreakBadge: string | undefined;
  let unlockedReward: string | undefined;

  if (!params.lastActivityDateKey) {
    nextStreak = 1;
    const day1 = STREAK_REWARDS.find((r) => r.days === 1);
    if (day1) {
      streakBonus = day1.bonusPoints;
      unlockedGift = day1.giftName;
      unlockedStreakBadge = day1.badgeName;
      unlockedReward = `${day1.title} · +${day1.bonusPoints} bonus pts`;
    }
  } else if (params.lastActivityDateKey === todayKey) {
    nextStreak = Math.max(1, params.streakDays);
  } else if (params.lastActivityDateKey === yesterdayKey) {
    nextStreak = params.streakDays + 1;
    const hitStreak = STREAK_REWARDS.find((r) => r.days === nextStreak);
    if (hitStreak) {
      streakBonus = hitStreak.bonusPoints;
      unlockedGift = hitStreak.giftName;
      unlockedStreakBadge = hitStreak.badgeName;
      unlockedReward = `${hitStreak.title} (+${hitStreak.bonusPoints} bonus pts)`;
    }
  } else {
    nextStreak = 1;
    const day1 = STREAK_REWARDS.find((r) => r.days === 1);
    unlockedGift = day1?.giftName;
    unlockedStreakBadge = day1?.badgeName;
    unlockedReward = 'New streak started!';
  }

  const rawGain = params.carePointsFrozenReason
    ? 0
    : Math.max(0, params.basePoints + streakBonus);
  // Apply the daily cap to the actual reward, not just the displayed counter.
  // Streak bonuses count toward the same 100-point daily allowance.
  const remainingDailyAllowance = Math.max(0, 100 - dailyResetToday);
  const actualAdded = Math.min(rawGain, remainingDailyAllowance);
  const nextDailyCare = dailyResetToday + actualAdded;
  const nextTotal = params.currentTotalPoints + actualAdded;

  const prevTier = getTierProgress(params.currentTotalPoints).currentTierTitle;
  const nextTier = getTierProgress(nextTotal).currentTierTitle;
  if (nextTier !== prevTier) {
    unlockedReward = `Level up: ${nextTier}!`;
  }

  const finalBadge = params.newlyUnlockedBadge || unlockedStreakBadge;

  return {
    totalPoints: nextTotal,
    carePointsToday: nextDailyCare,
    carePointsDateKey: todayKey,
    streakDays: nextStreak,
    lastActivityDateKey: todayKey,
    celebration: {
      id: `cel-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: params.actionTitle,
      subtitle: params.carePointsFrozenReason
        ? 'Points paused until rejected batch is resolved.'
        : params.actionSubtitle,
      pointsEarned: actualAdded,
      streakDays: nextStreak,
      unlockedBadge: finalBadge,
      unlockedGift,
      unlockedReward,
      tone:
        finalBadge || unlockedGift || unlockedReward || actualAdded >= 15
          ? 'gold'
          : 'emerald',
    },
  };
}
