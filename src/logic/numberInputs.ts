import type { DonorDraft } from '../types';

// Match the hub's existing maximum received count.
export const MAX_MEALS = 500;
export const MINUTE_MS = 60_000;

// Preserve the text while editing. In particular, '' is never "just now",
// and a pasted "1.5" must not become 1 or 15.
export function wholeNumber(text: string, min: number, max = Number.MAX_SAFE_INTEGER): number | null {
  if (!/^\d+$/.test(text)) return null;
  const value = Number(text);
  return Number.isSafeInteger(value) && value >= min && value <= max ? value : null;
}

type DraftInputs = Pick<DonorDraft, 'portions' | 'aiAnalysis' | 'elapsedMinutesInput' | 'timeEnteredAtMs'>;

export function readDonorInputs(draft: DraftInputs, nowMs: number) {
  // Existing saved drafts can contain a numeric portion count. Only suggest
  // a photo estimate until the donor has typed (or cleared) the field.
  const portionsInput = String(draft.portions ?? draft.aiAnalysis?.estimatedPortions ?? '');
  const portions = wholeNumber(portionsInput, 1, MAX_MEALS);
  const { elapsedMinutesInput, timeEnteredAtMs } = draft;
  const minutes = wholeNumber(elapsedMinutesInput, 0);
  if (
    minutes === null ||
    typeof timeEnteredAtMs !== 'number' ||
    !Number.isFinite(timeEnteredAtMs) ||
    timeEnteredAtMs > nowMs ||
    minutes * MINUTE_MS > timeEnteredAtMs
  ) {
    return { portionsInput, portions, timing: null };
  }

  // A draft or a slow photo check must not restart the sharing window.
  const preparedAtMs = timeEnteredAtMs - minutes * MINUTE_MS;
  const elapsed = Math.floor((nowMs - preparedAtMs) / MINUTE_MS);
  return {
    portionsInput,
    portions,
    timing: {
      preparedAtMs,
      elapsed,
      display: elapsed === minutes ? elapsedMinutesInput : String(elapsed),
      minuteStartMs: preparedAtMs + elapsed * MINUTE_MS,
    },
  };
}
