import assert from 'node:assert/strict';
import { test } from 'node:test';
import { computeRewardUpdate, getDateKey, getYesterdayDateKey } from '../src/logic/gamification.ts';

function reward(overrides = {}) {
  const today = getDateKey();
  return computeRewardUpdate({
    basePoints: 20,
    actionTitle: 'Test action',
    actionSubtitle: 'Test reward',
    currentTotalPoints: 200,
    carePointsToday: 0,
    carePointsDateKey: today,
    carePointsFrozenReason: null,
    streakDays: 1,
    lastActivityDateKey: today,
    ...overrides,
  });
}

test('only awards the remaining daily allowance when a reward would cross the cap', () => {
  const result = reward({ carePointsToday: 95 });
  assert.equal(result.carePointsToday, 100);
  assert.equal(result.celebration.pointsEarned, 5);
  assert.equal(result.totalPoints, 205);
});

test('awards no additional points after the daily cap has been reached', () => {
  const result = reward({ carePointsToday: 100 });
  assert.equal(result.carePointsToday, 100);
  assert.equal(result.celebration.pointsEarned, 0);
  assert.equal(result.totalPoints, 200);
});

test('streak bonuses are included within the same daily cap', () => {
  const result = reward({
    basePoints: 20,
    carePointsToday: 90,
    streakDays: 1,
    lastActivityDateKey: getYesterdayDateKey(),
  });
  // The second-day streak adds 10 bonus points, but only 10 points remain.
  assert.equal(result.carePointsToday, 100);
  assert.equal(result.celebration.pointsEarned, 10);
  assert.equal(result.totalPoints, 210);
});

test('a new day starts with a fresh daily allowance', () => {
  const result = reward({
    carePointsToday: 100,
    carePointsDateKey: getYesterdayDateKey(),
  });
  assert.equal(result.carePointsToday, 20);
  assert.equal(result.celebration.pointsEarned, 20);
  assert.equal(result.totalPoints, 220);
});
