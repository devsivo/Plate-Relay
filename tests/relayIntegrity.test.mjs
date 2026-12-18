import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeDonation } from '../src/logic/handoverHistory.ts';
import { mergeSharedNetworkStates, relayContentSignature, upsertLeaderboardEntry } from '../src/logic/networkState.ts';
import { canRequestHomeDelivery, collectHomeDelivery, hasHomeDeliveryOffer } from '../src/logic/platePass.ts';
import { computeLiveClockState, createDonationId, generateUniquePassCode } from '../src/logic/safetyAndMatching.ts';
import { getDonationHubCoordinates, getDonationPickupCoordinates, getPickupCoordinates } from '../src/logic/location.ts';

function snapshot(...donations) {
  return { donations, version: 1, updatedAtMs: 1, volunteers: [], leaderboard: [], deletedDonationIds: [], forecasts: [] };
}

const arrived = {
  id: 'food', stage: 'arrived_at_hub', portionsHandedOut: 0, volunteerAccepted: true, hubAccepted: true,
  receiverClaims: Array.from({ length: 32 }, (_, id) => ({ userId: String(id), portions: 1 })),
  handoverLog: [{ id: 'arrival' }],
};

test('an old snapshot with many claims cannot roll back a shortage, rejection or expiry', () => {
  for (const stage of ['ready_for_neighbour', 'hub_rejected', 'cancelled_expired']) {
    const checked = { ...arrived, stage, receiverClaims: arrived.receiverClaims.slice(0, 2) };
    for (const [a, b] of [[arrived, checked], [checked, arrived]]) {
      assert.equal(mergeSharedNetworkStates(snapshot(a), snapshot(b)).donations[0], checked);
    }
  }
});

test('the newer handover log wins after a reservation is released, even when counts fall', () => {
  const booked = { ...arrived, stage: 'ready_for_neighbour' };
  const released = { ...booked, receiverClaims: [], handoverLog: [...booked.handoverLog, { id: 'released' }] };
  assert.equal(mergeDonation(booked, released), released);
  assert.equal(mergeDonation(released, booked), released);
});

test('a stale delivery request or tracking update cannot undo progress', () => {
  const offer = { ...arrived, stage: 'ready_for_neighbour', outsiderDeliveryStatus: 'requested' };
  const accepted = { ...offer, outsiderDeliveryStatus: 'accepted', outsiderDeliveryTracking: { lastUpdatedMs: 20 } };
  const old = { ...accepted, outsiderDeliveryTracking: { lastUpdatedMs: 10 } };
  for (const stale of [offer, old]) {
    assert.equal(mergeDonation(accepted, stale), accepted);
    assert.equal(mergeDonation(stale, accepted), accepted);
  }
});

test('independent simultaneous posts survive a merge as distinct meals', () => {
  const a = { ...arrived, id: createDonationId(123456) };
  const b = { ...arrived, id: createDonationId(123456) };
  assert.equal(mergeSharedNetworkStates(snapshot(a), snapshot(b)).donations.length, 2);
});

test('an exhausted four-digit pass range still yields a unique code', () => {
  const used = new Set(Array.from({ length: 9001 }, (_, i) => String(1000 + i)));
  assert.equal(used.has(generateUniquePassCode(used)), false);
  used.delete('9999');
  assert.equal(generateUniquePassCode(used), '9999');
});

test('only the declining volunteer loses the offer, and the next neighbour can request after delivery', () => {
  const pass = { code: '1111', userId: 'first', portions: 1, status: 'active' };
  const other = { ...pass, code: '2222', userId: 'second' };
  const request = {
    ...arrived, stage: 'ready_for_neighbour', safeUntilMs: 100, clockState: 'GREEN',
    platePasses: [pass, other], receiverClaims: [], portionsConfirmed: 2,
    outsiderDeliveryPassCode: pass.code, outsiderDeliveryStatus: 'requested',
    declinedHomeDeliveryUserIds: ['a'],
  };
  assert.equal(hasHomeDeliveryOffer(request, 'a', 10), false);
  assert.equal(hasHomeDeliveryOffer(request, 'b', 10), true);
  assert.equal(hasHomeDeliveryOffer(request, 'b', 100), false);
  assert.equal(canRequestHomeDelivery(request, 'second', 10), false);
  const delivered = collectHomeDelivery({
    ...request, outsiderDeliveryStatus: 'picked_up', outsiderDeliveryVolunteerUserId: 'b',
  }, 'b', 20);
  assert.equal(canRequestHomeDelivery(delivered, 'first', 30), false);
  assert.equal(canRequestHomeDelivery(delivered, 'second', 30), true);
  assert.equal(canRequestHomeDelivery(delivered, 'second', 100), false);
});

test('invalid deadlines never show a positive safety clock', () => {
  for (const deadline of [undefined, NaN, Infinity]) {
    assert.deepEqual(computeLiveClockState(deadline, 1), { clockState: 'RED', minutesRemaining: 0 });
  }
});

test('route destinations use the saved pickup and hub locations with a fallback for older posts', () => {
  const meal = { donorName: 'Kitchen', hubName: 'Nallur Community Hub', donorLat: 9.6123, donorLng: 80.1234, hubLat: 9.674, hubLng: 80.076 };
  assert.deepEqual(getDonationPickupCoordinates(meal), { lat: meal.donorLat, lng: meal.donorLng });
  assert.deepEqual(getDonationHubCoordinates(meal), { lat: meal.hubLat, lng: meal.hubLng });
  assert.deepEqual(getDonationPickupCoordinates({ ...meal, donorLat: undefined }), getPickupCoordinates(meal.donorName, meal.hubName));
});

test('a sync with unchanged scores does not create another leaderboard update', () => {
  const entry = { userId: 'a', totalPoints: 10, displayName: 'Guest', updatedAtMs: 1 };
  const list = [entry];
  assert.equal(upsertLeaderboardEntry(list, { ...entry, updatedAtMs: 2 }), list);
  const changed = { ...entry, totalPoints: 12, updatedAtMs: 3 };
  assert.deepEqual(upsertLeaderboardEntry(list, changed), [changed]);
});

test('a new sync timestamp alone does not trigger another broadcast', () => {
  const state = snapshot(arrived);
  assert.equal(relayContentSignature(state), relayContentSignature({ ...state, updatedAtMs: 2 }));
  assert.notEqual(relayContentSignature(state), relayContentSignature(snapshot({ ...arrived, stage: 'hub_rejected' })));
});
