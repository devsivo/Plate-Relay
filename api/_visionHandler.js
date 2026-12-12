export const CLOUD_VISION_PROMPT = [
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

/**
 * Forward a compressed food photo to Gemini using a server-side API key.
 */
export async function forwardVisionRequest({ photoDataUrl, language = 'en', env }) {
  if (!photoDataUrl || typeof photoDataUrl !== 'string') {
    return {
      status: 400,
      body: { error: 'BAD_REQUEST', message: 'Missing photoDataUrl.' },
    };
  }

  const geminiKey = (env.GEMINI_API_KEY || '').trim();
  if (!geminiKey) {
    return {
      status: 503,
      body: {
        error: 'MISSING_GEMINI_KEY',
        message: 'Gemini is not configured on the server. Add GEMINI_API_KEY to your hosting environment variables.',
      },
    };
  }

  const match = photoDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    return {
      status: 400,
      body: { error: 'BAD_IMAGE', message: 'Invalid image data URL.' },
    };
  }

  const requestUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(geminiKey)}`;
  const requestOptions = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{
        parts: [
          { text: `${CLOUD_VISION_PROMPT}\n\nLanguage requirement: Return detectedFoodTitle and summary in ${language === 'si' ? 'Sinhala' : language === 'ta' ? 'Tamil' : 'English'}. Keep all enum values, field names, and suggestedDietaryTags exactly in the required English format.` },
          { inline_data: { mime_type: match[1], data: match[2] } },
        ],
      }],
      generationConfig: { temperature: 0.1, responseMimeType: 'application/json' },
    }),
  };

  // Gemini can briefly return 429/5xx responses during traffic spikes. Retry
  // those transient failures before surfacing an error to the donor.
  const retryableStatuses = new Set([429, 500, 502, 503, 504]);
  let response;
  let networkError = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      response = await fetch(requestUrl, requestOptions);
      networkError = null;
    } catch (error) {
      networkError = error;
    }

    if (response?.ok) break;
    const shouldRetry = networkError || (response && retryableStatuses.has(response.status));
    if (!shouldRetry || attempt === 2) break;

    const retryAfterHeader = response?.headers?.get('retry-after');
    const retryAfterSeconds = retryAfterHeader ? Number(retryAfterHeader) : NaN;
    const delayMs = Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0
      ? Math.min(3000, retryAfterSeconds * 1000)
      : 700 * (attempt + 1);
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    response = null;
  }

  if (networkError && !response) {
    return {
      status: 503,
      body: {
        error: 'GEMINI_TEMPORARILY_UNAVAILABLE',
        retryable: true,
        message: 'The AI food checker is temporarily unavailable. Please try again in a moment.',
      },
    };
  }

  if (!response?.ok) {
    const status = response?.status || 503;
    const details = await response?.text().catch(() => '') || '';
    const temporarilyUnavailable = retryableStatuses.has(status);
    return {
      status,
      body: {
        error: temporarilyUnavailable ? 'GEMINI_TEMPORARILY_UNAVAILABLE' : 'GEMINI_UPSTREAM_ERROR',
        retryable: temporarilyUnavailable,
        message: temporarilyUnavailable
          ? 'Gemini is busy right now. The AI check was retried but is still unavailable; please try again shortly.'
          : `Gemini API error ${status}: ${details.slice(0, 180)}`,
      },
    };
  }

  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    return {
      status: 502,
      body: { error: 'INVALID_AI_RESPONSE', message: 'Gemini did not return structured JSON.' },
    };
  }

  return {
    status: 200,
    body: {
      provider: 'gemini-free',
      modelLabel: 'Gemini 3.5 Flash Lite Vision',
      result: JSON.parse(jsonMatch[0]),
    },
  };
}
