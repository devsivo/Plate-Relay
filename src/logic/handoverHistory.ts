export function compareHandoverHistory(current: unknown, incoming: unknown): number {
  if (!Array.isArray(current) || !Array.isArray(incoming)) return 0;
  if (current.length === incoming.length) return 0;

  const incomingIsLonger = incoming.length > current.length;
  const earlier = incomingIsLonger ? current : incoming;
  const later = incomingIsLonger ? incoming : current;
  if (earlier.length === 0 || !earlier.every((entry, index) =>
    typeof entry?.id === 'string' && entry.id === later[index]?.id
  )) return 0;

  return incomingIsLonger ? 1 : -1;
}

// Keep the same precedence in browser storage and the development relay API.
// Claim counts are unbounded relative to the number of stages. They must never
// turn a completed check-in back into a delivery in progress.
const stages = [
  'draft', 'searching_matches', 'awaiting_hub_allocation', 'awaiting_receiver',
  'escalated_to_hub', 'offered_to_volunteer', 'picked_up', 'arrived_at_hub',
  'ready_for_neighbour', 'cancelled_expired', 'hub_rejected', 'blocked_unsafe', 'collected',
];
const deliveryStages = ['none', 'requested', 'accepted', 'picked_up', 'delivered'];

type Snapshot = {
  stage?: unknown;
  handoverLog?: unknown;
  outsiderDeliveryStatus?: unknown;
  receiverClaims?: unknown;
  portionsHandedOut?: unknown;
  liveTracking?: unknown;
  outsiderDeliveryTracking?: unknown;
  pickupChecklist?: {
    containerSealed?: boolean;
    looksSmellsNormal?: boolean;
  };
};

function count(value: unknown) {
  return Array.isArray(value) ? value.length : 0;
}

function lastUpdate(tracking: unknown) {
  return tracking && typeof tracking === 'object' && 'lastUpdatedMs' in tracking
    ? Number(tracking.lastUpdatedMs) || 0 : 0;
}

export function mergeDonation<T extends Snapshot>(current: T, incoming: T): T {
  const mergedChecklist = {
    containerSealed: Boolean(current.pickupChecklist?.containerSealed || incoming.pickupChecklist?.containerSealed),
    looksSmellsNormal: Boolean(current.pickupChecklist?.looksSmellsNormal || incoming.pickupChecklist?.looksSmellsNormal),
  };
  const withMergedChecklist = (donation: T): T => ({
    ...donation,
    pickupChecklist: { ...donation.pickupChecklist, ...mergedChecklist },
  });
  const progress = stages.indexOf(String(incoming.stage)) - stages.indexOf(String(current.stage));
  if (progress) return withMergedChecklist(progress > 0 ? incoming : current);

  // An explicit release or new request can legitimately lower a counter.
  const history = compareHandoverHistory(current.handoverLog, incoming.handoverLog);
  if (history) return withMergedChecklist(history > 0 ? incoming : current);

  const rank = (d: T) => [
    Number(d.portionsHandedOut) || 0,
    deliveryStages.indexOf(String(d.outsiderDeliveryStatus || 'none')),
    count(d.receiverClaims),
    count(d.handoverLog),
    lastUpdate(d.outsiderDeliveryTracking),
    lastUpdate(d.liveTracking),
  ];
  const previous = rank(current);
  const next = rank(incoming);
  const difference = next.findIndex((value, i) => value !== previous[i]);
  return withMergedChecklist(difference === -1 || next[difference] > previous[difference] ? incoming : current);
}
