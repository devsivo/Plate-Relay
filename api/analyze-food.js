import { forwardVisionRequest } from './_visionHandler.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Use POST /api/analyze-food' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const outcome = await forwardVisionRequest({
      photoDataUrl: body.photoDataUrl,
      language: body.language,
      env: process.env,
    });
    return res.status(outcome.status).json(outcome.body);
  } catch (err) {
    return res.status(500).json({
      error: 'PROXY_FAILURE',
      message: err instanceof Error ? err.message : 'Unexpected error in /api/analyze-food',
    });
  }
}
