import { RawImage, pipeline } from '@huggingface/transformers';

let cachedSiglipPromise = null;

async function getNodeSiglip() {
  if (!cachedSiglipPromise) {
    cachedSiglipPromise = pipeline(
      'zero-shot-image-classification',
      'Xenova/siglip-base-patch16-224',
      { dtype: 'q8' }
    ).catch((err) => {
      cachedSiglipPromise = null;
      throw err;
    });
  }
  return cachedSiglipPromise;
}

function inspectRawImageMetrics(img) {
  const { data, width, height, channels } = img;
  if (!data || !width || !height || channels < 3) {
    return {
      lightingOk: true,
      sharpnessOk: true,
      pixelSpoilageRisk: 'low',
      note: 'Image checks skipped',
    };
  }

  const stepX = Math.max(1, Math.floor(width / 160));
  const stepY = Math.max(1, Math.floor(height / 160));
  let sampleCount = 0;
  let lumSum = 0;
  let edgeDiffSum = 0;
  let moldGreyGreenPixels = 0;

  for (let y = 0; y < height; y += stepY) {
    let prevLum = -1;
    for (let x = 0; x < width; x += stepX) {
      const idx = (y * width + x) * channels;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      lumSum += lum;
      sampleCount += 1;

      if (prevLum >= 0) {
        edgeDiffSum += Math.abs(lum - prevLum);
      }
      prevLum = lum;

      if (g > r + 14 && g > b + 8 && lum > 55 && lum < 175 && r > 60 && b > 55) {
        moldGreyGreenPixels += 1;
      }
    }
  }

  const total = Math.max(1, sampleCount);
  const avgLum = lumSum / total;
  const avgEdge = edgeDiffSum / total;
  const moldRatio = moldGreyGreenPixels / total;

  const lightingOk = avgLum >= 42 && avgLum <= 245;
  const sharpnessOk = avgEdge >= 4.2;
  const pixelSpoilageRisk =
    moldRatio >= 0.34 ? 'high' : moldRatio >= 0.18 ? 'moderate' : 'low';

  const notes = [];
  notes.push(lightingOk ? 'Clear lighting' : avgLum < 42 ? 'Too dark' : 'Overexposed');
  notes.push(sharpnessOk ? 'Sharp focus' : 'Blurry frame');
  if (pixelSpoilageRisk !== 'low') notes.push('Surface tone check flagged');

  return {
    lightingOk,
    sharpnessOk,
    pixelSpoilageRisk,
    note: notes.join(' · '),
  };
}

const FIXED_CEILINGS = {
  cooked: { ambient: 120, tempControlled: 180 },
  bakery: { ambient: 240, tempControlled: 300 },
  packaged: { ambient: 360, tempControlled: 480 },
  produce: { ambient: 360, tempControlled: 480 },
};

const DIETARY_ORDER = ['Veg', 'Non-Veg', 'Halal', 'No Beef', 'No Pork', 'Dairy-Free'];

function normalizeDietTags(tags, preferNonVeg) {
  const unique = new Set(tags.filter((t) => DIETARY_ORDER.includes(t)));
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
  return DIETARY_ORDER.filter((t) => unique.has(t));
}

export async function analyzeWithNodeSiglip({ photoDataUrl, keptTempControlled = false }) {
  const match =
    typeof photoDataUrl === 'string'
      ? photoDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/)
      : null;
  if (!match) {
    return {
      status: 400,
      body: { error: 'BAD_IMAGE', message: 'Invalid image data URL.' },
    };
  }

  const buffer = Buffer.from(match[2], 'base64');
  const [classifier, img] = await Promise.all([
    getNodeSiglip(),
    RawImage.fromBlob(new Blob([buffer], { type: match[1] })),
  ]);

  const pixelCheck = inspectRawImageMetrics(img);
  const siglipOpts = { hypothesis_template: 'This is a photo of {}.' };

  const LABEL_FOOD = 'food or a meal';
  const LABEL_SCREEN = 'a computer screenshot or certificate';
  const LABEL_NON_FOOD = 'a person or non-food object';

  const screenResults = await classifier(img, [LABEL_FOOD, LABEL_SCREEN, LABEL_NON_FOOD], siglipOpts);
  const foodScore = screenResults.find((r) => r.label === LABEL_FOOD)?.score ?? 0;
  const screenScore = screenResults.find((r) => r.label === LABEL_SCREEN)?.score ?? 0;
  const otherScore = screenResults.find((r) => r.label === LABEL_NON_FOOD)?.score ?? 0;
  const nonFoodMax = Math.max(screenScore, otherScore);
  const isFood = screenResults[0]?.label === LABEL_FOOD && foodScore > nonFoodMax;

  if (!isFood) {
    const kind =
      screenScore >= otherScore ? 'screenshot, document, or certificate' : 'non-food object';
    return {
      status: 200,
      body: {
        provider: 'clip-vision-local',
        modelLabel: 'Google SigLIP Server AI (0 MB Browser)',
        result: {
          isFood: false,
          detectedFoodTitle: 'Non-food image / screenshot',
          detectedCategory: 'cooked',
          estimatedPortions: 0,
          estimatedMinutesSinceCooked: 0,
          keptTempControlled: Boolean(keptTempControlled),
          suggestedDietaryTags: [],
          qualityScore: 0,
          spoilageRisk: 'high',
          isRawProhibited: false,
          isPartlyEaten: false,
          containerSealedLikely: false,
          lightingOk: pixelCheck.lightingOk,
          sharpnessOk: pixelCheck.sharpnessOk,
          recommendedSafeMinutes: 0,
          summary: `Blocked: Image appears to be a ${kind}, not a food batch.`,
        },
      },
    };
  }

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
    classifier(img, [CAT_COOKED, CAT_BAKERY, CAT_PRODUCE, CAT_PACKAGED, CAT_RAW], siglipOpts),
    classifier(img, DISH_LABELS, siglipOpts),
    classifier(img, [LABEL_MOLDY, LABEL_ROTTEN], siglipOpts),
    classifier(img, [LABEL_SEALED, LABEL_OPEN], siglipOpts),
    classifier(img, [LABEL_SMALL, LABEL_MEDIUM, LABEL_LARGE], siglipOpts),
    classifier(img, [LABEL_VEG, LABEL_NON_VEG], siglipOpts),
    classifier(img, [LABEL_BEEF, LABEL_PORK, LABEL_CHICKEN_FISH_VEG], siglipOpts),
    classifier(img, [LABEL_DAIRY, LABEL_DAIRY_FREE], siglipOpts),
  ]);

  const topCat = catResults[0]?.label || CAT_COOKED;
  let detectedCategory = 'cooked';
  if (topCat === CAT_BAKERY) detectedCategory = 'bakery';
  else if (topCat === CAT_PRODUCE) detectedCategory = 'produce';
  else if (topCat === CAT_PACKAGED) detectedCategory = 'packaged';

  const cookedScore = catResults.find((r) => r.label === CAT_COOKED)?.score ?? 0;
  const rawScore = catResults.find((r) => r.label === CAT_RAW)?.score ?? 0;
  const isRawProhibited =
    (topCat === CAT_RAW && rawScore > cookedScore * 1.5) ||
    dishResults[0]?.label === 'raw uncooked fish or raw meat';

  const moldScore = spoilResults.find((r) => r.label === LABEL_MOLDY)?.score ?? 0;
  const rottenScore = spoilResults.find((r) => r.label === LABEL_ROTTEN)?.score ?? 0;
  let spoilageRisk = pixelCheck.pixelSpoilageRisk;
  if (moldScore >= 0.08 || rottenScore >= 0.12) spoilageRisk = 'high';
  else if ((moldScore >= 0.03 || rottenScore >= 0.05) && spoilageRisk === 'low') {
    spoilageRisk = 'moderate';
  }

  const sealedScore = sealResults.find((r) => r.label === LABEL_SEALED)?.score ?? 0;
  const openScore = sealResults.find((r) => r.label === LABEL_OPEN)?.score ?? 0;
  const containerSealedLikely =
    detectedCategory === 'packaged' || detectedCategory === 'produce' || sealedScore >= openScore;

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

  const rawDietTags = isVegLikely ? ['Veg', 'Halal', 'No Beef', 'No Pork'] : ['Non-Veg'];
  if (!isVegLikely) {
    if (!hasPork) rawDietTags.push('Halal', 'No Pork');
    if (!hasBeef) rawDietTags.push('No Beef');
  }
  if (isDairyFree) rawDietTags.push('Dairy-Free');
  const suggestedDietaryTags = normalizeDietTags(rawDietTags, !isVegLikely);

  const estimatedMinutesSinceCooked =
    detectedCategory === 'produce' || detectedCategory === 'packaged'
      ? 0
      : spoilageRisk === 'moderate'
      ? 45
      : detectedCategory === 'bakery'
      ? 30
      : 15;

  const rawDish = topDishLabel || topCat;
  const detectedFoodTitle = rawDish.charAt(0).toUpperCase() + rawDish.slice(1);
  const catSum = catResults.reduce((s, r) => s + r.score, 0);
  const catConfidence = catSum > 0 ? (catResults[0]?.score ?? 0) / catSum : 0.75;

  let qualityScore = Math.round(74 + Math.min(20, catConfidence * 20));
  if (!pixelCheck.lightingOk) qualityScore -= 14;
  if (!pixelCheck.sharpnessOk) qualityScore -= 12;
  if (spoilageRisk === 'moderate') qualityScore -= 20;
  if (spoilageRisk === 'high' || isRawProhibited) qualityScore = 20;
  qualityScore = Math.max(10, Math.min(96, qualityScore));

  const spec = FIXED_CEILINGS[detectedCategory];
  const ceiling = keptTempControlled ? spec.tempControlled : spec.ambient;
  let recommendedSafeMinutes = ceiling;
  if (isRawProhibited || spoilageRisk === 'high') {
    recommendedSafeMinutes = 0;
  } else if (spoilageRisk === 'moderate' || !pixelCheck.lightingOk || !pixelCheck.sharpnessOk) {
    recommendedSafeMinutes = Math.min(ceiling, 60);
  } else if (qualityScore < 80) {
    recommendedSafeMinutes = Math.round(ceiling * 0.85);
  }

  const remainingSafePreview = Math.max(0, recommendedSafeMinutes - estimatedMinutesSinceCooked);
  const summary = isRawProhibited
    ? `Detected raw uncooked fish or meat (${detectedFoodTitle}). Blocked by food-safety rules.`
    : spoilageRisk === 'high'
    ? 'Visual inspection flagged possible spoilage or mold. Do not share.'
    : `Identified "${detectedFoodTitle}" (${detectedCategory}, ~${estimatedPortions} portions) · AI safe time ${remainingSafePreview}m remaining.`;

  return {
    status: 200,
    body: {
      provider: 'clip-vision-local',
      modelLabel: 'Google SigLIP Server AI (0 MB Browser)',
      result: {
        isFood: true,
        detectedFoodTitle,
        detectedCategory,
        estimatedPortions,
        estimatedMinutesSinceCooked,
        keptTempControlled: Boolean(keptTempControlled),
        suggestedDietaryTags,
        qualityScore,
        spoilageRisk,
        isRawProhibited,
        isPartlyEaten: false,
        containerSealedLikely,
        lightingOk: pixelCheck.lightingOk,
        sharpnessOk: pixelCheck.sharpnessOk,
        recommendedSafeMinutes,
        summary,
      },
    },
  };
}
