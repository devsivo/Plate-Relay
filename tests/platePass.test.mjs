import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  getAvailableReceiverPortions,
  getReceiverPlatePass,
  getReservedHubPortions,
  getUnreservedHubPortions,
  trimUnreservedPlatePasses,
} from '../src/logic/platePass.ts';

const reserved = { code: '1234', portions: 3, userId: 'neighbour-a', status: 'active' };
const anonymous = { code: '5678', portions: 3, status: 'active' };
const batch = {
  stage: 'ready_for_neighbour',
  portionsPosted: 9,
  outsiderPortionsAvailable: 8,
  portionsConfirmed: 6,
  portionsHandedOut: 0,
  platePasses: [reserved, anonymous],
  receiverClaims: [{ userId: 'neighbour-a', portions: 3, passCode: reserved.code }],
};

test('only the reserving neighbour sees their pickup code', () => {
  assert.equal(getReceiverPlatePass(batch, 'neighbour-a'), reserved);
  assert.equal(getReceiverPlatePass(batch, 'neighbour-b'), undefined);
});

test('older reservations still resolve to their pickup code', () => {
  const legacyPass = { ...reserved, userId: undefined };
  const legacyBatch = {
    ...batch,
    acceptedReceiverUserId: 'neighbour-a',
    platePassCode: legacyPass.code,
    receiverClaims: undefined,
    platePasses: [anonymous, legacyPass],
  };
  assert.equal(getReceiverPlatePass(legacyBatch, 'neighbour-a'), legacyPass);
  assert.equal(getReceiverPlatePass(legacyBatch, 'neighbour-b'), undefined);
  assert.equal(getReservedHubPortions(legacyBatch), 3);
});

test('direct handouts reduce available inventory without consuming reservations', () => {
  const afterHandout = { ...batch, portionsHandedOut: 2 };
  assert.equal(getReservedHubPortions(afterHandout), 3);
  assert.equal(getUnreservedHubPortions(afterHandout), 1);
  assert.equal(getAvailableReceiverPortions(afterHandout), 1);
  assert.deepEqual(trimUnreservedPlatePasses(afterHandout), [reserved, { ...anonymous, portions: 1 }]);
});

test('redeemed passes count toward meals handed out and stop reserving stock', () => {
  const collected = { ...reserved, status: 'collected' };
  const afterPickup = { ...batch, portionsHandedOut: 3, platePasses: [collected, anonymous] };
  assert.equal(getReservedHubPortions(afterPickup), 0);
  assert.equal(getAvailableReceiverPortions(afterPickup), 3);
  assert.deepEqual(trimUnreservedPlatePasses(afterPickup), [collected, anonymous]);
});

test('a batch allocated entirely to the Hub has no neighbour reservations available', () => {
  assert.equal(getAvailableReceiverPortions({ ...batch, outsiderPortionsAvailable: 0 }), 0);
});
