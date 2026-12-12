import type {
  DietaryTag,
  DonorSource,
  FoodCategory,
  FoodQualityAnalysis,
  SafetyFlag,
  Language,
} from '../types';
import {
  FIXED_MAX_WINDOW_MINUTES,
  evaluateSafetyRules,
  formatClockTime,
} from './safetyAndMatching';

function finalizeBoundedAnalysis(params: {
  provider: FoodQualityAnalysis['provider'];
  modelLabel: string;
  isFood: boolean;
  detectedFoodTitle: string;
  detectedCategory: FoodCategory;
  estimatedPortions: number;
  estimatedMinutesSinceCooked: number;
  estimatedTempControlled: boolean;
  suggestedDietaryTags: DietaryTag[];
  qualityScore: number;
  confidence: number;
  topLabels: { label: string; probability: number }[];
  visualChecks: FoodQualityAnalysis['visualChecks'];
  rawSafeMinutes: number;
  containerSealedLikely: boolean;
  isRawProhibited: boolean;
  isPartlyEaten: boolean;
  summary: string;
  donorSource: DonorSource;
}): FoodQualityAnalysis {
  const now = Date.now();
  const flags: SafetyFlag[] = [];

  if (!params.isFood) {
    flags.push({
      code: 'not_food',
      severity: 'block',
      message:
        'No food detected in this image (appears to be a screenshot, document, or non-food object). Upload a real photo of the food batch.',
    });
  }

  if (params.isRawProhibited) {
    flags.push({
      code: 'raw_meat_fish',
      severity: 'block',
      message: 'Raw meat, raw fish, or uncooked seafood cannot be shared on Plate Relay.',
    });
  }

  if (params.isPartlyEaten) {
    flags.push({
      code: 'partly_eaten',
      severity: 'block',
      message: 'Partly eaten leftovers or plate scraps cannot be shared.',
    });
  }

  if (params.visualChecks.spoilageRisk === 'high') {
    flags.push({
      code: 'spoilage_risk',
      severity: 'block',
      message: 'Possible spoilage, mold, or contamination detected — do not share.',
    });
  } else if (
    params.isFood &&
    (params.visualChecks.spoilageRisk === 'moderate' ||
      !params.visualChecks.lightingOk ||
      !params.visualChecks.sharpnessOk)
  ) {
    flags.push({
      code: 'spoilage_risk',
      severity: 'review',
      message: `Visual check flagged (${params.visualChecks.note}) — Hub Steward must inspect.`,
    });
  }

  if (params.isFood && !params.containerSealedLikely) {
    flags.push({
      code: 'open_lid',
      severity: 'review',
      message: 'Container appears uncovered/open — seal properly before volunteer pickup.',
    });
  }

  const safety = evaluateSafetyRules({
    foodCategory: params.detectedCategory,
    donorSource: params.donorSource,
    minutesSinceCooked: params.estimatedMinutesSinceCooked,
    keptTempControlled: params.estimatedTempControlled,
    aiFlags: flags,
  });

  const qualityGrade: FoodQualityAnalysis['qualityGrade'] = safety.isBlocked
    ? 'Unsafe / Blocked'
    : safety.requiresStewardReview || params.qualityScore < 72
    ? 'Needs Check'
    : 'Visual Check: No Obvious Issue';

  return {
    provider: params.provider,
    modelLabel: params.modelLabel,
    isFood: params.isFood,
    detectedFoodTitle: params.detectedFoodTitle,
    detectedCategory: params.detectedCategory,
    estimatedPortions: params.estimatedPortions,
    estimatedMinutesSinceCooked: params.estimatedMinutesSinceCooked,
    estimatedTempControlled: params.estimatedTempControlled,
    suggestedDietaryTags: params.suggestedDietaryTags,
    qualityGrade,
    qualityScore: params.isFood ? params.qualityScore : 0,
    confidence: params.confidence,
    topLabels: params.topLabels,
    visualChecks: params.visualChecks,
    aiSafeMinutes: params.isFood ? params.rawSafeMinutes : 0,
    boundedSafeMinutes: safety.minutesRemaining,
    safeUntilLabel: formatClockTime(now + safety.minutesRemaining * 60000),
    clockState: safety.clockState,
    containerSealedLikely: params.containerSealedLikely,
    flags,
    summary: params.summary,
    analyzedAtMs: now,
  };
}

interface CloudVisionJson {
  isFood?: boolean;
  detectedFoodTitle?: string;
  detectedCategory?: FoodCategory;
  estimatedPortions?: number;
  estimatedMinutesSinceCooked?: number;
  keptTempControlled?: boolean;
  suggestedDietaryTags?: DietaryTag[];
  qualityScore?: number;
  spoilageRisk?: 'low' | 'moderate' | 'high';
  isRawProhibited?: boolean;
  isPartlyEaten?: boolean;
  containerSealedLikely?: boolean;
  lightingOk?: boolean;
  sharpnessOk?: boolean;
  recommendedSafeMinutes?: number;
  summary?: string;
}

const DIETARY_ORDER: DietaryTag[] = ['Veg', 'Non-Veg', 'Halal', 'No Beef', 'No Pork', 'Dairy-Free'];

function normalizeSuggestedDietaryTags(tags: DietaryTag[], preferNonVeg = false): DietaryTag[] {
  const unique = new Set<DietaryTag>();
  for (const tag of tags) {
    if (DIETARY_ORDER.includes(tag)) {
      unique.add(tag);
    }
  }
  if (unique.has('Veg') && unique.has('Non-Veg')) {
    if (preferNonVeg) unique.delete('Veg');
    else unique.delete('Non-Veg');
  }
  if (!unique.has('Veg') && !unique.has('Non-Veg')) {
    unique.add(preferNonVeg ? 'Non-Veg' : 'Veg');
  }
  if (unique.has('Veg')) {
    unique.add('No Beef');
    unique.add('No Pork');
  }
  return DIETARY_ORDER.filter((tag) => unique.has(tag));
}



function buildAnalysisFromCloudJson(params: {
  parsed: CloudVisionJson;
  providerId: FoodQualityAnalysis['provider'];
  modelLabel: string;
  donorSource: DonorSource;
}): FoodQualityAnalysis {
  const { parsed, providerId, modelLabel, donorSource } = params;
  const isFood = parsed.isFood !== false;
  const category: FoodCategory =
    parsed.detectedCategory &&
    ['cooked', 'bakery', 'packaged', 'produce'].includes(parsed.detectedCategory)
      ? parsed.detectedCategory
      : 'cooked';

  const allowedTags: DietaryTag[] = ['Veg', 'Non-Veg', 'Halal', 'No Beef', 'No Pork', 'Dairy-Free'];
  const validSuggestedTags = Array.isArray(parsed.suggestedDietaryTags)
    ? parsed.suggestedDietaryTags.filter((t): t is DietaryTag => allowedTags.includes(t))
    : [];
  const rawTitleLower = (parsed.detectedFoodTitle || '').toLowerCase();
  const titleLooksNonVeg = /\b(chicken|fish|beef|pork|mutton|lamb|shrimp|prawn|seafood|egg|meat|bacon|ham|steak)\b/.test(
    rawTitleLower
  );
  const normalizedTags = isFood
    ? normalizeSuggestedDietaryTags(validSuggestedTags, titleLooksNonVeg || validSuggestedTags.includes('Non-Veg'))
    : [];
  const estimatedPortions = Math.max(1, Math.min(80, Math.round(parsed.estimatedPortions ?? 8)));
  const estimatedMinutesSinceCooked = Math.max(
    0,
    Math.min(
      240,
      Math.round(
        parsed.estimatedMinutesSinceCooked ??
          (category === 'produce' || category === 'packaged' ? 0 : 15)
      )
    )
  );
  const estimatedTempControlled = Boolean(parsed.keptTempControlled);

  const spec = FIXED_MAX_WINDOW_MINUTES[category];
  const ceiling = estimatedTempControlled ? spec.tempControlled : spec.ambient;
  const rawSafeMinutes =
    !isFood || parsed.isRawProhibited || parsed.isPartlyEaten || parsed.spoilageRisk === 'high'
      ? 0
      : Math.min(ceiling, Math.max(0, Math.round(parsed.recommendedSafeMinutes ?? ceiling)));

  return finalizeBoundedAnalysis({
    provider: providerId,
    modelLabel,
    isFood,
    detectedFoodTitle: parsed.detectedFoodTitle || (isFood ? 'Food batch' : 'Non-food image'),
    detectedCategory: category,
    estimatedPortions,
    estimatedMinutesSinceCooked,
    estimatedTempControlled,
    suggestedDietaryTags: normalizedTags,
    qualityScore: isFood ? Math.max(0, Math.min(100, Math.round(parsed.qualityScore ?? 80))) : 0,
    confidence: 0.92,
    topLabels: [{ label: parsed.detectedFoodTitle || category, probability: 0.92 }],
    visualChecks: {
      lightingOk: parsed.lightingOk ?? true,
      sharpnessOk: parsed.sharpnessOk ?? true,
      spoilageRisk: parsed.spoilageRisk ?? 'low',
      note: parsed.summary || 'Multimodal vision inspection complete.',
    },
    rawSafeMinutes,
    containerSealedLikely: Boolean(parsed.containerSealedLikely),
    isRawProhibited: Boolean(parsed.isRawProhibited),
    isPartlyEaten: Boolean(parsed.isPartlyEaten),
    summary: parsed.summary || 'Completed multimodal food quality analysis.',
    donorSource,
  });
}

export async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read photo file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxWidth = 640;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function analyzeFoodPhotoQuality(params: {
  photoDataUrl: string;
  donorSource: DonorSource;
  minutesSinceCooked: number;
  keptTempControlled: boolean;
  containerSealedConfirmed: boolean;
  language: Language;
  onStatus?: (msg: string) => void;
}): Promise<FoodQualityAnalysis> {
  const statusText: Record<Language, string> = {
    en: 'Analyzing food quality with Gemini 3.5 Flash Lite Vision…',
    si: 'Gemini AI මගින් ආහාරයේ දෘශ්‍ය තත්ත්වය පරීක්ෂා කරයි…',
    ta: 'Gemini AI மூலம் உணவின் தோற்றத் தரம் சரிபார்க்கப்படுகிறது…',
  };
  params.onStatus?.(statusText[params.language]);
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('You are offline. Your photo is kept on this device; reconnect to run the required AI food check.');
  }

  let lastError: Error | null = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 25000);
    try {
      const response = await fetch('/api/analyze-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          photoDataUrl: params.photoDataUrl,
          keptTempControlled: params.keptTempControlled,
          language: params.language,
        }),
        signal: controller.signal,
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
        result?: CloudVisionJson;
        provider?: string;
        modelLabel?: string;
      };
      if (!response.ok) {
        const retryable = response.status === 408 || response.status === 429 ||
          response.status >= 500;
        if (retryable && attempt === 0) {
          lastError = new Error(payload.message || `AI service temporarily unavailable (${response.status}). Retrying…`);
        } else {
          throw new Error(payload.message || payload.error || `Gemini request failed (${response.status})`);
        }
      } else {
        if (!payload.result) throw new Error('Gemini returned an empty analysis.');
        return buildAnalysisFromCloudJson({
          parsed: payload.result,
          providerId: 'gemini-free',
          modelLabel: payload.modelLabel || 'Gemini 3.5 Flash Lite Vision',
          donorSource: params.donorSource,
        });
      }
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('AI food check failed.');
      if (attempt === 1 || (typeof navigator !== 'undefined' && !navigator.onLine)) {
        if (lastError.name === 'AbortError') {
          throw new Error('The AI food check timed out on this slow connection. Your photo is still here; tap Check again when the connection improves.');
        }
        throw lastError;
      }
    } finally {
      window.clearTimeout(timeoutId);
    }
    await new Promise((resolve) => window.setTimeout(resolve, 900));
  }
  throw lastError || new Error('AI food check is temporarily unavailable. Please try again.');

}
