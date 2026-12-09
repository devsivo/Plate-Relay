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

export type CloudAiProvider = 'local-clip' | 'gemini' | 'groq' | 'openrouter';

const PROVIDER_STORAGE = 'plate_relay_ai_provider';
const KEY_STORAGE_PREFIX = 'plate_relay_ai_key_';

export function getSavedAiConfig(): { provider: CloudAiProvider; apiKey: string } {
  try {
    const provider = (localStorage.getItem(PROVIDER_STORAGE) as CloudAiProvider) || 'local-clip';
    const apiKey =
      provider === 'local-clip'
        ? ''
        : localStorage.getItem(`${KEY_STORAGE_PREFIX}${provider}`) || '';
    return { provider, apiKey };
  } catch {
    return { provider: 'local-clip', apiKey: '' };
  }
}

export function saveAiConfig(provider: CloudAiProvider, apiKey: string): void {
  try {
    localStorage.setItem(PROVIDER_STORAGE, provider);
    if (provider !== 'local-clip') {
      const cleaned = apiKey.trim();
      if (cleaned) {
        localStorage.setItem(`${KEY_STORAGE_PREFIX}${provider}`, cleaned);
      } else {
        localStorage.removeItem(`${KEY_STORAGE_PREFIX}${provider}`);
      }
    }
  } catch {
    // ignore storage errors
  }
}

type ZeroShotResult = { label: string; score: number }[];
type ClipClassifierFn = (
  image: string,
  labels: string[],
  options?: { hypothesis_template?: string }
) => Promise<ZeroShotResult>;

let cachedClipPromise: Promise<ClipClassifierFn> | null = null;

async function getClipVisionModel(
  onStatus?: (msg: string) => void
): Promise<ClipClassifierFn> {
  if (!cachedClipPromise) {
    cachedClipPromise = (async () => {
      onStatus?.('Initializing CLIP Vision-Language AI…');
      const transformers = await import('@huggingface/transformers');
      transformers.env.allowLocalModels = false;
      transformers.env.useBrowserCache = true;

      const fileProgress = new Map<string, number>();
      const pipe = await transformers.pipeline(
        'zero-shot-image-classification',
        'Xenova/clip-vit-base-patch32',
        {
          dtype: 'q8',
          progress_callback: (info) => {
            if (info.status === 'progress' && typeof info.progress === 'number') {
              fileProgress.set(info.file, info.progress);
              const vals = Array.from(fileProgress.values());
              const avg = Math.round(vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length));
              onStatus?.(`Downloading CLIP Vision AI (${avg}% · cached once)…`);
            } else if (info.status === 'ready') {
              onStatus?.('Analyzing photo with CLIP Vision AI…');
            }
          },
        }
      );

      return async (
        image: string,
        labels: string[],
        options?: { hypothesis_template?: string }
      ) => {
        const out = await pipe(image, labels, options);
        return out as ZeroShotResult;
      };
    })().catch((err) => {
      cachedClipPromise = null;
      throw err;
    });
  } else {
    onStatus?.('Analyzing photo with CLIP Vision AI…');
  }
  return cachedClipPromise;
}

function inspectCanvasLightingAndSharpness(dataUrl: string): Promise<{
  lightingOk: boolean;
  sharpnessOk: boolean;
  note: string;
}> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () =>
      resolve({ lightingOk: true, sharpnessOk: true, note: 'Image checks skipped' });
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 160;
      canvas.height = 160;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({ lightingOk: true, sharpnessOk: true, note: 'Image checks skipped' });
        return;
      }
      ctx.drawImage(img, 0, 0, 160, 160);
      const data = ctx.getImageData(0, 0, 160, 160).data;

      let lumSum = 0;
      let edgeDiffSum = 0;
      let samples = 0;

      for (let y = 0; y < 160; y += 2) {
        for (let x = 0; x < 160; x += 2) {
          const idx = (y * 160 + x) * 4;
          const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
          lumSum += lum;
          samples += 1;

          if (x + 2 < 160) {
            const nextIdx = (y * 160 + (x + 2)) * 4;
            const lumNext =
              0.299 * data[nextIdx] + 0.587 * data[nextIdx + 1] + 0.114 * data[nextIdx + 2];
            edgeDiffSum += Math.abs(lum - lumNext);
          }
        }
      }

      const avgLum = lumSum / Math.max(1, samples);
      const avgEdge = edgeDiffSum / Math.max(1, samples);
      const lightingOk = avgLum >= 36 && avgLum <= 245;
      const sharpnessOk = avgEdge >= 4.5;

      const issues: string[] = [];
      if (!lightingOk) issues.push(avgLum < 36 ? 'photo too dark' : 'overexposed');
      if (!sharpnessOk) issues.push('blurry focus');

      resolve({
        lightingOk,
        sharpnessOk,
        note: issues.length ? issues.join(' · ') : 'Clear lighting and focus',
      });
    };
    img.src = dataUrl;
  });
}

function finalizeBoundedAnalysis(params: {
  provider: FoodQualityAnalysis['provider'];
  modelLabel: string;
  isFood: boolean;
  detectedFoodTitle: string;
  detectedCategory: FoodCategory;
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
  minutesSinceCooked: number;
  keptTempControlled: boolean;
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
    minutesSinceCooked: params.minutesSinceCooked,
    keptTempControlled: params.keptTempControlled,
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

const VISION_JSON_PROMPT = [
  'You are an expert food safety inspector for a community surplus food relay.',
  'First verify if the image actually shows real food (not a screenshot, certificate, text, or random object).',
  'Return ONLY valid JSON with these exact keys:',
  '{',
  '  "isFood": boolean,',
  '  "detectedFoodTitle": string (e.g. "Vegetable Rice & Curry" or "Screenshot / Certificate (Not Food)"),',
  '  "detectedCategory": "cooked" | "bakery" | "packaged" | "produce",',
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
  provider: 'gemini' | 'groq' | 'openrouter';
  apiKey: string;
  photoDataUrl: string;
  donorSource: DonorSource;
  minutesSinceCooked: number;
  keptTempControlled: boolean;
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
  } else {
    const isGroq = params.provider === 'groq';
    providerId = isGroq ? 'groq-free' : 'openrouter-free';
    modelLabel = isGroq
      ? 'Groq Llama 4 Scout Vision'
      : 'OpenRouter Gemma 3 27B Vision (Free)';
    const endpoint = isGroq
      ? 'https://api.groq.com/openai/v1/chat/completions'
      : 'https://openrouter.ai/api/v1/chat/completions';
    const modelName = isGroq
      ? 'meta-llama/llama-4-scout-17b-16e-instruct'
      : 'google/gemma-3-27b-it:free';

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.apiKey}`,
      },
      body: JSON.stringify({
        model: modelName,
        temperature: 0.1,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: VISION_JSON_PROMPT },
              { type: 'image_url', image_url: { url: params.photoDataUrl } },
            ],
          },
        ],
      }),
    });
    if (!res.ok) throw new Error(`${modelLabel} error ${res.status}`);
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    rawText = data.choices?.[0]?.message?.content || '';
  }

  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Model did not return structured JSON.');
  const parsed = JSON.parse(jsonMatch[0]) as CloudVisionJson;

  const isFood = parsed.isFood !== false;
  const category: FoodCategory =
    parsed.detectedCategory &&
    ['cooked', 'bakery', 'packaged', 'produce'].includes(parsed.detectedCategory)
      ? parsed.detectedCategory
      : 'cooked';

  const spec = FIXED_MAX_WINDOW_MINUTES[category];
  const ceiling = params.keptTempControlled ? spec.tempControlled : spec.ambient;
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
    donorSource: params.donorSource,
    minutesSinceCooked: params.minutesSinceCooked,
    keptTempControlled: params.keptTempControlled,
  });
}

async function analyzeWithClipVisionLocal(params: {
  photoDataUrl: string;
  donorSource: DonorSource;
  minutesSinceCooked: number;
  keptTempControlled: boolean;
  containerSealedConfirmed: boolean;
  onStatus?: (msg: string) => void;
}): Promise<FoodQualityAnalysis> {
  const [classifier, pixelCheck] = await Promise.all([
    getClipVisionModel(params.onStatus),
    inspectCanvasLightingAndSharpness(params.photoDataUrl),
  ]);

  params.onStatus?.('Checking if photo contains real food…');

  const LABEL_NON_FOOD =
    'a computer screenshot, certificate, text document, website, person, or non-food object';
  const LABEL_COOKED =
    'a real photograph of cooked hot meal, rice and curry, noodles, or prepared dish';
  const LABEL_BAKERY =
    'a real photograph of baked bread, buns, pastries, muffins, or cake';
  const LABEL_PRODUCE =
    'a real photograph of fresh whole uncut fruits or vegetables';
  const LABEL_PACKAGED =
    'a real photograph of factory-sealed packaged food, cans, or sealed food cartons';
  const LABEL_RAW =
    'a real photograph of raw uncooked fish, raw meat, raw chicken, or raw seafood';

  const typeResults = await classifier(
    params.photoDataUrl,
    [
      LABEL_NON_FOOD,
      LABEL_COOKED,
      LABEL_BAKERY,
      LABEL_PRODUCE,
      LABEL_PACKAGED,
      LABEL_RAW,
    ],
    { hypothesis_template: '{}' }
  );

  const nonFoodScore =
    typeResults.find((r) => r.label === LABEL_NON_FOOD)?.score ?? 0;
  const rawScore = typeResults.find((r) => r.label === LABEL_RAW)?.score ?? 0;
  const topType = typeResults[0];

  const isFood =
    topType?.label !== LABEL_NON_FOOD &&
    nonFoodScore < 0.35 &&
    1 - nonFoodScore >= 0.65;

  if (!isFood) {
    return finalizeBoundedAnalysis({
      provider: 'clip-vision-local',
      modelLabel: 'CLIP ViT-B/32 Vision-Language AI (Free On-Device)',
      isFood: false,
      detectedFoodTitle: 'Non-food image / screenshot',
      detectedCategory: 'cooked',
      qualityScore: 0,
      confidence: nonFoodScore,
      topLabels: [
        { label: 'Non-food / screenshot / text', probability: nonFoodScore },
      ],
      visualChecks: {
        lightingOk: pixelCheck.lightingOk,
        sharpnessOk: pixelCheck.sharpnessOk,
        spoilageRisk: 'high',
        note: 'No food detected in image',
      },
      rawSafeMinutes: 0,
      containerSealedLikely: false,
      isRawProhibited: false,
      isPartlyEaten: false,
      summary: `Blocked: Image appears to be a non-food object, document, or screenshot (${Math.round(
        nonFoodScore * 100
      )}% match), not a food batch.`,
      donorSource: params.donorSource,
      minutesSinceCooked: params.minutesSinceCooked,
      keptTempControlled: params.keptTempControlled,
    });
  }

  // Run freshness, packaging, and dish identification in parallel
  params.onStatus?.('Evaluating food freshness, safety & packaging…');

  const LABEL_FRESH = 'clean, fresh, wholesome, appetizing food safe to eat';
  const LABEL_SPOILED = 'spoiled, moldy, rotten, burnt, slimy, or contaminated food';
  const LABEL_LEFTOVER = 'half-eaten food scraps or messy leftovers on a used plate';

  const LABEL_SEALED =
    'food packed inside a closed container, covered box, foil lid, or sealed wrapper';
  const LABEL_OPEN =
    'uncovered exposed food in an open bowl, open tray, or open pot without a lid';

  const DISH_LABELS = [
    'rice and curry',
    'fried rice or biryani',
    'noodles or pasta',
    'bread or bakery buns',
    'pastries or cake',
    'fresh fruit',
    'fresh vegetables',
    'packaged snacks or sealed food',
    'raw fish or raw meat',
    'soup or stew',
    'sandwiches or wraps',
  ];

  const [qualityResults, sealResults, dishResults] = await Promise.all([
    classifier(params.photoDataUrl, [LABEL_FRESH, LABEL_SPOILED, LABEL_LEFTOVER], {
      hypothesis_template: 'This is a photo of {}',
    }),
    classifier(params.photoDataUrl, [LABEL_SEALED, LABEL_OPEN], {
      hypothesis_template: 'This shows {}',
    }),
    classifier(params.photoDataUrl, DISH_LABELS, {
      hypothesis_template: 'This is a photo of {}',
    }),
  ]);

  let detectedCategory: FoodCategory = 'cooked';
  if (topType.label === LABEL_BAKERY) detectedCategory = 'bakery';
  else if (topType.label === LABEL_PRODUCE) detectedCategory = 'produce';
  else if (topType.label === LABEL_PACKAGED) detectedCategory = 'packaged';

  const isRawProhibited =
    topType.label === LABEL_RAW ||
    rawScore > 0.35 ||
    dishResults[0]?.label === 'raw fish or raw meat';

  const freshScore = qualityResults.find((r) => r.label === LABEL_FRESH)?.score ?? 0.5;
  const spoiledScore = qualityResults.find((r) => r.label === LABEL_SPOILED)?.score ?? 0;
  const leftoverScore = qualityResults.find((r) => r.label === LABEL_LEFTOVER)?.score ?? 0;
  const sealedScore = sealResults.find((r) => r.label === LABEL_SEALED)?.score ?? 0.5;

  const isPartlyEaten = leftoverScore > freshScore || leftoverScore > 0.38;
  const spoilageRisk: 'low' | 'moderate' | 'high' =
    spoiledScore > freshScore || spoiledScore > 0.32
      ? 'high'
      : spoiledScore > 0.18
      ? 'moderate'
      : 'low';

  const containerSealedLikely =
    params.containerSealedConfirmed || sealedScore >= 0.55 || detectedCategory === 'packaged' || detectedCategory === 'produce';

  const rawDish = dishResults[0]?.label || detectedCategory;
  const detectedFoodTitle = rawDish.charAt(0).toUpperCase() + rawDish.slice(1);

  // Quality score out of 100
  let qualityScore = Math.round(52 + freshScore * 46 - spoiledScore * 45 - leftoverScore * 35);
  if (!pixelCheck.lightingOk) qualityScore -= 12;
  if (!pixelCheck.sharpnessOk) qualityScore -= 10;
  qualityScore = Math.max(5, Math.min(98, qualityScore));

  const spec = FIXED_MAX_WINDOW_MINUTES[detectedCategory];
  const ceiling = params.keptTempControlled ? spec.tempControlled : spec.ambient;

  let rawSafeMinutes = ceiling;
  if (isRawProhibited || isPartlyEaten || spoilageRisk === 'high') {
    rawSafeMinutes = 0;
  } else if (spoilageRisk === 'moderate' || !pixelCheck.lightingOk || !pixelCheck.sharpnessOk) {
    rawSafeMinutes = Math.min(ceiling, 60);
  } else if (qualityScore < 80) {
    rawSafeMinutes = Math.round(ceiling * 0.85);
  }

  const summary = isRawProhibited
    ? `Detected raw fish/meat (${detectedFoodTitle}). Blocked by food-safety rules.`
    : isPartlyEaten
    ? `Detected half-eaten leftover scraps — cannot be shared.`
    : spoilageRisk === 'high'
    ? `CLIP Vision flagged potential spoilage/mold (${Math.round(spoiledScore * 100)}%). Do not share.`
    : `Identified "${detectedFoodTitle}" (${detectedCategory}) · Freshness ${Math.round(
        freshScore * 100
      )}% · Safe window ${rawSafeMinutes}m max.`;

  return finalizeBoundedAnalysis({
    provider: 'clip-vision-local',
    modelLabel: 'CLIP ViT-B/32 Vision-Language AI (Free On-Device)',
    isFood: true,
    detectedFoodTitle,
    detectedCategory,
    qualityScore,
    confidence: Math.max(topType?.score ?? 0.5, dishResults[0]?.score ?? 0.5),
    topLabels: dishResults.slice(0, 3).map((d) => ({
      label: d.label,
      probability: d.score,
    })),
    visualChecks: {
      lightingOk: pixelCheck.lightingOk,
      sharpnessOk: pixelCheck.sharpnessOk,
      spoilageRisk,
      note: `${pixelCheck.note} · Freshness confidence ${Math.round(freshScore * 100)}%`,
    },
    rawSafeMinutes,
    containerSealedLikely,
    isRawProhibited,
    isPartlyEaten,
    summary,
    donorSource: params.donorSource,
    minutesSinceCooked: params.minutesSinceCooked,
    keptTempControlled: params.keptTempControlled,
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
  const { provider, apiKey } = getSavedAiConfig();
  if (provider !== 'local-clip' && apiKey) {
    try {
      params.onStatus?.(`Analyzing food quality with ${provider} Vision AI…`);
      return await analyzeWithCloudVlm({
        provider,
        apiKey,
        photoDataUrl: params.photoDataUrl,
        donorSource: params.donorSource,
        minutesSinceCooked: params.minutesSinceCooked,
        keptTempControlled: params.keptTempControlled,
      });
    } catch {
      params.onStatus?.('Cloud AI unreachable — switching to CLIP Vision AI…');
    }
  }

  return analyzeWithClipVisionLocal(params);
}
