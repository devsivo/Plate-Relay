import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAX_MEALS, MINUTE_MS, readDonorInputs, wholeNumber } from '../src/logic/numberInputs.ts';
import { evaluateSafetyRules } from '../src/logic/safetyAndMatching.ts';
import { buildAnalysisFromCloudJson } from '../src/logic/foodQualityAi.ts';

const now = Date.UTC(2026, 0, 1, 12);
const draft = { portions: '2', elapsedMinutesInput: '15', timeEnteredAtMs: now };

test('numeric entries must be whole numbers in range, without coercion or truncation', () => {
  for (const invalid of ['', ' ', '-1', '+3', '1.5', '1e2', '3:30', '1,000', '5 min', '9007199254740992']) {
    assert.equal(wholeNumber(invalid, 0), null, invalid);
  }
  assert.equal(wholeNumber('0', 0, 2), 0);
  assert.equal(wholeNumber('0', 1, 2), null);
  assert.equal(wholeNumber('2', 1, 2), 2);
  assert.equal(wholeNumber('3', 1, 2), null);
  assert.equal(wholeNumber('45', 1, 45), 45);
  assert.equal(wholeNumber('46', 1, 45), null);
  assert.equal(wholeNumber('500', 1, MAX_MEALS), 500);
  assert.equal(wholeNumber('501', 1, MAX_MEALS), null);
});

test('blank, malformed and legacy untimed drafts require an explicit age', () => {
  for (const elapsedMinutesInput of ['', '-4', '12.5', '9999999999999']) {
    assert.equal(readDonorInputs({ ...draft, elapsedMinutesInput }, now).timing, null);
  }
  const old = readDonorInputs({ portions: 7, minutesSinceCooked: 15 }, now);
  assert.equal(old.portions, 7);
  assert.equal(old.timing, null);
  assert.equal(readDonorInputs(draft, now - 1).timing, null);
});

test('shortcuts and custom minutes preserve the actual preparation time', () => {
  for (const value of [0, 15, 30, 60, 93]) {
    const { timing } = readDonorInputs({ ...draft, elapsedMinutesInput: String(value) }, now);
    assert.equal(timing.elapsed, value);
    assert.equal(timing.preparedAtMs, now - value * MINUTE_MS);
  }
});

test('waiting and restoring a draft never move the cooked meal deadline forward', () => {
  const deadline = now + 105 * MINUTE_MS;
  for (const delay of [0, 1, MINUTE_MS - 1, 30 * MINUTE_MS, 105 * MINUTE_MS]) {
    const { timing } = readDonorInputs(JSON.parse(JSON.stringify(draft)), now + delay);
    const safety = evaluateSafetyRules({
      foodCategory: 'cooked', donorSource: 'cafe', minutesSinceCooked: timing.elapsed,
      keptTempControlled: false, aiFlags: [],
    });
    assert.equal(timing.minuteStartMs + safety.minutesRemaining * MINUTE_MS, deadline);
    assert.equal(safety.isBlocked, now + delay >= deadline);
    assert.equal(timing.display, String(15 + Math.floor(delay / MINUTE_MS)));
  }
});

test('photo suggestions never replace manual quantities or supply a preparation time', () => {
  const aiAnalysis = { estimatedPortions: 5, estimatedMinutesSinceCooked: 0 };
  assert.equal(readDonorInputs({ aiAnalysis }, now).portions, 5);
  assert.equal(readDonorInputs({ aiAnalysis }, now).timing, null);
  assert.equal(readDonorInputs({ ...draft, aiAnalysis }, now).portions, 2);
  assert.equal(readDonorInputs({ ...draft, aiAnalysis, portions: '' }, now).portions, null);
  assert.equal(readDonorInputs({ ...draft, aiAnalysis }, now).timing.elapsed, 15);
});

test('visual analysis ignores model guesses about time and temperature but retains blocking flags', () => {
  const result = {
    isFood: true, detectedCategory: 'cooked', containerSealedLikely: true, estimatedMinutesSinceCooked: 150,
    recommendedSafeMinutes: 300, keptTempControlled: true, estimatedPortions: 1.5,
  };
  const analyze = () => buildAnalysisFromCloudJson({
    parsed: result, providerId: 'gemini-free', modelLabel: 'fixture',
  });
  const photo = analyze();
  assert.equal(photo.qualityGrade, 'Visual Check: No Obvious Issue');
  assert.equal(photo.estimatedMinutesSinceCooked, undefined);
  assert.equal(photo.estimatedTempControlled, undefined);
  assert.equal(photo.estimatedPortions, undefined);
  result.isRawProhibited = true;
  assert.equal(analyze().qualityGrade, 'Unsafe / Blocked');
});
