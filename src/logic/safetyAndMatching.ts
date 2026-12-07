import type {
  ClockState,
  DonorSource,
  FoodCategory,
  PhotoPreset,
  VolunteerCandidate,
} from '../types';

/**
 * Fixed food-safety rule table (deterministic, transparent, human-editable).
 * Placeholder limits from USDA Danger Zone consumer guidance as cited in Round 1 [10],
 * clearly labeled as placeholders pending Sri Lankan Ministry of Health / SLSI validation.
 */
export const FIXED_MAX_WINDOW_MINUTES: Record<
  FoodCategory,
  { ambient: number; tempControlled: number; label: string }
> = {
  cooked: {
    ambient: 120,
    tempControlled: 180,
    label: 'Cooked meal (2h ambient / 3h hot or chilled placeholder)',
  },
  bakery: {
    ambient: 240,
    tempControlled: 300,
    label: 'Dry bakery goods (4h ambient / 5h sealed)',
  },
  packaged: {
    ambient: 360,
    tempControlled: 480,
    label: 'Factory-sealed packaged food (6h window)',
  },
  produce: {
    ambient: 360,
    tempControlled: 480,
    label: 'Whole uncut produce (6h window)',
  },
};

export interface SafetyEvaluation {
  minutesRemaining: number;
  clockState: ClockState;
  isBlocked: boolean;
  blockReason: string | null;
  requiresStewardReview: boolean;
  ruleExplanation: string;
}

/**
 * Evaluates food safety strictly via plain deterministic rules.
 * AI can suggest tags or flag visible issues, NEVER extend a clock or override a block.
 */
export function evaluateSafetyRules(params: {
  foodCategory: FoodCategory;
  donorSource: DonorSource;
  minutesSinceCooked: number;
  keptTempControlled: boolean;
  aiFlags: PhotoPreset['aiFlags'];
}): SafetyEvaluation {
  const { foodCategory, donorSource, minutesSinceCooked, keptTempControlled, aiFlags } = params;

  const windowSpec = FIXED_MAX_WINDOW_MINUTES[foodCategory];
  const maxMinutes = keptTempControlled ? windowSpec.tempControlled : windowSpec.ambient;
  const minutesRemaining = Math.max(0, maxMinutes - minutesSinceCooked);

  const blockingFlag = aiFlags.find((f) => f.severity === 'block');
  const reviewFlag = aiFlags.find((f) => f.severity === 'review');

  // Hard household safety rule from Round 1: households start with sealed food & whole produce only
  if (donorSource === 'household' && foodCategory === 'cooked') {
    return {
      minutesRemaining: 0,
      clockState: 'RED',
      isBlocked: true,
      blockReason:
        'Rule: Households may only donate sealed packaged food or whole produce — not home-cooked meals.',
      requiresStewardReview: false,
      ruleExplanation: 'Household cooked-food restriction (Round 1 safety rule).',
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
  };
}

/**
 * Ranks volunteers using hard safety filters first, then simple transparent scoring:
 * 1) Must have completed Food-Handling Lesson for cooked food.
 * 2) Leg ETA must be <= 20 minutes (Round 1 core constraint).
 * 3) Rotation fairness bonus: volunteers with fewer legs this week are prioritized
 *    so a handful of people do not carry everything.
 */
export function rankVolunteerCandidates(
  candidates: VolunteerCandidate[],
  foodCategory: FoodCategory
): VolunteerCandidate[] {
  return candidates
    .map((c) => {
      if (c.acceptedThisSession === 'declined') {
        return {
          ...c,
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

export function formatTimeOffsetFromBase(baseHour: number, baseMin: number, addMinutes: number): string {
  const total = baseHour * 60 + baseMin + addMinutes;
  const h24 = Math.floor(total / 60) % 24;
  const m = total % 60;
  const period = h24 >= 12 ? 'pm' : 'am';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${m.toString().padStart(2, '0')} ${period}`;
}
