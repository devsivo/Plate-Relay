import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JAFFNA_HUB_AREAS, resolveManualLocation } from '../src/logic/location.ts';
import { isWithCourier } from '../src/logic/platePass.ts';
import { canReserve, getRoleMeals, isTask, nextStep } from '../src/logic/relayTasks.ts';

const here = resolveManualLocation('Nallur');
const user = 'local';
const food = {
  id: 'one', donorUserId: user, hubName: here.hubName, donorArea: here.areaLabel,
  clockState: 'GREEN', safeUntilMs: 2000, stage: 'offered_to_volunteer',
  hubAccepted: true, receiverDecision: 'pending', dietaryTags: ['Veg'],
  portionsPosted: 3, portionsConfirmed: 3, portionsHandedOut: 0,
  platePasses: [], declinedVolunteerIds: [],
};
const pass = { userId: user, code: '1234', portions: 1, status: 'active' };
const reserved = {
  ...food, platePasses: [pass], receiverClaims: [{ userId: user, passCode: pass.code, portions: 1 }],
};
const tasks = (meals, prefs = [], selected = food.id) =>
  getRoleMeals(meals, user, here, prefs, 1000, selected);
const ids = list => list.filter(isTask).map(item => item.donation.id);
const step = (role, meal) => nextStep(role, meal, tasks([meal]), user);

test('all seven area buttons resolve to their own hub and a typed area stays distinct', () => {
  for (const hub of JAFFNA_HUB_AREAS) {
    assert.equal(resolveManualLocation(hub.area).hubName, hub.hubName);
    assert.equal(resolveManualLocation(hub.hubName).areaLabel, hub.area);
  }
  assert.equal(resolveManualLocation('  Example village  ').areaLabel, 'Example village');
  assert.equal(resolveManualLocation('Fort').areaLabel, 'Jaffna Town · Fort');
});

test('a posted meal directs waiting users to the local hub, then the hub to delivery', () => {
  const posted = { ...food, stage: 'awaiting_hub_allocation', hubAccepted: false };
  const lists = tasks([posted]);
  assert.deepEqual(ids(lists.hub), [posted.id]);
  assert.deepEqual(ids(lists.neighbour), []);
  assert.deepEqual(ids(lists.volunteer), []);
  for (const role of ['donor', 'volunteer', 'neighbour']) {
    assert.deepEqual(step(role, posted), { target: 'hub', message: 'allocate' });
  }
  assert.equal(step('hub', posted), undefined);
  assert.equal(step('hub', food).target, 'volunteer');
  assert.equal(step('neighbour', food), undefined);
});

test('the picker lists each actionable meal, including reservations during transit', () => {
  const inTransit = { ...food, id: 'two', stage: 'picked_up', volunteerUserId: user, volunteerAccepted: true };
  const received = { ...food, id: 'three', stage: 'arrived_at_hub' };
  const full = { ...food, id: 'full', outsiderPortionsAvailable: 0 };
  const lists = tasks([food, inTransit, received, full]);
  assert.deepEqual(ids(lists.neighbour), ['one', 'two', 'three']);
  assert.deepEqual(ids(lists.volunteer), ['two', 'one', 'full']);
  assert.deepEqual(ids(lists.hub), ['three']);
  assert.deepEqual(ids(lists.donor), ['two']);
  assert.equal(canReserve(full, user), false);
  assert.equal(step('volunteer', received).message, 'inspect');
  assert.equal(step('hub', { ...food, stage: 'ready_for_neighbour' }).message, 'reserve');
});

test('a guest cannot see someone else’s donor tracker or count distant, declined or filtered offers', () => {
  const distant = { ...food, id: 'far', donorArea: 'Far village', hubName: 'Far village Hub' };
  const foreign = { ...food, id: 'other', donorUserId: 'other', declinedVolunteerIds: ['vol-user-local'] };
  const lists = tasks([foreign, distant], ['Halal']);
  assert.deepEqual(lists.donor.map(item => item.donation.id), ['far']);
  assert.deepEqual(ids(lists.volunteer), []);
  assert.deepEqual(ids(lists.neighbour), []);
  assert.deepEqual(lists.hub.map(item => item.donation.id), ['other']);
  assert.deepEqual(ids(tasks([foreign, distant]).neighbour), ['other']);
});

test('own trips and pickups stay reachable after changing area or food filters', () => {
  const trip = {
    ...reserved, stage: 'picked_up', volunteerUserId: user, volunteerAccepted: true,
    hubName: 'Far village Hub', donorArea: 'Far village',
  };
  const lists = tasks([trip], ['Halal']);
  assert.deepEqual(ids(lists.volunteer), [trip.id]);
  assert.deepEqual(ids(lists.neighbour), [trip.id]);
  assert.deepEqual(lists.hub, []);
  assert.equal(canReserve(trip, user), false);
  assert.equal(canReserve(trip, 'second'), true);
  assert.equal(canReserve({ ...food, acceptedReceiverUserId: 'legacy' }, user), false);
});

test('a closed, unsafe or out-of-time batch never contributes a task or a demo action', () => {
  for (const change of [
    { stage: 'collected' }, { stage: 'blocked_unsafe' }, { stage: 'hub_rejected' },
    { stage: 'cancelled_expired' }, { clockState: 'RED' }, { safeUntilMs: 1000 },
  ]) {
    const d = { ...reserved, ...change, hubUserId: user, volunteerUserId: user };
    for (const [role, list] of Object.entries(tasks([d]))) {
      assert.equal(ids(list).length, 0);
      assert.equal(step(role, d), undefined);
    }
  }
});

test('only the assigned home delivery pass loses in-person actions', () => {
  const ready = { ...reserved, stage: 'ready_for_neighbour', portionsConfirmed: 1 };
  assert.equal(step('neighbour', ready).message, 'handout');
  assert.equal(step('hub', ready).message, 'pickup');
  for (const status of ['accepted', 'picked_up']) {
    const d = {
      ...ready, outsiderDeliveryStatus: status, outsiderDeliveryVolunteerUserId: 'courier',
      outsiderDeliveryPassCode: pass.code,
    };
    assert.ok(isWithCourier(d, pass));
    assert.equal(isWithCourier(d, { ...pass, code: '5678' }), false);
    assert.equal(step('neighbour', d), undefined);
    assert.deepEqual(ids(tasks([d]).hub), []);
    assert.deepEqual(ids(getRoleMeals([d], 'courier', here, [], 1000, d.id).volunteer), [d.id]);
  }
});
