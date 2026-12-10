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

export type CloudAiProvider = 'cloud-proxy' | 'gemini' | 'groq' | 'openrouter' | 'local-siglip';

const PROVIDER_STORAGE = 'plate_relay_ai_provider';
const PROVIDER_MIGRATED_KEY = 'plate_relay_ai_migrated_v2';
const KEY_STORAGE_PREFIX = 'plate_relay_ai_key_';

export function getSavedAiConfig(): { provider: CloudAiProvider; apiKey: string } {
  try {
    if (!localStorage.getItem(PROVIDER_MIGRATED_KEY)) {
      localStorage.setItem(PROVIDER_MIGRATED_KEY, '1');
      if (localStorage.getItem(PROVIDER_STORAGE) === 'local-siglip') {
        localStorage.setItem(PROVIDER_STORAGE, 'cloud-proxy');
      }
    }
    const raw = localStorage.getItem(PROVIDER_STORAGE);
    const provider: CloudAiProvider =
      raw === 'cloud-proxy' ||
      raw === 'gemini' ||
      raw === 'groq' ||
      raw === 'openrouter' ||
      raw === 'local-siglip'
        ? raw
        : 'cloud-proxy';
    const apiKey =
      provider === 'gemini' || provider === 'groq' || provider === 'openrouter'
        ? localStorage.getItem(`${KEY_STORAGE_PREFIX}${provider}`) || ''
        : '';
    return { provider, apiKey };
  } catch {
    return { provider: 'cloud-proxy', apiKey: '' };
  }
}

export function saveAiConfig(provider: CloudAiProvider, apiKey?: string): void {
  try {
    localStorage.setItem(PROVIDER_STORAGE, provider);
    if (
      apiKey !== undefined &&
      (provider === 'gemini' || provider === 'groq' || provider === 'openrouter')
    ) {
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
type VisionClassifierFn = (
  image: string,
  labels: string[],
  options?: { hypothesis_template?: string }
) => Promise<ZeroShotResult>;

let cachedVisionPromise: Promise<VisionClassifierFn> | null = null;

async function getSiglipVisionModel(
  onStatus?: (msg: string) => void
): Promise<VisionClassifierFn> {
  if (!cachedVisionPromise) {
    cachedVisionPromise = (async () => {
      onStatus?.('Initializing Google SigLIP Vision AI…');
      const runtimeBase = new URL(`${import.meta.env.BASE_URL}ort/`, window.location.href);
      const runtimeUrl = new URL('transformers.min.js', runtimeBase).href;
      const transformers: typeof import('@huggingface/transformers') = await (
        import.meta.env.DEV
          ? import('@huggingface/transformers')
          : import(/* @vite-ignore */ runtimeUrl)
      ).catch((error: unknown) => {
        console.error('Could not load the local vision runtime:', error);
        throw new Error(
          'On-device AI couldn’t start. Refresh the page and try again, or choose a cloud provider in AI settings.'
        );
      });
      transformers.env.allowLocalModels = false;
      transformers.env.useBrowserCache = true;

      // Serve ONNX Runtime WASM from local /ort/ instead of external CDN
      const onnxWasm = (transformers.env.backends as {
        onnx?: {
          wasm?: {
            wasmPaths?: string | { mjs?: string; wasm?: string };
            numThreads?: number;
            proxy?: boolean;
          };
        };
      })?.onnx?.wasm;
      if (onnxWasm) {
        onnxWasm.wasmPaths = {
          mjs: new URL('ort-wasm-simd-threaded.asyncify.mjs', runtimeBase).href,
          wasm: new URL('ort-wasm-simd-threaded.asyncify.wasm', runtimeBase).href,
        };
        onnxWasm.numThreads = 1;
        onnxWasm.proxy = false;
      }

      const fileProgress = new Map<string, number>();
      const pipe = await transformers.pipeline(
        'zero-shot-image-classification',
        'Xenova/siglip-base-patch16-224',
        {
          dtype: 'q8',
          progress_callback: (info) => {
            if (info.status === 'progress' && typeof info.progress === 'number') {
              fileProgress.set(info.file, info.progress);
              const vals = Array.from(fileProgress.values());
              const avg = Math.round(vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length));
              onStatus?.(`Downloading SigLIP Vision AI (${avg}% · cached once)…`);
            } else if (info.status === 'ready') {
              onStatus?.('Analyzing food photo with Google SigLIP AI…');
            }
          },
        }
      ).catch((error: unknown) => {
        console.error('Could not load the on-device vision model:', error);
        throw new Error(
          'On-device AI couldn’t load the model. Check your connection and select Check again, or choose a cloud provider in AI settings.'
        );
      });

      return async (
        image: string,
        labels: string[],
        options?: { hypothesis_template?: string }
      ) => {
        const out = await pipe(image, labels, options);
        return out as ZeroShotResult;
      };
    })().catch((err) => {
      cachedVisionPromise = null;
      throw err;
    });
  } else {
    onStatus?.('Analyzing food photo with Google SigLIP AI…');
  }
  return cachedVisionPromise;
}

function inspectCanvasVisualMetrics(dataUrl: string): Promise<{
  lightingOk: boolean;
  sharpnessOk: boolean;
  pixelSpoilageRisk: 'low' | 'moderate' | 'high';
  note: string;
}> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () =>
      resolve({
        lightingOk: true,
        sharpnessOk: true,
        pixelSpoilageRisk: 'low',
        note: 'Image checks skipped',
      });
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 160;
      canvas.height = 160;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({
          lightingOk: true,
          sharpnessOk: true,
          pixelSpoilageRisk: 'low',
          note: 'Image checks skipped',
        });
        return;
      }
      ctx.drawImage(img, 0, 0, 160, 160);
      const data = ctx.getImageData(0, 0, 160, 160).data;

      let lumSum = 0;
      let edgeDiffSum = 0;
      let moldGreyGreenPixels = 0;
      let samples = 0;

      for (let y = 0; y < 160; y += 2) {
        for (let x = 0; x < 160; x += 2) {
          const idx = (y * 160 + x) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];

          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          lumSum += lum;
          samples += 1;

          // Detect desaturated blue-green/olive mold fuzz (never triggers on warm red/yellow/brown spices)
          const sat = max === 0 ? 0 : (max - min) / max;
          if (g > r + 14 && b >= r && lum > 55 && lum < 190 && sat < 0.38) {
            moldGreyGreenPixels += 1;
          }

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
      const moldRatio = moldGreyGreenPixels / Math.max(1, samples);

      const lightingOk = avgLum >= 36 && avgLum <= 245;
      const sharpnessOk = avgEdge >= 4.5;
      const pixelSpoilageRisk: 'low' | 'moderate' | 'high' =
        moldRatio > 0.24 ? 'high' : moldRatio > 0.12 ? 'moderate' : 'low';

      const issues: string[] = [];
      if (!lightingOk) issues.push(avgLum < 36 ? 'photo too dark' : 'overexposed');
      if (!sharpnessOk) issues.push('blurry focus');
      if (pixelSpoilageRisk !== 'low') issues.push('unusual grey-green mold/surface tint');

      resolve({
        lightingOk,
        sharpnessOk,
        pixelSpoilageRisk,
        note: issues.length ? issues.join(' · ') : 'Clear lighting and natural food colors',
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
  provider: 'gemini' | 'groq' | 'openrouter';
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

async function analyzeWithCloudProxy(params: {
  photoDataUrl: string;
  donorSource: DonorSource;
  keptTempControlled: boolean;
}): Promise<FoodQualityAnalysis> {
  const customProxyUrl = (import.meta as { env?: Record<string, string | undefined> }).env
    ?.VITE_AI_PROXY_URL;
  const endpoint = customProxyUrl || '/api/analyze-food';
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      photoDataUrl: params.photoDataUrl,
      keptTempControlled: params.keptTempControlled,
    }),
  });

  const payload = (await res.json().catch(() => null)) as {
    error?: string;
    message?: string;
    provider?: FoodQualityAnalysis['provider'];
    modelLabel?: string;
    result?: CloudVisionJson;
  } | null;

  if (!res.ok || !payload?.result) {
    throw new Error(payload?.error || payload?.message || `Cloud AI proxy error (${res.status}).`);
  }

  return buildAnalysisFromCloudJson({
    parsed: payload.result,
    providerId: payload.provider || 'gemini-free',
    modelLabel: payload.modelLabel || 'Cloud Vision AI Proxy (0 MB Download)',
    donorSource: params.donorSource,
  });
}

async function analyzeWithSiglipLocal(params: {
  photoDataUrl: string;
  donorSource: DonorSource;
  minutesSinceCooked: number;
  keptTempControlled: boolean;
  onStatus?: (msg: string) => void;
}): Promise<FoodQualityAnalysis> {
  const [classifier, pixelCheck] = await Promise.all([
    getSiglipVisionModel(params.onStatus),
    inspectCanvasVisualMetrics(params.photoDataUrl),
  ]);

  params.onStatus?.('Checking if photo contains real food…');

  const siglipOpts = { hypothesis_template: 'This is a photo of {}.' };

  const LABEL_FOOD = 'food or a meal';
  const LABEL_SCREEN = 'a computer screenshot or certificate';
  const LABEL_NON_FOOD = 'a person or non-food object';

  const screenResults = await classifier(
    params.photoDataUrl,
    [LABEL_FOOD, LABEL_SCREEN, LABEL_NON_FOOD],
    siglipOpts
  );

  const foodScore = screenResults.find((r) => r.label === LABEL_FOOD)?.score ?? 0;
  const screenScore = screenResults.find((r) => r.label === LABEL_SCREEN)?.score ?? 0;
  const otherScore = screenResults.find((r) => r.label === LABEL_NON_FOOD)?.score ?? 0;
  const nonFoodMax = Math.max(screenScore, otherScore);

  const isFood = screenResults[0]?.label === LABEL_FOOD && foodScore > nonFoodMax;

  if (!isFood) {
    const confidenceNorm = Math.min(0.99, Math.max(0.7, nonFoodMax / Math.max(1e-6, nonFoodMax + foodScore)));
    return finalizeBoundedAnalysis({
      provider: 'clip-vision-local',
      modelLabel: 'Google SigLIP Vision AI (Free On-Device)',
      isFood: false,
      detectedFoodTitle: 'Non-food image / screenshot',
      detectedCategory: 'cooked',
      estimatedPortions: 0,
      estimatedMinutesSinceCooked: params.minutesSinceCooked,
      estimatedTempControlled: params.keptTempControlled,
      suggestedDietaryTags: [],
      qualityScore: 0,
      confidence: confidenceNorm,
      topLabels: [
        { label: screenScore >= otherScore ? 'Screenshot / document' : 'Non-food object', probability: confidenceNorm },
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
      summary: `Blocked: Image appears to be a ${
        screenScore >= otherScore ? 'screenshot, document, or certificate' : 'non-food object'
      }, not a food batch.`,
      donorSource: params.donorSource,
    });
  }

  params.onStatus?.('Identifying dish, category, portions, safety & packaging…');

  const CAT_COOKED = 'cooked meal';
  const CAT_BAKERY = 'bread or bakery pastry';
  const CAT_PRODUCE = 'fresh fruit or vegetables';
  const CAT_PACKAGED = 'packaged canned food';
  const CAT_RAW = 'raw uncooked meat or raw fish';

  const DISH_LABELS = [
    'vegetable rice and curry',
    'chicken rice and curry',
    'fish or seafood curry',
    'fried rice or biryani',
    'noodles or pasta',
    'bread or bakery buns',
    'pastries or cake',
    'fresh fruit',
    'fresh vegetables',
    'packaged snacks or sealed food',
    'soup or stew',
    'sandwiches or wraps',
    'raw uncooked fish or raw meat',
  ];

  const LABEL_MOLDY = 'moldy food covered in green fuzz mold';
  const LABEL_ROTTEN = 'rotten decaying garbage food';
  const LABEL_SEALED = 'food sealed in a closed container, box, or wrapper';
  const LABEL_OPEN = 'uncovered food on an open plate or open bowl';

  const LABEL_SMALL = 'a small single plate of 2 to 4 servings';
  const LABEL_MEDIUM = 'a medium tray or several packs of 6 to 10 servings';
  const LABEL_LARGE = 'a large catering tray of 12 to 20 servings';

  const LABEL_VEG = 'vegetarian plant-based food without meat, chicken, fish, or egg';
  const LABEL_NON_VEG = 'non-vegetarian dish with meat, chicken, fish, seafood, or egg';
  const LABEL_BEEF = 'food dish containing beef or red meat';
  const LABEL_PORK = 'food dish containing pork, bacon, or ham';
  const LABEL_CHICKEN_FISH_VEG = 'food dish with chicken, fish, eggs, grains, or vegetables';
  const LABEL_DAIRY = 'food containing milk, cheese, cream, butter, or yogurt';
  const LABEL_DAIRY_FREE = 'dairy-free food without milk, cheese, butter, or cream';

  const [
    catResults,
    dishResults,
    spoilResults,
    sealResults,
    portionResults,
    dietResults,
    proteinResults,
    dairyResults,
  ] = await Promise.all([
    classifier(
      params.photoDataUrl,
      [CAT_COOKED, CAT_BAKERY, CAT_PRODUCE, CAT_PACKAGED, CAT_RAW],
      siglipOpts
    ),
    classifier(params.photoDataUrl, DISH_LABELS, siglipOpts),
    classifier(params.photoDataUrl, [LABEL_MOLDY, LABEL_ROTTEN], siglipOpts),
    classifier(params.photoDataUrl, [LABEL_SEALED, LABEL_OPEN], siglipOpts),
    classifier(params.photoDataUrl, [LABEL_SMALL, LABEL_MEDIUM, LABEL_LARGE], siglipOpts),
    classifier(params.photoDataUrl, [LABEL_VEG, LABEL_NON_VEG], siglipOpts),
    classifier(params.photoDataUrl, [LABEL_BEEF, LABEL_PORK, LABEL_CHICKEN_FISH_VEG], siglipOpts),
    classifier(params.photoDataUrl, [LABEL_DAIRY, LABEL_DAIRY_FREE], siglipOpts),
  ]);

  const topCat = catResults[0]?.label || CAT_COOKED;
  let detectedCategory: FoodCategory = 'cooked';
  if (topCat === CAT_BAKERY) detectedCategory = 'bakery';
  else if (topCat === CAT_PRODUCE) detectedCategory = 'produce';
  else if (topCat === CAT_PACKAGED) detectedCategory = 'packaged';

  const cookedScore = catResults.find((r) => r.label === CAT_COOKED)?.score ?? 0;
  const rawScore = catResults.find((r) => r.label === CAT_RAW)?.score ?? 0;

  // Only flag raw prohibited when raw meat/fish clearly beats cooked/prepared food
  const isRawProhibited =
    (topCat === CAT_RAW && rawScore > cookedScore * 1.5) ||
    dishResults[0]?.label === 'raw uncooked fish or raw meat';

  const moldScore = spoilResults.find((r) => r.label === LABEL_MOLDY)?.score ?? 0;
  const rottenScore = spoilResults.find((r) => r.label === LABEL_ROTTEN)?.score ?? 0;

  // SigLIP absolute sigmoid thresholds (>0.05 indicates strong actual mold/rot visual signal)
  let spoilageRisk: 'low' | 'moderate' | 'high' = pixelCheck.pixelSpoilageRisk;
  if (moldScore >= 0.08 || rottenScore >= 0.12) {
    spoilageRisk = 'high';
  } else if ((moldScore >= 0.03 || rottenScore >= 0.05) && spoilageRisk === 'low') {
    spoilageRisk = 'moderate';
  }

  const sealedScore = sealResults.find((r) => r.label === LABEL_SEALED)?.score ?? 0;
  const openScore = sealResults.find((r) => r.label === LABEL_OPEN)?.score ?? 0;
  const containerSealedLikely =
    detectedCategory === 'packaged' ||
    detectedCategory === 'produce' ||
    sealedScore >= openScore;

  const topPortionLabel = portionResults[0]?.label;
  const estimatedPortions =
    topPortionLabel === LABEL_LARGE ? 14 : topPortionLabel === LABEL_MEDIUM ? 8 : 4;

  const vegScore = dietResults.find((r) => r.label === LABEL_VEG)?.score ?? 0;
  const nonVegScore = dietResults.find((r) => r.label === LABEL_NON_VEG)?.score ?? 0;
  const topDishLabel = dishResults[0]?.label || '';
  const dishClearlyNonVeg =
    topDishLabel === 'chicken rice and curry' ||
    topDishLabel === 'fish or seafood curry' ||
    topDishLabel === 'raw uncooked fish or raw meat' ||
    isRawProhibited;
  const isVegLikely =
    !dishClearlyNonVeg &&
    (detectedCategory === 'produce' ||
      (vegScore >= nonVegScore && topDishLabel !== 'fried rice or biryani') ||
      (topDishLabel === 'fried rice or biryani' && vegScore > nonVegScore * 1.15));

  const beefScore = proteinResults.find((r) => r.label === LABEL_BEEF)?.score ?? 0;
  const porkScore = proteinResults.find((r) => r.label === LABEL_PORK)?.score ?? 0;
  const safeProteinScore =
    proteinResults.find((r) => r.label === LABEL_CHICKEN_FISH_VEG)?.score ?? 0;
  const hasBeef = !isVegLikely && beefScore > safeProteinScore && beefScore >= porkScore;
  const hasPork = !isVegLikely && porkScore > safeProteinScore && porkScore > beefScore;

  const dairyScore = dairyResults.find((r) => r.label === LABEL_DAIRY)?.score ?? 0;
  const dairyFreeScore = dairyResults.find((r) => r.label === LABEL_DAIRY_FREE)?.score ?? 0;
  const isDairyFree =
    detectedCategory === 'produce' ||
    (dairyFreeScore >= dairyScore &&
      topDishLabel !== 'pastries or cake' &&
      topDishLabel !== 'bread or bakery buns');

  const rawDietTags: DietaryTag[] = isVegLikely ? ['Veg', 'Halal', 'No Beef', 'No Pork'] : ['Non-Veg'];
  if (!isVegLikely) {
    if (!hasPork) rawDietTags.push('Halal', 'No Pork');
    if (!hasBeef) rawDietTags.push('No Beef');
  }
  if (isDairyFree) {
    rawDietTags.push('Dairy-Free');
  }
  const suggestedDietaryTags = normalizeSuggestedDietaryTags(rawDietTags, !isVegLikely);

  const estimatedMinutesSinceCooked =
    detectedCategory === 'produce' || detectedCategory === 'packaged'
      ? 0
      : spoilageRisk === 'moderate'
      ? 45
      : detectedCategory === 'bakery'
      ? 30
      : 15;
  const estimatedTempControlled = params.keptTempControlled;

  const rawDish = dishResults[0]?.label || topCat;
  const detectedFoodTitle = rawDish.charAt(0).toUpperCase() + rawDish.slice(1);

  // Relative confidence across category candidates (softmax-style normalization of SigLIP scores)
  const catSum = catResults.reduce((s, r) => s + r.score, 0);
  const catConfidence = catSum > 0 ? (catResults[0]?.score ?? 0) / catSum : 0.75;

  let qualityScore = Math.round(74 + Math.min(20, catConfidence * 20));
  if (!pixelCheck.lightingOk) qualityScore -= 14;
  if (!pixelCheck.sharpnessOk) qualityScore -= 12;
  if (spoilageRisk === 'moderate') qualityScore -= 20;
  if (spoilageRisk === 'high' || isRawProhibited) qualityScore = 20;
  qualityScore = Math.max(10, Math.min(96, qualityScore));

  const spec = FIXED_MAX_WINDOW_MINUTES[detectedCategory];
  const ceiling = estimatedTempControlled ? spec.tempControlled : spec.ambient;

  let rawSafeMinutes = ceiling;
  if (isRawProhibited || spoilageRisk === 'high') {
    rawSafeMinutes = 0;
  } else if (spoilageRisk === 'moderate' || !pixelCheck.lightingOk || !pixelCheck.sharpnessOk) {
    rawSafeMinutes = Math.min(ceiling, 60);
  } else if (qualityScore < 80) {
    rawSafeMinutes = Math.round(ceiling * 0.85);
  }

  const remainingSafePreview = Math.max(0, rawSafeMinutes - estimatedMinutesSinceCooked);
  const summary = isRawProhibited
    ? `Detected raw uncooked fish or meat (${detectedFoodTitle}). Blocked by food-safety rules.`
    : spoilageRisk === 'high'
    ? `Visual inspection flagged possible spoilage or mold. Do not share.`
    : `Identified "${detectedFoodTitle}" (${detectedCategory}, ~${estimatedPortions} portions) · AI safe time ${remainingSafePreview}m remaining.`;

  return finalizeBoundedAnalysis({
    provider: 'clip-vision-local',
    modelLabel: 'Google SigLIP Vision AI (Free On-Device)',
    isFood: true,
    detectedFoodTitle,
    detectedCategory,
    estimatedPortions,
    estimatedMinutesSinceCooked,
    estimatedTempControlled,
    suggestedDietaryTags,
    qualityScore,
    confidence: Math.min(0.98, Math.max(0.62, catConfidence)),
    topLabels: dishResults.slice(0, 3).map((d) => ({
      label: d.label,
      probability: d.score,
    })),
    visualChecks: {
      lightingOk: pixelCheck.lightingOk,
      sharpnessOk: pixelCheck.sharpnessOk,
      spoilageRisk,
      note: pixelCheck.note,
    },
    rawSafeMinutes,
    containerSealedLikely,
    isRawProhibited,
    isPartlyEaten: false,
    summary,
    donorSource: params.donorSource,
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
  const { provider, apiKey } = getSavedAiConfig();

  if (provider === 'cloud-proxy') {
    params.onStatus?.('Checking food quality with Server AI ');
    try {
      return await analyzeWithCloudProxy({
        photoDataUrl: params.photoDataUrl,
        donorSource: params.donorSource,
        keptTempControlled: params.keptTempControlled,
      });
    } catch {
      params.onStatus?.('Server proxy unavailable — running built-in on-device Vision AI…');
      return analyzeWithSiglipLocal(params);
    }
  }

  if (provider === 'gemini' || provider === 'groq' || provider === 'openrouter') {
    if (!apiKey) {
      throw new Error(
        `Please paste your free ${provider} API key in AI settings (or switch to Instant Cloud AI Proxy).`
      );
    }
    params.onStatus?.(`Analyzing food quality with ${provider} Vision AI (0 MB download)…`);
    return analyzeWithCloudVlm({
      provider,
      apiKey,
      photoDataUrl: params.photoDataUrl,
      donorSource: params.donorSource,
    });
  }

  if (provider === 'local-siglip') {
    try {
      return await analyzeWithSiglipLocal(params);
    } catch (localError) {
      params.onStatus?.('On-device AI unavailable — checking with Server AI…');
      try {
        return await analyzeWithCloudProxy({
          photoDataUrl: params.photoDataUrl,
          donorSource: params.donorSource,
          keptTempControlled: params.keptTempControlled,
        });
      } catch {
        throw localError;
      }
    }
  }

  return analyzeWithSiglipLocal(params);
}
