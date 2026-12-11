import type {
  DietaryTag,
  DonorSource,
  FoodCategory,
  FoodQualityAnalysis,
  SafetyFlag,
} from '../types';
import {
  FIXED_MAX_WINDOW_MINUTES,
  evaluateSafetyRules,
  formatClockTime,
} from './safetyAndMatching';

export type CloudAiProvider = 'gemini';

const KEY_STORAGE = 'plate_relay_ai_key_gemini';

export function getSavedAiConfig(): { provider: CloudAiProvider; apiKey: string } {
  try {
    return { provider: 'gemini', apiKey: localStorage.getItem(KEY_STORAGE) || '' };
  } catch {
    return { provider: 'gemini', apiKey: '' };
  }
}

export function saveAiConfig(_provider: CloudAiProvider, apiKey?: string): void {
  try {
    if (apiKey === undefined) return;
    const cleaned = apiKey.trim();
    if (cleaned) localStorage.setItem(KEY_STORAGE, cleaned);
    else localStorage.removeItem(KEY_STORAGE);
  } catch {
    // ignore storage errors
  }
}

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
    aiSafeMinutesCap: params.isFood ? params.rawSafeMinutes : 0,
  });

  const qualityGrade: FoodQualityAnalysis['qualityGrade'] = safety.isBlocked
    ? 'Unsafe / Blocked'
    : safety.requiresStewardReview || params.qualityScore < 72
    ? 'Needs Check'
    : 'Fresh / Safe';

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

const VISION_JSON_PROMPT = [
  'You are an expert food safety inspector for a community surplus food relay.',
  'First verify if the image actually shows real food (not a screenshot, certificate, text, or random object).',
  'Return ONLY valid JSON with these exact keys:',
  '{',
  '  "isFood": boolean,',
  '  "detectedFoodTitle": string (e.g. "Vegetable Rice & Curry" or "Screenshot / Certificate (Not Food)"),',
  '  "detectedCategory": "cooked" | "bakery" | "packaged" | "produce",',
  '  "estimatedPortions": number (1 to 60, estimated servings visible in image),',
  '  "estimatedMinutesSinceCooked": number (0 for produce/packaged, 15-60 for fresh cooked/bakery),',
  '  "keptTempControlled": boolean (true if hot warmer, insulated box, or chilled display visible),',
  '  "suggestedDietaryTags": array including either "Veg" or "Non-Veg", plus applicable labels from ["Veg", "Non-Veg", "Halal", "No Beef", "No Pork", "Dairy-Free"],',
  '  "qualityScore": number (0 if not food or spoiled, 1-100 if food),',
  '  "spoilageRisk": "low" | "moderate" | "high",',
  '  "isRawProhibited": boolean (true if raw fish, raw meat, or raw seafood),',
  '  "isPartlyEaten": boolean (true if half-eaten plate leftovers),',
  '  "containerSealedLikely": boolean,',
  '  "lightingOk": boolean,',
  '  "sharpnessOk": boolean,',
  '  "recommendedSafeMinutes": number (0 if not food, raw, or spoiled; max 120 ambient cooked, 180 temp-controlled cooked, 240 bakery, 360 produce/packaged),',
  '  "summary": string (1 clear sentence explaining what is in the image, quality, and safe time)',
  '}',
].join('\n');

async function analyzeWithCloudVlm(params: {
  provider: 'gemini';
  apiKey: string;
  photoDataUrl: string;
  donorSource: DonorSource;
}): Promise<FoodQualityAnalysis> {
  let rawText = '';
  let modelLabel = '';
  let providerId: FoodQualityAnalysis['provider'] = 'gemini-free';

  if (params.provider === 'gemini') {
    providerId = 'gemini-free';
    modelLabel = 'Gemini 2.5 Flash Vision';
    const match = params.photoDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) throw new Error('Invalid image format');
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        params.apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: VISION_JSON_PROMPT },
                { inline_data: { mime_type: match[1], data: match[2] } },
              ],
            },
          ],
          generationConfig: { temperature: 0.1, responseMimeType: 'application/json' },
        }),
      }
    );
    if (!res.ok) throw new Error(`Gemini error ${res.status}`);
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  }

  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Model did not return structured JSON.');
  const parsed = JSON.parse(jsonMatch[0]) as CloudVisionJson;

  return buildAnalysisFromCloudJson({
    parsed,
    providerId,
    modelLabel,
    donorSource: params.donorSource,
  });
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
  onStatus?: (msg: string) => void;
}): Promise<FoodQualityAnalysis> {
  const { apiKey } = getSavedAiConfig();
  if (!apiKey) {
    throw new Error('Add your Gemini API key to use food photo verification.');
  }
  params.onStatus?.('Analyzing food quality with Gemini 2.5 Flash Vision…');
  return analyzeWithCloudVlm({
    provider: 'gemini',
    apiKey,
    photoDataUrl: params.photoDataUrl,
    donorSource: params.donorSource,
  });
}
