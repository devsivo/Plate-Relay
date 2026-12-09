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
 * Forward compressed food photo to whichever free server-side Vision API key is configured.
 * Supports Gemini, Groq, and OpenRouter using standard Fetch (Node 18+, Vercel, Cloudflare Workers).
 */
export async function forwardVisionRequest({ photoDataUrl, env }) {
  if (!photoDataUrl || typeof photoDataUrl !== 'string') {
    return {
      status: 400,
      body: { error: 'BAD_REQUEST', message: 'Missing photoDataUrl.' },
    };
  }

  const geminiKey = (env.GEMINI_API_KEY || '').trim();
  const groqKey = (env.GROQ_API_KEY || '').trim();
  const openrouterKey = (env.OPENROUTER_API_KEY || '').trim();

  if (!geminiKey && !groqKey && !openrouterKey) {
    return {
      status: 503,
      body: {
        error: 'NO_SERVER_KEY',
        message:
          'No cloud AI key configured on server. Add GEMINI_API_KEY, GROQ_API_KEY, or OPENROUTER_API_KEY in .env.local (or server environment).',
      },
    };
  }

  let rawText = '';
  let provider = 'gemini-free';
  let modelLabel = 'Gemini 2.5 Flash Vision (Cloud Proxy)';

  if (geminiKey) {
    const match = photoDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) {
      return {
        status: 400,
        body: { error: 'BAD_IMAGE', message: 'Invalid image data URL.' },
      };
    }

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        geminiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: CLOUD_VISION_PROMPT },
                { inline_data: { mime_type: match[1], data: match[2] } },
              ],
            },
          ],
          generationConfig: { temperature: 0.1, responseMimeType: 'application/json' },
        }),
      }
    );

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return {
        status: res.status,
        body: { error: 'UPSTREAM_ERROR', message: `Gemini API error ${res.status}: ${errText.slice(0, 180)}` },
      };
    }

    const data = await res.json();
    rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  } else {
    const isGroq = Boolean(groqKey);
    const apiKey = isGroq ? groqKey : openrouterKey;
    provider = isGroq ? 'groq-free' : 'openrouter-free';
    modelLabel = isGroq
      ? 'Groq Llama 4 Scout Vision (Cloud Proxy)'
      : 'OpenRouter Gemma 3 27B Vision (Cloud Proxy)';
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
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: modelName,
        temperature: 0.1,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: CLOUD_VISION_PROMPT },
              { type: 'image_url', image_url: { url: photoDataUrl } },
            ],
          },
        ],
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return {
        status: res.status,
        body: { error: 'UPSTREAM_ERROR', message: `${modelLabel} error ${res.status}: ${errText.slice(0, 180)}` },
      };
    }

    const data = await res.json();
    rawText = data?.choices?.[0]?.message?.content || '';
  }

  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    return {
      status: 502,
      body: { error: 'INVALID_AI_RESPONSE', message: 'Vision model did not return structured JSON.' },
    };
  }

  return {
    status: 200,
    body: {
      provider,
      modelLabel,
      result: JSON.parse(jsonMatch[0]),
    },
  };
}
