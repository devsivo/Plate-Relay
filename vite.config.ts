import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
// @ts-expect-error ESM helper shared with Vercel/Cloudflare serverless endpoints
import { forwardVisionRequest } from './api/_visionHandler.js';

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
    },
    configurePreviewServer(server) {
      attachAnalyzeFoodMiddleware(server.middlewares, env);
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), cloudVisionProxyPlugin(mode)],
  optimizeDeps: {
    exclude: ['@huggingface/transformers'],
  },
}));
