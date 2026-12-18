import { isWithinSafetyWindow } from './safetyAndMatching.ts';
import type { PlatePass, RelayDonation } from '../types';

export function isOpenPlatePass(pass: PlatePass): boolean {
  return pass.status === 'active' || pass.status === 'on_the_way';
}

function isLegacyReservation(donation: RelayDonation): boolean {
  return !donation.receiverClaims?.length && Boolean(donation.acceptedReceiverUserId) &&
    donation.neighbourStatus !== 'passed_on';
}

export function getReceiverPlatePass(donation: RelayDonation, userId?: string): PlatePass | undefined {
  if (!userId) return undefined;
  const claim = donation.receiverClaims?.find((item) => item.userId === userId);
  const code = claim?.passCode ?? (isLegacyReservation(donation) &&
    donation.acceptedReceiverUserId === userId ? donation.platePassCode : undefined);
  const passes = donation.platePasses.filter((pass) =>
    pass.status !== 'passed_on' && (pass.userId === userId || (!pass.userId && pass.code === code))
  );
  return passes.find(isOpenPlatePass) ?? passes[0];
}

export function isReservedPlatePass(donation: RelayDonation, pass: PlatePass): boolean {
  return Boolean(pass.userId || donation.receiverClaims?.some((claim) => claim.passCode === pass.code) ||
    (isLegacyReservation(donation) && pass.code === donation.platePassCode));
}

export function getReservedHubPortions(donation: RelayDonation): number {
  return donation.platePasses.reduce((total, pass) =>
    isOpenPlatePass(pass) && isReservedPlatePass(donation, pass) ? total + pass.portions : total, 0
  );
}

export function getUnreservedHubPortions(donation: RelayDonation): number {
  return Math.max(0, donation.portionsConfirmed - donation.portionsHandedOut - getReservedHubPortions(donation));
}

export function getHomeDeliveryPass(donation: RelayDonation): PlatePass | undefined {
  if (donation.outsiderDeliveryPassCode) {
    return donation.platePasses.find((pass) => pass.code === donation.outsiderDeliveryPassCode);
  }

  if ((donation.receiverClaims?.length ?? 0) > 1) return undefined;
  return getReceiverPlatePass(donation, donation.acceptedReceiverUserId);
}

export function getDispatchableHomeDeliveryPass(donation: RelayDonation, nowMs: number): PlatePass | undefined {
  if (donation.stage !== 'ready_for_neighbour' || !isWithinSafetyWindow(donation, nowMs)) return undefined;
  const pass = getHomeDeliveryPass(donation);
  return pass && isReservedPlatePass(donation, pass) && isOpenPlatePass(pass) && pass.portions > 0 &&
    pass.portions <= donation.portionsConfirmed - donation.portionsHandedOut ? pass : undefined;
}

export function canRequestHomeDelivery(donation: RelayDonation, userId: string, now: number): boolean {
  const pass = getReceiverPlatePass(donation, userId);
  if (!pass || !getDispatchableHomeDeliveryPass({ ...donation, outsiderDeliveryPassCode: pass.code }, now)) return false;
  const busy = ['requested', 'accepted', 'picked_up'].includes(donation.outsiderDeliveryStatus ?? '');
  return !busy || !getDispatchableHomeDeliveryPass(donation, now);
}

export function hasHomeDeliveryOffer(donation: RelayDonation, userId: string, now: number): boolean {
  return donation.outsiderDeliveryStatus === 'requested' &&
    !donation.declinedHomeDeliveryUserIds?.includes(userId) &&
    Boolean(getDispatchableHomeDeliveryPass(donation, now));
}

export function collectHomeDelivery(donation: RelayDonation, volunteerUserId: string, nowMs: number): RelayDonation | undefined {
  if (donation.outsiderDeliveryStatus !== 'picked_up' ||
    donation.outsiderDeliveryVolunteerUserId !== volunteerUserId) return undefined;
  const pass = getDispatchableHomeDeliveryPass(donation, nowMs);
  if (!pass) return undefined;

  const portionsHandedOut = donation.portionsHandedOut + pass.portions;
  const allCollected = portionsHandedOut === donation.portionsConfirmed;
  const platePasses = donation.platePasses.map((item) => item.code === pass.code
    ? { ...item, status: 'collected' as const, collectedAtMs: nowMs }
    : item);
  return {
    ...donation,
    outsiderDeliveryStatus: 'delivered',
    outsiderDeliveryPassCode: pass.code,
    portionsHandedOut,
    platePasses,
    stage: allCollected ? 'collected' : 'ready_for_neighbour',
    neighbourStatus: allCollected ? 'collected' : 'waiting',
  };
}

export function reconcileHubReservations(donation: RelayDonation): RelayDonation {
  let available = Math.max(0, donation.portionsConfirmed - donation.portionsHandedOut);
  const reservations = donation.platePasses
    .filter((pass) => isOpenPlatePass(pass) && isReservedPlatePass(donation, pass))
    .sort((a, b) => a.issuedAtMs - b.issuedAtMs);
  const claims = donation.receiverClaims ?? [];
  const approvedByCode = new Map<string, number>();
  const adjustments: NonNullable<RelayDonation['hubReservationAdjustments']> = [];
  for (const pass of reservations) {
    const approvedPortions = Math.min(available, pass.portions);
    available -= approvedPortions;
    approvedByCode.set(pass.code, approvedPortions);
    const userId = pass.userId ?? claims.find((claim) => claim.passCode === pass.code)?.userId ??
      donation.acceptedReceiverUserId;
    if (userId && approvedPortions < pass.portions) {
      adjustments.push({ userId, requestedPortions: pass.portions, approvedPortions });
    }
  }
  if (!reservations.some((pass) => approvedByCode.get(pass.code) !== pass.portions)) return donation;

  const receiverClaims = claims.flatMap((claim) => {
    const portions = approvedByCode.get(claim.passCode) ?? claim.portions;
    return portions > 0 ? [{ ...claim, portions }] : [];
  });
  const platePasses = donation.platePasses.flatMap((pass) => {
    const portions = approvedByCode.get(pass.code) ?? pass.portions;
    return portions > 0 ? [{ ...pass, portions }] : [];
  });
  const latestClaim = receiverClaims[receiverClaims.length - 1];
  const legacyPass = !claims.length && platePasses.find((pass) => pass.code === donation.platePassCode);
  return {
    ...donation,
    receiverClaims,
    receiverDecision: latestClaim?.decision ?? (legacyPass ? donation.receiverDecision : 'pending'),
    acceptedReceiverUserId: latestClaim?.userId ?? (legacyPass ? donation.acceptedReceiverUserId : undefined),
    requestedPortions: receiverClaims.reduce((sum, claim) => sum + claim.portions, 0) || (legacyPass ? legacyPass.portions : 0),
    platePasses,
    hubReservationAdjustments: adjustments,
  };
}

export function getAvailableReceiverPortions(donation: RelayDonation): number {
  const claimed = donation.receiverClaims?.reduce((total, claim) => total + claim.portions, 0) ?? 0;
  const available = Math.max(0, (donation.outsiderPortionsAvailable ?? donation.portionsPosted) - claimed);
  return donation.stage === 'ready_for_neighbour'
    ? Math.min(available, getUnreservedHubPortions(donation))
    : available;
}

export function trimUnreservedPlatePasses(donation: RelayDonation): PlatePass[] {
  let available = getUnreservedHubPortions(donation);
  return donation.platePasses.flatMap((pass) => {
    if (!isOpenPlatePass(pass) || isReservedPlatePass(donation, pass)) return [pass];
    const portions = Math.min(available, pass.portions);
    available -= portions;
    if (portions === 0) return [];
    return [portions === pass.portions ? pass : { ...pass, portions }];
  });
}

export function isWithCourier(donation: RelayDonation, pass: PlatePass): boolean {
  return (donation.outsiderDeliveryStatus === 'accepted' || donation.outsiderDeliveryStatus === 'picked_up') &&
    getHomeDeliveryPass(donation)?.code === pass.code;
}
