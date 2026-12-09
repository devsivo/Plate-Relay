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
  { days: 2, title: '2-Day Helper Streak', bonusPoints: 10 },
  { days: 3, title: '3-Day Streak Star', bonusPoints: 20 },
  { days: 7, title: '7-Day Golden Flame', bonusPoints: 50 },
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
  let unlockedReward: string | undefined;

  if (!params.lastActivityDateKey) {
    nextStreak = 1;
    unlockedReward = 'Day 1 Streak started!';
  } else if (params.lastActivityDateKey === todayKey) {
    nextStreak = Math.max(1, params.streakDays);
  } else if (params.lastActivityDateKey === yesterdayKey) {
    nextStreak = params.streakDays + 1;
    const hitStreak = STREAK_REWARDS.find((r) => r.days === nextStreak);
    if (hitStreak) {
      streakBonus = hitStreak.bonusPoints;
      unlockedReward = `${hitStreak.title} (+${hitStreak.bonusPoints} bonus pts)`;
    }
  } else {
    nextStreak = 1;
    unlockedReward = 'New streak started!';
  }

  const rawGain = params.carePointsFrozenReason ? 0 : params.basePoints + streakBonus;
  const nextDailyCare = Math.min(100, dailyResetToday + rawGain);
  const actualAdded = params.carePointsFrozenReason ? 0 : rawGain;
  const nextTotal = params.currentTotalPoints + actualAdded;

  const prevTier = getTierProgress(params.currentTotalPoints).currentTierTitle;
  const nextTier = getTierProgress(nextTotal).currentTierTitle;
  if (nextTier !== prevTier) {
    unlockedReward = `Level up: ${nextTier}!`;
  }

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
      unlockedReward,
      tone: unlockedReward || actualAdded >= 15 ? 'gold' : 'emerald',
    },
  };
}
