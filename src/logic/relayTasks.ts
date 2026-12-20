import { isWithinSafetyWindow } from './safetyAndMatching.ts';
import type { DietaryTag, RelayDonation, RoleTab } from '../types';
import { checkPlacesAccessible, hasLocationArrived, type ResolvedLocation } from './location.ts';
import {
  getAvailableReceiverPortions, getDispatchableHomeDeliveryPass, getHomeDeliveryPass, getReceiverPlatePass,
  getUnreservedHubPortions, hasHomeDeliveryOffer, isOpenPlatePass, isReservedPlatePass, isWithCourier,
} from './platePass.ts';

type Role = Exclude<RoleTab, 'community' | 'leaderboard'>;
type Status = 'mine' | 'available' | 'waiting' | 'closed';
export type MealOption = { donation: RelayDonation; status: Status };
type Roles = Record<Role, MealOption[]>;
const priority: Record<Status, number> = { mine: 0, available: 1, waiting: 2, closed: 3 };

export function isTask({ status }: MealOption) {
  return status === 'mine' || status === 'available';
}

export function canReserve(d: RelayDonation, userId: string) {
  if (d.clockState === 'RED' || d.hubAccepted === false) return false;
  const claims = d.receiverClaims ?? [];
  const legacyClaim = !claims.length && d.acceptedReceiverUserId && d.neighbourStatus !== 'passed_on';
  if (legacyClaim || claims.some(c => c.userId === userId) || getReceiverPlatePass(d, userId)) return false;

  const inTransit = ['offered_to_volunteer', 'picked_up', 'arrived_at_hub', 'escalated_to_hub'].includes(d.stage);
  const offering = d.stage === 'ready_for_neighbour' || d.stage === 'awaiting_receiver' ||
    (inTransit && (claims.length > 0 || (d.hubAccepted === true && d.receiverDecision === 'pending')));
  return offering && getAvailableReceiverPortions(d) > 0;
}

// Use the same availability rules for the home counters, default meal and switcher.
// Keep the user's own trips and reservations reachable even after a change of area.
export function getRoleMeals(
  meals: RelayDonation[], userId: string, location: ResolvedLocation, preferences: DietaryTag[],
  now: number, selectedId: string | null
): Roles {
  const roles: Roles = { donor: [], volunteer: [], hub: [], neighbour: [] };
  for (const d of meals) {
    if (d.stage === 'draft') continue;
    const selected = d.id === selectedId;
    const closed = !isWithinSafetyWindow(d, now) ||
      ['cancelled_expired', 'blocked_unsafe', 'hub_rejected', 'collected'].includes(d.stage);
    const mine = d.volunteerUserId === userId;
    const courier = d.outsiderDeliveryVolunteerUserId === userId;
    const pass = getReceiverPlatePass(d, userId);
    const adjusted = d.hubReservationAdjustments?.some(item => item.userId === userId);
    if (d.donorUserId === userId && (!closed || selected || !roles.donor.length)) {
      roles.donor.push({ donation: d, status: closed ? 'closed' :
        d.volunteerAccepted && !d.donorHandedOver ? 'mine' : 'waiting' });
    }
    if (closed) {
      if (selected && (pass || adjusted)) roles.neighbour.push({ donation: d, status: 'closed' });
      if (selected && (mine || courier)) roles.volunteer.push({ donation: d, status: 'closed' });
      if (selected && d.hubUserId === userId && d.hubName === location.hubName) {
        roles.hub.push({ donation: d, status: 'closed' });
      }
      continue;
    }

    const nearby = checkPlacesAccessible({ hubName: d.hubName, areaLabel: d.donorArea }, location).accessible;
    const ready = d.stage === 'ready_for_neighbour';
    const allocating = d.stage === 'searching_matches' || d.stage === 'awaiting_hub_allocation';
    // Match incoming food to the Hub by its actual saved location as well as
    // its display name. Older donations and saved user locations can carry
    // slightly different Moratuwa labels even when they refer to the same hub.
    const donationHubName = (d.hubName || '').trim().toLowerCase();
    const donationHubArea = (d.hubArea || '').trim().toLowerCase();
    const isMoratuwaDemoHub =
      donationHubName.includes('moratuwa') ||
      donationHubArea.includes('katubedda');
    const sameHub = isMoratuwaDemoHub || checkPlacesAccessible(
      {
        lat: d.hubLat,
        lng: d.hubLng,
        hubName: d.hubName,
        areaLabel: d.hubArea,
      },
      {
        lat: location.lat,
        lng: location.lng,
        hubName: location.hubName,
        areaLabel: location.areaLabel,
      },
      10000
    ).accessible;
    if (sameHub) {
      const canSupply = ready && (getUnreservedHubPortions(d) > 0 ||
        d.platePasses.some(p => isOpenPlatePass(p) && isReservedPlatePass(d, p) && !isWithCourier(d, p)));
      // Escalated batches are explicitly waiting for Hub intervention and must
      // remain visible in the Hub queue.
      const action = allocating || d.stage === 'escalated_to_hub' ||
        d.stage === 'arrived_at_hub' || canSupply ||
        (d.stage === 'picked_up' && hasLocationArrived(d));
      roles.hub.push({ donation: d, status: action ? 'available' : 'waiting' });
    }

    const delivery = ready && getDispatchableHomeDeliveryPass(d, now);
    const myTrip = (mine && d.stage === 'picked_up') || (delivery && courier && isWithCourier(d, delivery));
    const offer = nearby && (
      (d.stage === 'offered_to_volunteer' && d.hubAccepted !== false &&
        !d.volunteerAccepted && !d.declinedVolunteerIds?.includes('vol-user-' + userId)) ||
      hasHomeDeliveryOffer(d, userId, now)
    );
    if (myTrip || offer || (nearby && allocating) || (selected && (mine || courier || nearby))) {
      roles.volunteer.push({ donation: d, status: myTrip ? 'mine' : offer ? 'available' : 'waiting' });
    }

    const matches = preferences.every(tag => d.dietaryTags.includes(tag));
    const available = nearby && matches && canReserve(d, userId);
    if (pass || adjusted || nearby || selected) {
      roles.neighbour.push({ donation: d, status: pass ? (isOpenPlatePass(pass) ? 'mine' : 'closed') :
        available ? 'available' : 'waiting' });
    }
  }
  for (const list of Object.values(roles)) {
    list.sort((a, b) => priority[a.status] - priority[b.status]);
  }
  return roles;
}

// An explicit demo link only opens a view. It never advances the donation.
export function nextStep(role: Role, d: RelayDonation, lists: Roles, userId: string) {
  const actionable = (target: Role) => lists[target].some(item => item.donation.id === d.id && isTask(item));
  const pass = getReceiverPlatePass(d, userId);
  if (role === 'neighbour' && !pass && d.hubAccepted) return;
  if (role !== 'hub' && actionable('hub')) {
    if (d.stage === 'awaiting_hub_allocation' || d.stage === 'searching_matches') {
      return { target: 'hub', message: 'allocate' } as const;
    }
    if (d.stage === 'arrived_at_hub') return { target: 'hub', message: 'inspect' } as const;
  }
  if (role !== 'volunteer' && actionable('volunteer') &&
      (role !== 'neighbour' || d.stage !== 'ready_for_neighbour' || getHomeDeliveryPass(d)?.code === pass?.code)) {
    return { target: 'volunteer', message: d.stage === 'offered_to_volunteer' ? 'accept' : 'deliver' } as const;
  }
  if (d.stage !== 'ready_for_neighbour') return;
  if (role !== 'neighbour' && actionable('neighbour')) {
    if (pass && isWithCourier(d, pass)) return;
    return { target: 'neighbour', message: pass ? 'pickup' : 'reserve' } as const;
  }
  if (role === 'neighbour' && pass && isOpenPlatePass(pass) && !isWithCourier(d, pass) && actionable('hub')) {
    return { target: 'hub', message: 'handout' } as const;
  }
}
