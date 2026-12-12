import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  collectHomeDelivery,
  getAvailableReceiverPortions,
  getDispatchableHomeDeliveryPass,
  getReceiverPlatePass,
  getReservedHubPortions,
  getUnreservedHubPortions,
  reconcileHubReservations,
  trimUnreservedPlatePasses,
} from '../src/logic/platePass.ts';
import { mergeSharedNetworkStates } from '../src/logic/networkState.ts';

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

const homeDelivery = {
  ...batch,
  safeUntilMs: 1000,
  outsiderDeliveryPassCode: reserved.code,
  outsiderDeliveryStatus: 'picked_up',
  outsiderDeliveryVolunteerUserId: 'volunteer-a',
};

test('home delivery requires Hub approval, a live clock, and the assigned volunteer', () => {
  const unapproved = { ...homeDelivery, stage: 'arrived_at_hub' };
  assert.equal(getDispatchableHomeDeliveryPass(unapproved, 500), undefined);
  assert.equal(collectHomeDelivery(unapproved, 'volunteer-a', 500), undefined);
  assert.equal(collectHomeDelivery(homeDelivery, 'volunteer-a', 1000), undefined);
  assert.equal(collectHomeDelivery(homeDelivery, 'volunteer-b', 500), undefined);
});

test('partial home delivery redeems one pass and adds to previous handouts', () => {
  const result = collectHomeDelivery({ ...homeDelivery, portionsHandedOut: 1 }, 'volunteer-a', 500);
  assert.equal(result.stage, 'ready_for_neighbour');
  assert.equal(result.portionsHandedOut, 4);
  assert.equal(result.platePasses[0].status, 'collected');
  assert.equal(result.platePasses[1], anonymous);
  assert.equal(collectHomeDelivery(result, 'volunteer-a', 501), undefined);
  assert.equal(collectHomeDelivery({ ...homeDelivery, portionsHandedOut: 3 }, 'volunteer-a', 500).stage, 'collected');
});

test('Hub shortages reduce reservations in booking order and preserve valid pickup codes', () => {
  const later = { ...reserved, code: '2345', userId: 'neighbour-b', issuedAtMs: 20 };
  const result = reconcileHubReservations({
    ...batch,
    portionsConfirmed: 2,
    platePasses: [later, { ...reserved, issuedAtMs: 10 }],
    receiverClaims: [...batch.receiverClaims, { userId: later.userId, portions: 3, passCode: later.code }],
  });
  assert.deepEqual(result.platePasses.map(({ code, portions }) => [code, portions]), [[reserved.code, 2]]);
  assert.deepEqual(result.receiverClaims.map(({ userId, portions }) => [userId, portions]), [[reserved.userId, 2]]);
  assert.equal(result.requestedPortions, 2);
  assert.deepEqual(result.hubReservationAdjustments, [
    { userId: reserved.userId, requestedPortions: 3, approvedPortions: 2 },
    { userId: later.userId, requestedPortions: 3, approvedPortions: 0 },
  ]);
});

test('a shared deletion survives updates from an older tab in either order', () => {
  const empty = { version: 1, updatedAtMs: 0, donations: [], deletedDonationIds: [], volunteers: [], forecasts: [], leaderboard: [] };
  const older = { ...empty, donations: [{ id: 'batch-a' }] };
  const removed = { ...empty, deletedDonationIds: ['batch-a'] };
  for (const states of [[older, removed], [removed, older]]) {
    const merged = mergeSharedNetworkStates(...states);
    assert.deepEqual(merged.donations, []);
    assert.deepEqual(merged.deletedDonationIds, ['batch-a']);
  }
});
