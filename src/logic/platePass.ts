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
