import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
// @ts-expect-error ESM helper shared with Vercel/Cloudflare serverless endpoints
import { forwardVisionRequest } from './api/_visionHandler.js';

const RELAY_STATE_FILE = path.resolve(process.cwd(), '.relay-state.json');
let memoryRelayState: {
  version: number;
  updatedAtMs: number;
  donations: unknown[];
  volunteers: unknown[];
  forecasts: unknown[];
  leaderboard: unknown[];
} | null = null;

function readServerRelayState() {
  if (memoryRelayState) return memoryRelayState;
  try {
    if (fs.existsSync(RELAY_STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(RELAY_STATE_FILE, 'utf8'));
      if (parsed && Array.isArray(parsed.donations)) {
        memoryRelayState = {
          version: parsed.version || 0,
          updatedAtMs: parsed.updatedAtMs || 0,
          donations: parsed.donations,
          volunteers: Array.isArray(parsed.volunteers) ? parsed.volunteers : [],
          forecasts: Array.isArray(parsed.forecasts) ? parsed.forecasts : [],
          leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard : [],
        };
        return memoryRelayState;
      }
    }
  } catch {
    // ignore corrupt local relay cache
  }
  memoryRelayState = {
    version: 0,
    updatedAtMs: 0,
    donations: [],
    volunteers: [],
    forecasts: [],
    leaderboard: [],
  };
  return memoryRelayState;
}

function attachRelayStateMiddleware(middlewares: Connect.Server) {
  middlewares.use('/api/relay-state', async (req: IncomingMessage, res: ServerResponse) => {
    res.setHeader('Content-Type', 'application/json');
    if (req.method === 'GET') {
      res.statusCode = 200;
      res.end(JSON.stringify(readServerRelayState()));
      return;
    }
    if (req.method === 'PUT' || req.method === 'POST') {
      try {
        const chunks: Buffer[] = [];
        for await (const chunk of req) {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        }
        const raw = Buffer.concat(chunks).toString('utf8');
        const body = raw ? JSON.parse(raw) : {};
        const current = readServerRelayState()!;
        const nextState = {
          version: (current.version || 0) + 1,
          updatedAtMs: Date.now(),
          donations: Array.isArray(body.donations) ? body.donations : current.donations,
          volunteers: Array.isArray(body.volunteers) ? body.volunteers : current.volunteers,
          forecasts: Array.isArray(body.forecasts) ? body.forecasts : current.forecasts,
          leaderboard: Array.isArray(body.leaderboard) ? body.leaderboard : current.leaderboard,
        };
        memoryRelayState = nextState;
        fs.writeFile(RELAY_STATE_FILE, JSON.stringify(nextState), () => {});
        res.statusCode = 200;
        res.end(JSON.stringify(nextState));
      } catch (err) {
        res.statusCode = 400;
        res.end(
          JSON.stringify({
            error: err instanceof Error ? err.message : 'Invalid relay state payload',
          })
        );
      }
      return;
    }
    res.statusCode = 405;
    res.end(JSON.stringify({ error: 'Use GET or PUT /api/relay-state' }));
  });
}

function attachAnalyzeFoodMiddleware(
  middlewares: Connect.Server,
  env: Record<string, string>
) {
  middlewares.use('/api/analyze-food', async (req: IncomingMessage, res: ServerResponse) => {
    res.setHeader('Content-Type', 'application/json');
    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }
    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.end(JSON.stringify({ error: 'METHOD_NOT_ALLOWED', message: 'Use POST' }));
      return;
    }

    try {
      const chunks: Buffer[] = [];
      for await (const chunk of req) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      const raw = Buffer.concat(chunks).toString('utf8');
      const body = raw
        ? (JSON.parse(raw) as { photoDataUrl?: string; keptTempControlled?: boolean })
        : {};
      let outcome = await forwardVisionRequest({
        photoDataUrl: body.photoDataUrl,
        env: { ...process.env, ...env },
      });
      if (outcome.status === 503 && outcome.body?.error === 'NO_SERVER_KEY') {
        // @ts-expect-error Node-only fallback module when no cloud API key is configured
        const { analyzeWithNodeSiglip } = await import('./api/_nodeLocalVision.js');
        outcome = await analyzeWithNodeSiglip({
          photoDataUrl: body.photoDataUrl,
          keptTempControlled: Boolean(body.keptTempControlled),
        });
      }
      res.statusCode = outcome.status;
      res.end(JSON.stringify(outcome.body));
    } catch (err) {
      res.statusCode = 500;
      res.end(
        JSON.stringify({
          error: 'PROXY_FAILURE',
          message: err instanceof Error ? err.message : 'Middleware error',
        })
      );
    }
  });
}

function cloudVisionProxyPlugin(mode: string): Plugin {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    name: 'plate-relay-cloud-vision-proxy',
    configureServer(server) {
      attachAnalyzeFoodMiddleware(server.middlewares, env);
      attachRelayStateMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachAnalyzeFoodMiddleware(server.middlewares, env);
      attachRelayStateMiddleware(server.middlewares);
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), cloudVisionProxyPlugin(mode)],
  optimizeDeps: {
    exclude: ['@huggingface/transformers'],
  },
}));
