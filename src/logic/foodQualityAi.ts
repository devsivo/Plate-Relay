import type {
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

const GEMINI_KEY_STORAGE = 'plate_relay_gemini_api_key';

export function getSavedGeminiApiKey(): string {
  try {
    return localStorage.getItem(GEMINI_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function saveGeminiApiKey(key: string): void {
  try {
    const cleaned = key.trim();
    if (cleaned) {
      localStorage.setItem(GEMINI_KEY_STORAGE, cleaned);
    } else {
      localStorage.removeItem(GEMINI_KEY_STORAGE);
    }
  } catch {
    // ignore storage errors
  }
}

interface MobileNetPrediction {
  className: string;
  probability: number;
}

interface LoadedMobileNet {
  classify: (
    img: HTMLCanvasElement | HTMLImageElement,
    topk?: number
  ) => Promise<MobileNetPrediction[]>;
}

let cachedModelPromise: Promise<LoadedMobileNet> | null = null;

async function getMobileNetModel(): Promise<LoadedMobileNet> {
  if (!cachedModelPromise) {
    cachedModelPromise = (async () => {
      const tf = await import('@tensorflow/tfjs');
      await tf.ready();
      const mobilenet = await import('@tensorflow-models/mobilenet');
      return mobilenet.load({ version: 2, alpha: 0.5 });
    })();
  }
  return cachedModelPromise;
}

const RAW_SEAFOOD_OR_MEAT_KEYWORDS = [
  'coho',
  'salmon',
  'trout',
  'tench',
  'barracouta',
  'eel',
  'gar',
  'rock beauty',
  'anemone fish',
  'sturgeon',
  'puffer',
  'stingray',
  'shark',
  'king crab',
  'dungeness crab',
  'rock crab',
  'lobster',
  'crayfish',
  'hermit crab',
  'oyster',
  'conch',
  'sushi',
  'butcher shop',
];

const COOKED_KEYWORDS = [
  'plate',
  'soup bowl',
  'consomme',
  'hot pot',
  'hotdog',
  'hamburger',
  'cheeseburger',
  'pizza',
  'burrito',
  'meat loaf',
  'carbonara',
  'mashed potato',
  'guacamole',
  'potpie',
  'wok',
  'frying pan',
  'crock pot',
  'tray',
  'rice',
  'curry',
  'noodle',
  'spaghetti',
  'stew',
];

const BAKERY_KEYWORDS = [
  'bakery',
  'french loaf',
  'bagel',
  'pretzel',
  'croissant',
  'muffin',
  'dough',
  'toast',
  'bun',
  'cake',
  'pastry',
  'pie',
  'waffle',
  'biscuit',
  'chocolate sauce',
];

const PRODUCE_KEYWORDS = [
  'banana',
  'orange',
  'lemon',
  'fig',
  'pineapple',
  'granny smith',
  'apple',
  'strawberry',
  'pomegranate',
  'custard apple',
  'jackfruit',
  'bell pepper',
  'broccoli',
  'cauliflower',
  'zucchini',
  'cucumber',
  'cabbage',
  'mushroom',
  'corn',
  'artichoke',
  'squash',
  'cardoon',
  'rapini',
  'mango',
  'papaya',
];

const PACKAGED_KEYWORDS = [
  'packet',
  'carton',
  'water bottle',
  'pop bottle',
  'milk can',
  'beer bottle',
  'wine bottle',
  'jar',
  'tin',
  'box',
  'crate',
  'hamper',
  'plastic bag',
  'shopping basket',
];

const SEALED_HINT_KEYWORDS = [
  'packet',
  'carton',
  'bottle',
  'jar',
  'tin',
  'box',
  'plastic bag',
  'tupperware',
  'lid',
  'foil',
];

function inferCategoryFromPredictions(
  preds: MobileNetPrediction[],
  fallbackCategory: FoodCategory
): {
  category: FoodCategory;
  detectedTitle: string;
  isRawProhibited: boolean;
  sealedLikely: boolean;
  topConfidence: number;
} {
  const joined = preds.map((p) => p.className.toLowerCase()).join(' | ');
  const top = preds[0] || { className: 'Prepared food', probability: 0.5 };
  const primaryLabel = top.className.split(',')[0].trim();
  const formattedTitle =
    primaryLabel.charAt(0).toUpperCase() + primaryLabel.slice(1);

  const isRawProhibited = RAW_SEAFOOD_OR_MEAT_KEYWORDS.some((kw) => joined.includes(kw));
  const sealedLikely = SEALED_HINT_KEYWORDS.some((kw) => joined.includes(kw));

  let category: FoodCategory = fallbackCategory;
  if (BAKERY_KEYWORDS.some((kw) => joined.includes(kw))) {
    category = 'bakery';
  } else if (PRODUCE_KEYWORDS.some((kw) => joined.includes(kw))) {
    category = 'produce';
  } else if (PACKAGED_KEYWORDS.some((kw) => joined.includes(kw))) {
    category = 'packaged';
  } else if (COOKED_KEYWORDS.some((kw) => joined.includes(kw))) {
    category = 'cooked';
  }

  return {
    category,
    detectedTitle: formattedTitle,
    isRawProhibited,
    sealedLikely,
    topConfidence: top.probability,
  };
}

function inspectCanvasImageQuality(canvas: HTMLCanvasElement): {
  lightingOk: boolean;
  sharpnessOk: boolean;
  spoilageRisk: 'low' | 'moderate' | 'high';
  visualScore: number;
  note: string;
} {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      lightingOk: true,
      sharpnessOk: true,
      spoilageRisk: 'low',
      visualScore: 80,
      note: 'Canvas inspection unavailable; visual checks defaulted.',
    };
  }

  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;
  const totalPixels = width * height;

  let lumSum = 0;
  let edgeDiffSum = 0;
  let moldLikePixels = 0;
  let darkDecayPixels = 0;

  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      lumSum += lum;

      if (x + 2 < width) {
        const nextIdx = (y * width + (x + 2)) * 4;
        const lumNext =
          0.299 * data[nextIdx] + 0.587 * data[nextIdx + 1] + 0.114 * data[nextIdx + 2];
        edgeDiffSum += Math.abs(lum - lumNext);
      }

      // Detect dull greenish-grey mold/spoilage patches or heavy dark bruised spots
      const sat = max === 0 ? 0 : (max - min) / max;
      const isDullOliveGrey = g > r + 10 && g > b + 6 && lum > 45 && lum < 175 && sat < 0.45;
      const isDarkRotPatch = lum < 38 && r > b + 6;
      if (isDullOliveGrey) moldLikePixels += 1;
      if (isDarkRotPatch) darkDecayPixels += 1;
    }
  }

  const sampledCount = Math.max(1, Math.ceil(totalPixels / 4));
  const avgLum = lumSum / sampledCount;
  const avgEdge = edgeDiffSum / sampledCount;
  const moldRatio = moldLikePixels / sampledCount;
  const decayRatio = darkDecayPixels / sampledCount;

  const lightingOk = avgLum >= 42 && avgLum <= 242;
  const sharpnessOk = avgEdge >= 5.5;

  let spoilageRisk: 'low' | 'moderate' | 'high' = 'low';
  if (moldRatio > 0.28 || decayRatio > 0.38) {
    spoilageRisk = 'high';
  } else if (moldRatio > 0.14 || decayRatio > 0.22) {
    spoilageRisk = 'moderate';
  }

  let visualScore = 92;
  if (!lightingOk) visualScore -= 20;
  if (!sharpnessOk) visualScore -= 18;
  if (spoilageRisk === 'moderate') visualScore -= 22;
  if (spoilageRisk === 'high') visualScore -= 55;
  visualScore = Math.max(15, Math.min(98, visualScore));

  const issues: string[] = [];
  if (!lightingOk) issues.push(avgLum < 42 ? 'photo too dark' : 'overexposed');
  if (!sharpnessOk) issues.push('blurry focus');
  if (spoilageRisk === 'high') issues.push('discoloration/spoilage pattern detected');
  else if (spoilageRisk === 'moderate') issues.push('mixed dark/dull patches — inspect closely');

  return {
    lightingOk,
    sharpnessOk,
    spoilageRisk,
    visualScore,
    note: issues.length === 0 ? 'Clear lighting, sharp focus, fresh surface tones' : issues.join(' · '),
  };
}

async function loadDataUrlToCanvas(dataUrl: string): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () => reject(new Error('Could not load image for AI inspection.'));
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 224;
      canvas.height = 224;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable.'));
        return;
      }
      ctx.drawImage(img, 0, 0, 224, 224);
      resolve(canvas);
    };
    img.src = dataUrl;
  });
}

function finalizeBoundedAnalysis(params: {
  provider: FoodQualityAnalysis['provider'];
  modelLabel: string;
  detectedFoodTitle: string;
  detectedCategory: FoodCategory;
  qualityScore: number;
  confidence: number;
  topLabels: { label: string; probability: number }[];
  visualChecks: FoodQualityAnalysis['visualChecks'];
  rawSafeMinutes: number;
  containerSealedLikely: boolean;
  isRawProhibited: boolean;
  summary: string;
  donorSource: DonorSource;
  minutesSinceCooked: number;
  keptTempControlled: boolean;
}): FoodQualityAnalysis {
  const now = Date.now();
  const flags: SafetyFlag[] = [];

  if (params.isRawProhibited) {
    flags.push({
      code: 'raw_meat_fish',
      severity: 'block',
      message: 'Raw meat, fish, or shellfish detected — prohibited on Plate Relay.',
    });
  }

  if (params.visualChecks.spoilageRisk === 'high') {
    flags.push({
      code: 'spoilage_risk',
      severity: 'block',
      message: 'Possible spoilage or severe discoloration detected — do not share.',
    });
  } else if (
    params.visualChecks.spoilageRisk === 'moderate' ||
    !params.visualChecks.lightingOk ||
    !params.visualChecks.sharpnessOk
  ) {
    flags.push({
      code: 'spoilage_risk',
      severity: 'review',
      message: `Visual check flagged (${params.visualChecks.note}) — Hub Steward must inspect.`,
    });
  }

  if (!params.containerSealedLikely) {
    flags.push({
      code: 'open_lid',
      severity: 'review',
      message: 'Seal/lid not confirmed in photo — confirm sealed container before pickup.',
    });
  }

  const safety = evaluateSafetyRules({
    foodCategory: params.detectedCategory,
    donorSource: params.donorSource,
    minutesSinceCooked: params.minutesSinceCooked,
    keptTempControlled: params.keptTempControlled,
    aiFlags: flags,
    aiSafeMinutesCap: params.rawSafeMinutes,
  });

  const qualityGrade: FoodQualityAnalysis['qualityGrade'] = safety.isBlocked
    ? 'Unsafe / Blocked'
    : safety.requiresStewardReview || params.qualityScore < 72
    ? 'Needs Check'
    : 'Fresh / Safe';

  return {
    provider: params.provider,
    modelLabel: params.modelLabel,
    detectedFoodTitle: params.detectedFoodTitle,
    detectedCategory: params.detectedCategory,
    qualityGrade,
    qualityScore: params.qualityScore,
    confidence: params.confidence,
    topLabels: params.topLabels,
    visualChecks: params.visualChecks,
    aiSafeMinutes: params.rawSafeMinutes,
    boundedSafeMinutes: safety.minutesRemaining,
    safeUntilLabel: formatClockTime(now + safety.minutesRemaining * 60000),
    clockState: safety.clockState,
    containerSealedLikely: params.containerSealedLikely,
    flags,
    summary: params.summary,
    analyzedAtMs: now,
  };
}

async function analyzeWithGeminiFree(params: {
  apiKey: string;
  photoDataUrl: string;
  donorSource: DonorSource;
  minutesSinceCooked: number;
  keptTempControlled: boolean;
}): Promise<FoodQualityAnalysis> {
  const base64Match = params.photoDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!base64Match) {
    throw new Error('Invalid image data URL.');
  }
  const mimeType = base64Match[1];
  const base64Data = base64Match[2];

  const prompt = [
    'You are a food safety inspector for a community surplus food relay.',
    'Inspect this food photo carefully and return ONLY valid JSON with these exact keys:',
    '{',
    '  "detectedFoodTitle": string (concise dish/food name),',
    '  "detectedCategory": "cooked" | "bakery" | "packaged" | "produce",',
    '  "qualityScore": number (0 to 100),',
    '  "spoilageRisk": "low" | "moderate" | "high",',
    '  "isRawProhibited": boolean (true if raw fish, raw meat, shellfish, or partly eaten leftovers),',
    '  "containerSealedLikely": boolean (true if wrapped/covered/sealed container or whole intact fruit/packaged),',
    '  "lightingOk": boolean,',
    '  "sharpnessOk": boolean,',
    '  "recommendedSafeMinutes": number (0 if unsafe/raw/spoiled, max 120 ambient cooked, 180 temp-controlled cooked, 240 bakery, 360 produce/packaged),',
    '  "summary": string (1 short sentence describing quality and why this safe time was chosen)',
    '}',
  ].join('\n');

  const response = await fetch(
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
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: base64Data } },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
        },
      }),
    }
  );

  if (!response.ok) {
    throw new Error(`Gemini API returned ${response.status}`);
  }

  const json = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('Empty response from Gemini API.');

  const parsed = JSON.parse(rawText) as {
    detectedFoodTitle?: string;
    detectedCategory?: FoodCategory;
    qualityScore?: number;
    spoilageRisk?: 'low' | 'moderate' | 'high';
    isRawProhibited?: boolean;
    containerSealedLikely?: boolean;
    lightingOk?: boolean;
    sharpnessOk?: boolean;
    recommendedSafeMinutes?: number;
    summary?: string;
  };

  const category: FoodCategory =
    parsed.detectedCategory && ['cooked', 'bakery', 'packaged', 'produce'].includes(parsed.detectedCategory)
      ? parsed.detectedCategory
      : 'cooked';

  const ruleWindow = FIXED_MAX_WINDOW_MINUTES[category];
  const ruleCeiling = params.keptTempControlled ? ruleWindow.tempControlled : ruleWindow.ambient;
  const aiMinutes =
    parsed.isRawProhibited || parsed.spoilageRisk === 'high'
      ? 0
      : Math.min(ruleCeiling, Math.max(0, Math.round(parsed.recommendedSafeMinutes ?? ruleCeiling)));

  return finalizeBoundedAnalysis({
    provider: 'gemini-free',
    modelLabel: 'Gemini 2.5 Flash (Free Tier)',
    detectedFoodTitle: parsed.detectedFoodTitle || 'Prepared food batch',
    detectedCategory: category,
    qualityScore: Math.max(0, Math.min(100, Math.round(parsed.qualityScore ?? 80))),
    confidence: 0.9,
    topLabels: [{ label: parsed.detectedFoodTitle || category, probability: 0.9 }],
    visualChecks: {
      lightingOk: parsed.lightingOk ?? true,
      sharpnessOk: parsed.sharpnessOk ?? true,
      spoilageRisk: parsed.spoilageRisk ?? 'low',
      note: parsed.summary || 'Multimodal visual quality check completed.',
    },
    rawSafeMinutes: aiMinutes,
    containerSealedLikely: Boolean(parsed.containerSealedLikely),
    isRawProhibited: Boolean(parsed.isRawProhibited),
    summary: parsed.summary || 'Evaluated food freshness and packaging from photo.',
    donorSource: params.donorSource,
    minutesSinceCooked: params.minutesSinceCooked,
    keptTempControlled: params.keptTempControlled,
  });
}

export async function analyzeFoodPhotoQuality(params: {
  photoDataUrl: string;
  fallbackCategory: FoodCategory;
  donorSource: DonorSource;
  minutesSinceCooked: number;
  keptTempControlled: boolean;
  containerSealedConfirmed: boolean;
}): Promise<FoodQualityAnalysis> {
  const geminiKey = getSavedGeminiApiKey();
  if (geminiKey) {
    try {
      return await analyzeWithGeminiFree({
        apiKey: geminiKey,
        photoDataUrl: params.photoDataUrl,
        donorSource: params.donorSource,
        minutesSinceCooked: params.minutesSinceCooked,
        keptTempControlled: params.keptTempControlled,
      });
    } catch {
      // Fall back transparently to free built-in TensorFlow.js MobileNet
    }
  }

  const canvas = await loadDataUrlToCanvas(params.photoDataUrl);
  const visual = inspectCanvasImageQuality(canvas);
  const model = await getMobileNetModel();
  const predictions = await model.classify(canvas, 5);

  const inferred = inferCategoryFromPredictions(predictions, params.fallbackCategory);
  const spec = FIXED_MAX_WINDOW_MINUTES[inferred.category];
  const baseMax = params.keptTempControlled ? spec.tempControlled : spec.ambient;

  const combinedScore = Math.round(
    visual.visualScore * 0.72 + Math.min(100, Math.max(40, inferred.topConfidence * 130)) * 0.28
  );

  let aiSafeMinutes = baseMax;
  if (inferred.isRawProhibited || visual.spoilageRisk === 'high') {
    aiSafeMinutes = 0;
  } else if (visual.spoilageRisk === 'moderate' || !visual.lightingOk || !visual.sharpnessOk) {
    aiSafeMinutes = Math.min(baseMax, 60);
  } else if (combinedScore < 80) {
    aiSafeMinutes = Math.round(baseMax * 0.8);
  }

  const topLabelText = predictions
    .slice(0, 2)
    .map((p) => `${p.className.split(',')[0]} (${Math.round(p.probability * 100)}%)`)
    .join(', ');

  const summary = inferred.isRawProhibited
    ? `Detected prohibited raw item (${topLabelText}). Blocked by food-safety rules.`
    : visual.spoilageRisk === 'high'
    ? `Visual quality check flagged high spoilage/discoloration risk. Do not share.`
    : `Detected ${inferred.detectedTitle} (${inferred.category}). Quality ${combinedScore}/100 · AI safe window ${aiSafeMinutes}m max.`;

  return finalizeBoundedAnalysis({
    provider: 'mobilenet-local',
    modelLabel: 'TensorFlow.js MobileNet v2 (Free On-Device)',
    detectedFoodTitle: inferred.detectedTitle,
    detectedCategory: inferred.category,
    qualityScore: combinedScore,
    confidence: inferred.topConfidence,
    topLabels: predictions.map((p) => ({
      label: p.className.split(',')[0].trim(),
      probability: p.probability,
    })),
    visualChecks: visual,
    rawSafeMinutes: aiSafeMinutes,
    containerSealedLikely: params.containerSealedConfirmed || inferred.sealedLikely,
    isRawProhibited: inferred.isRawProhibited,
    summary,
    donorSource: params.donorSource,
    minutesSinceCooked: params.minutesSinceCooked,
    keptTempControlled: params.keptTempControlled,
  });
}
