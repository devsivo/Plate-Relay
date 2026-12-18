import type {
  ClockState,
  DonorSource,
  FoodCategory,
  PlatePass,
  RelayDonation,
  SafetyFlag,
  VolunteerCandidate,
} from '../types';

/**
 * Prototype-only screening windows. These are NOT validated shelf-life limits
 * and must not be presented as proof that food is safe.
 *
 * Sri Lanka Food (Hygiene) Regulations 2011, regulation 15(a), require readily
 * perishable cooked food to be held at <=4°C or >=60°C, with a limited exception
 * for periods not exceeding 2 hours when not exposed/displayed for sale and for
 * necessary preparation/service. This does not establish the prototype's
 * a generic time cap for temperature-controlled holding or the bakery/packaged/produce windows below.
 * The 2-hour cooked-food cap is retained as a conservative prototype cap only.
 * Obtain review from the relevant Sri Lankan food authority / Public Health
 * Inspector before using any of these rules operationally.
 */
export const FIXED_MAX_WINDOW_MINUTES: Record<
  FoodCategory,
  { ambient: number; tempControlled: number; label: string }
> = {
  unselected: { ambient: 0, tempControlled: 0, label: 'Food type not selected.' },
  cooked: {
    ambient: 120,
    tempControlled: 120,
    label: 'Cooked meal (2h prototype cap; temperature control must be verified)',
  },
  bakery: {
    ambient: 240,
    tempControlled: 300,
    label: 'Prototype-only bakery window; not a validated shelf-life',
  },
  packaged: {
    ambient: 360,
    tempControlled: 480,
    label: 'Prototype-only packaged-food window; follow product label/storage instructions',
  },
  produce: {
    ambient: 360,
    tempControlled: 480,
    label: 'Prototype-only produce window; not a validated shelf-life',
  },
};

export interface SafetyEvaluation {
  minutesRemaining: number;
  clockState: ClockState;
  isBlocked: boolean;
  blockReason: string | null;
  requiresStewardReview: boolean;
  ruleExplanation: string;
  detectedFlags: SafetyFlag[];
}

const RAW_PROHIBITED_TERMS = [
  'raw fish',
  'raw meat',
  'raw chicken',
  'raw beef',
  'raw pork',
  'raw prawn',
  'raw shrimp',
  'uncooked meat',
  'uncooked fish',
  'sashimi',
  'sushi',
];

const PARTLY_EATEN_TERMS = ['leftover plate', 'half eaten', 'half-eaten', 'bitten', 'table scrap'];

/**
 * Evaluates listing title + seal confirmation + fixed rules to produce deterministic flags.
 */
export function deriveSafetyFlags(params: {
  title: string;
  containerSealedConfirmed: boolean;
  presetFlags?: SafetyFlag[];
}): SafetyFlag[] {
  if (params.presetFlags && params.presetFlags.length > 0) {
    return params.presetFlags;
  }

  const flags: SafetyFlag[] = [];
  const lowerTitle = params.title.toLowerCase();

  if (RAW_PROHIBITED_TERMS.some((term) => lowerTitle.includes(term))) {
    flags.push({
      code: 'raw_meat_fish',
      severity: 'block',
      message: 'Raw meat, fish, and shellfish cannot be shared through Plate Relay.',
    });
  }

  if (PARTLY_EATEN_TERMS.some((term) => lowerTitle.includes(term))) {
    flags.push({
      code: 'partly_eaten',
      severity: 'block',
      message: 'Previously served or partly eaten food cannot be shared.',
    });
  }

  if (!params.containerSealedConfirmed) {
    flags.push({
      code: 'open_lid',
      severity: 'review',
      message: 'Container not yet marked sealed — seal before pickup for Hub Steward check.',
    });
  }

  return flags;
}

/**
 * Evaluates food safety strictly via plain deterministic rules.
 * Checks and photo hints can flag issues, NEVER extend a clock or override a block.
 */
export function evaluateSafetyRules(params: {
  foodCategory: FoodCategory;
  donorSource: DonorSource;
  minutesSinceCooked: number;
  keptTempControlled: boolean;
  aiFlags: SafetyFlag[];
}): SafetyEvaluation {
  const {
    foodCategory,
    donorSource,
    minutesSinceCooked,
    keptTempControlled,
    aiFlags,
  } = params;

  if (foodCategory === 'unselected' || donorSource === 'unselected') {
    return {
      minutesRemaining: 0,
      clockState: 'RED',
      isBlocked: true,
      blockReason: 'Select the food type and source before sharing this batch.',
      requiresStewardReview: false,
      ruleExplanation: 'Food type and source have not been selected.',
      detectedFlags: aiFlags,
    };
  }

  const windowSpec = FIXED_MAX_WINDOW_MINUTES[foodCategory];
  const ruleMaxMinutes = keptTempControlled ? windowSpec.tempControlled : windowSpec.ambient;
  // Photo-model estimates must never shorten, extend, or certify a food-safety clock.
  const maxMinutes = ruleMaxMinutes;
  const minutesRemaining = Math.max(0, maxMinutes - minutesSinceCooked);

  const blockingFlag = aiFlags.find((f) => f.severity === 'block');
  const reviewFlag = aiFlags.find((f) => f.severity === 'review');

  // Hard household safety rule: households start with sealed food & whole produce only
  if (donorSource === 'household' && foodCategory === 'cooked') {
    return {
      minutesRemaining: 0,
      clockState: 'RED',
      isBlocked: true,
      blockReason:
        'Rule: Households may only donate sealed packaged food or whole produce — not home-cooked meals.',
      requiresStewardReview: false,
      ruleExplanation: 'Household cooked-food restriction.',
      detectedFlags: aiFlags,
    };
  }

  if (blockingFlag) {
    return {
      minutesRemaining: 0,
      clockState: 'RED',
      isBlocked: true,
      blockReason: blockingFlag.message,
      requiresStewardReview: false,
      ruleExplanation: 'Blocked by zero-tolerance food-safety rule (raw meat/fish or opened food).',
      detectedFlags: aiFlags,
    };
  }

  if (minutesRemaining <= 0) {
    return {
      minutesRemaining: 0,
      clockState: 'RED',
      isBlocked: true,
      blockReason: `Safe-Until Clock expired (${minutesSinceCooked} min elapsed exceeds ${maxMinutes} min rule limit).`,
      requiresStewardReview: false,
      ruleExplanation: windowSpec.label,
      detectedFlags: aiFlags,
    };
  }

  const clockState: ClockState = minutesRemaining > 60 ? 'GREEN' : 'AMBER';

  return {
    minutesRemaining,
    clockState,
    isBlocked: false,
    blockReason: null,
    requiresStewardReview: Boolean(reviewFlag),
    ruleExplanation: windowSpec.label,
    detectedFlags: aiFlags,
  };
}

export function isWithinSafetyWindow(donation: RelayDonation, now = Date.now()): boolean {
  return donation.clockState !== 'RED' && Number.isFinite(donation.safeUntilMs) && now < donation.safeUntilMs;
}

/**
 * Computes live remaining minutes and clock state from an absolute epoch timestamp.
 */
export function computeLiveClockState(
  safeUntilMs: number,
  nowMs: number,
  isBlockedOrRejected = false
): { minutesRemaining: number; clockState: ClockState } {
  if (isBlockedOrRejected || !Number.isFinite(safeUntilMs)) {
    return { minutesRemaining: 0, clockState: 'RED' };
  }
  const diffMs = safeUntilMs - nowMs;
  const minutesRemaining = Math.max(0, Math.ceil(diffMs / 60000));
  if (minutesRemaining <= 0) {
    return { minutesRemaining: 0, clockState: 'RED' };
  }
  return {
    minutesRemaining,
    clockState: minutesRemaining > 60 ? 'GREEN' : 'AMBER',
  };
}

/**
 * Ranks volunteers using hard safety filters first, then simple transparent scoring:
 * 1) Must have completed Food-Handling Lesson for cooked food.
 * 2) Leg ETA must be <= 20 minutes (core relay constraint).
 * 3) Rotation fairness bonus: volunteers with fewer legs this week are prioritized
 *    so a handful of people do not carry everything.
 */
export function rankVolunteerCandidates(
  candidates: VolunteerCandidate[],
  foodCategory: FoodCategory,
  declinedIds: string[] = []
): VolunteerCandidate[] {
  return candidates
    .map((c) => {
      if (c.acceptedThisSession === 'declined' || declinedIds.includes(c.id)) {
        return {
          ...c,
          acceptedThisSession: 'declined' as const,
          eligible: false,
          ineligibleReason: 'Declined this offer (no penalty)',
          matchScore: -1,
        };
      }
      if (c.etaMinutes > 20) {
        return {
          ...c,
          eligible: false,
          ineligibleReason: `Leg exceeds 20-min max (${c.etaMinutes} min)`,
          matchScore: 0,
        };
      }
      if (foodCategory === 'cooked' && !c.hasFoodHandlingBadge) {
        return {
          ...c,
          eligible: false,
          ineligibleReason: 'Food-handling badge required for cooked meals',
          matchScore: 0,
        };
      }

      // Simple transparent rule score (max 100): proximity (up to 60) + rotation fairness (up to 40)
      const proximityScore = Math.max(0, 60 - c.etaMinutes * 2.5);
      const rotationBonus = Math.max(0, 40 - c.legsThisWeek * 10);
      return {
        ...c,
        eligible: true,
        ineligibleReason: undefined,
        matchScore: Math.round(proximityScore + rotationBonus),
      };
    })
    .sort((a, b) => {
      if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
      return b.matchScore - a.matchScore;
    });
}

export function formatClockTime(ms: number): string {
  const date = new Date(ms);
  const h24 = date.getHours();
  const m = date.getMinutes();
  const period = h24 >= 12 ? 'pm' : 'am';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${m.toString().padStart(2, '0')} ${period}`;
}

export function formatTimeOffsetFromNow(addMinutes: number, nowMs = Date.now()): string {
  return formatClockTime(nowMs + addMinutes * 60000);
}

// A date and the local number of donations collide when two browsers post
// before syncing. Keep a short, readable suffix for the meal picker.
export function createDonationId(now: number): string {
  const date = new Date(now).toISOString().slice(0, 10).replace(/-/g, '');
  const [a, b] = crypto.getRandomValues(new Uint32Array(2));
  return `PR-${date}-${a.toString(36)}-${b.toString(36).padStart(6, '0')}`;
}

export function generateUniquePassCode(existingCodes: Set<string>): string {
  // A full four-digit range or repeated random values must never hang the UI.
  const start = Math.floor(Math.random() * 9000);
  for (let i = 0; i < 9000; i++) {
    const code = String(1000 + (start + i) % 9000);
    if (!existingCodes.has(code)) return code;
  }
  let next = 10000;
  while (existingCodes.has(String(next))) next++;
  return String(next);
}

export function getActivePlatePass(donation: RelayDonation): PlatePass | null {
  return (
    donation.platePasses.find((p) => p.status === 'on_the_way') ||
    donation.platePasses.find((p) => p.status === 'active') ||
    null
  );
}
