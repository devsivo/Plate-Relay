// A continuation includes every event in the previous snapshot in the same order.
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
