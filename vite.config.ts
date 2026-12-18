import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { compareHandoverHistory } from './src/logic/handoverHistory.ts';
// @ts-expect-error ESM helper shared with Vercel/Cloudflare serverless endpoints
import { forwardVisionRequest } from './api/_visionHandler.js';

const RELAY_STATE_FILE = path.resolve(process.cwd(), '.relay-state.json');
let relayStateFileWrite = Promise.resolve();
let memoryRelayState: {
  version: number;
  updatedAtMs: number;
  donations: unknown[];
  deletedDonationIds: string[];
  volunteers: unknown[];
  forecasts: unknown[];
  leaderboard: unknown[];
} | null = null;

function seedStarterLeaderboard(list: unknown[]): Record<string, unknown>[] {
  const entries = (Array.isArray(list) ? list : []) as Record<string, unknown>[];
  const existing = new Set(entries.map((e) => String(e.userId || '')));
  const seeds = [
    { userId: 'seed-helper-1', displayName: 'Amaya Wijesinghe', minPts: 10, maxPts: 15, streakDays: 1, badgesCount: 2 },
    { userId: 'seed-helper-2', displayName: 'Tharindu Perera', minPts: 18, maxPts: 24, streakDays: 1, badgesCount: 3 },
    { userId: 'seed-helper-3', displayName: 'Nadia Hussain', minPts: 26, maxPts: 34, streakDays: 2, badgesCount: 4 },
  ];
  const out = [...entries];
  for (const s of seeds) {
    if (!existing.has(s.userId)) {
      const pts = s.minPts + Math.floor(Math.random() * (s.maxPts - s.minPts + 1));
      out.push({
        userId: s.userId,
        displayName: s.displayName,
        isGuest: false,
        totalPoints: pts,
        streakDays: s.streakDays,
        badgesCount: s.badgesCount,
        currentTierTitle: pts >= 25 ? 'Kindness Spark' : 'Seedling Helper',
        updatedAtMs: Date.now() - 3600000,
      });
    }
  }
  return out;
}

function readServerRelayState() {
  if (memoryRelayState) return memoryRelayState;
  try {
    if (fs.existsSync(RELAY_STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(RELAY_STATE_FILE, 'utf8'));
      if (parsed && Array.isArray(parsed.donations)) {
        const deletedDonationIds: string[] = Array.isArray(parsed.deletedDonationIds) ? parsed.deletedDonationIds : [];
        const deletedIds = new Set(deletedDonationIds);
        memoryRelayState = {
          version: parsed.version || 0,
          updatedAtMs: parsed.updatedAtMs || 0,
          donations: parsed.donations.filter((donation: { id: string }) => !deletedIds.has(donation.id)),
          deletedDonationIds,
          volunteers: Array.isArray(parsed.volunteers) ? parsed.volunteers : [],
          forecasts: Array.isArray(parsed.forecasts) ? parsed.forecasts : [],
          leaderboard: seedStarterLeaderboard(
            Array.isArray(parsed.leaderboard) ? parsed.leaderboard : []
          ),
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
    deletedDonationIds: [],
    volunteers: [],
    forecasts: [],
    leaderboard: seedStarterLeaderboard([]),
  };
  return memoryRelayState;
}

const DEMO_BOT_VOLUNTEER_IDS = new Set([
  'vol-you',
  'vol-aisha',
  'vol-kavinda',
  'vol-dinesh',
  'vol-priya',
]);

function donationScore(d: Record<string, unknown>): number {
  const stageWeights: Record<string, number> = {
    draft: 0,
    blocked_unsafe: 1,
    searching_matches: 1,
    awaiting_hub_allocation: 2,
    awaiting_receiver: 3,
    escalated_to_hub: 4,
    offered_to_volunteer: 5,
    picked_up: 6,
    arrived_at_hub: 7,
    hub_rejected: 8,
    ready_for_neighbour: 8,
    cancelled_expired: 9,
    collected: 10,
  };
  const stage = stageWeights[String(d.stage || '')] || 0;
  const logLen = Array.isArray(d.handoverLog) ? d.handoverLog.length : 0;
  const claimsLen = Array.isArray(d.receiverClaims) ? d.receiverClaims.length : 0;
  const handed = Number(d.portionsHandedOut || 0);
  const hubAcc = d.hubAccepted ? 2 : 0;
  const volAcc = d.volunteerAccepted ? 2 : 0;
  const outStatus =
    d.outsiderDeliveryStatus === 'delivered'
      ? 4
      : d.outsiderDeliveryStatus === 'picked_up'
      ? 3
      : d.outsiderDeliveryStatus === 'requested'
      ? 2
      : 0;
  return stage * 100 + hubAcc * 20 + volAcc * 20 + outStatus * 15 + claimsLen * 10 + handed * 5 + logLen;
}

function mergeArrayByKey<T extends Record<string, unknown>>(
  existing: T[],
  incoming: T[],
  keyField: string,
  pick: (a: T, b: T) => T
): T[] {
  const map = new Map<string, T>();
  for (const item of existing) {
    const k = String(item[keyField] || '');
    if (k) map.set(k, item);
  }
  for (const item of incoming) {
    const k = String(item[keyField] || '');
    if (!k) continue;
    const prev = map.get(k);
    map.set(k, prev ? pick(prev, item) : item);
  }
  return Array.from(map.values());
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
        const deletedIds = new Set(current.deletedDonationIds);
        if (Array.isArray(body.deletedDonationIds)) {
          for (const id of body.deletedDonationIds) {
            if (typeof id === 'string') deletedIds.add(id);
          }
        }

        const baseDonations = (Array.isArray(current.donations) ? current.donations : []).filter(
          (d: Record<string, unknown>) => !deletedIds.has(String(d.id || ''))
        );
        const incomingDonations = (
          Array.isArray(body.donations) ? body.donations : []
        ).filter((d: Record<string, unknown>) => !deletedIds.has(String(d.id || '')));

        const mergedDonations = mergeArrayByKey(
          baseDonations as Record<string, unknown>[],
          incomingDonations as Record<string, unknown>[],
          'id',
          (a, b) => {
            const history = a.stage === b.stage ? compareHandoverHistory(a.handoverLog, b.handoverLog) : 0;
            const preferIncoming = history === 0 ? donationScore(b) >= donationScore(a) : history > 0;
            return preferIncoming ? b : a;
          }
        ).sort((a, b) => Number(b.createdAtMs || 0) - Number(a.createdAtMs || 0));

        const cleanVols = (list: unknown[]) =>
          (list as Record<string, unknown>[]).filter(
            (v) => !DEMO_BOT_VOLUNTEER_IDS.has(String(v.id || ''))
          );
        const mergedVolunteers = mergeArrayByKey(
          cleanVols(Array.isArray(current.volunteers) ? current.volunteers : []),
          cleanVols(Array.isArray(body.volunteers) ? body.volunteers : []),
          'id',
          (a, b) =>
            Number(b.legsThisWeek || 0) >= Number(a.legsThisWeek || 0) ? b : a
        );

        const mergedLeaderboard = mergeArrayByKey(
          (Array.isArray(current.leaderboard) ? current.leaderboard : []) as Record<
            string,
            unknown
          >[],
          (Array.isArray(body.leaderboard) ? body.leaderboard : []) as Record<
            string,
            unknown
          >[],
          'userId',
          (a, b) =>
            Number(b.totalPoints || 0) > Number(a.totalPoints || 0) ||
            (Number(b.totalPoints || 0) === Number(a.totalPoints || 0) &&
              Number(b.updatedAtMs || 0) >= Number(a.updatedAtMs || 0))
              ? b
              : a
        );

        const mergedForecasts = mergeArrayByKey(
          (Array.isArray(current.forecasts) ? current.forecasts : []) as Record<
            string,
            unknown
          >[],
          (Array.isArray(body.forecasts) ? body.forecasts : []) as Record<
            string,
            unknown
          >[],
          'id',
          (_a, b) => b
        );

        const nextState = {
          version: (current.version || 0) + 1,
          updatedAtMs: Date.now(),
          donations: mergedDonations,
          deletedDonationIds: [...deletedIds].sort(),
          volunteers: mergedVolunteers,
          forecasts: mergedForecasts,
          leaderboard: mergedLeaderboard,
        };
        memoryRelayState = nextState;
        const saved = relayStateFileWrite.then(async () => {
          const temporaryFile = `${RELAY_STATE_FILE}.tmp`;
          await fs.promises.writeFile(temporaryFile, JSON.stringify(nextState));
          await fs.promises.rename(temporaryFile, RELAY_STATE_FILE);
        });
        relayStateFileWrite = saved.catch(() => {});
        await saved;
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
        ? (JSON.parse(raw) as { photoDataUrl?: string; language?: string })
        : {};
      const outcome = await forwardVisionRequest({
        photoDataUrl: body.photoDataUrl,
        language: body.language,
        env: { ...process.env, ...env },
      });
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

const RELAY_ACCOUNTS_FILE = path.resolve(process.cwd(), '.relay-accounts.json');
let memoryAccounts: Record<string, unknown>[] | null = null;

function readServerAccounts(): Record<string, unknown>[] {
  if (memoryAccounts) return memoryAccounts;
  try {
    if (fs.existsSync(RELAY_ACCOUNTS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(RELAY_ACCOUNTS_FILE, 'utf8'));
      if (Array.isArray(parsed)) {
        memoryAccounts = parsed as Record<string, unknown>[];
        return memoryAccounts;
      }
    }
  } catch {
    // ignore corrupt accounts file
  }
  memoryAccounts = [];
  return memoryAccounts;
}

function attachAccountsMiddleware(middlewares: Connect.Server) {
  middlewares.use('/api/accounts', async (req: IncomingMessage, res: ServerResponse) => {
    res.setHeader('Content-Type', 'application/json');
    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.end(JSON.stringify({ error: 'Use POST /api/accounts' }));
      return;
    }
    try {
      const chunks: Buffer[] = [];
      for await (const chunk of req) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      const raw = Buffer.concat(chunks).toString('utf8');
      const body = raw ? JSON.parse(raw) : {};
      const accounts = readServerAccounts();

      if (body.mode === 'signup' && body.user) {
        const cleanId = String(body.user.identifier || '').trim().toLowerCase();
        if (accounts.some((a) => String(a.identifier || '').toLowerCase() === cleanId)) {
          res.statusCode = 409;
          res.end(JSON.stringify({ error: 'Account already exists' }));
          return;
        }
        const nextAccounts = [body.user as Record<string, unknown>, ...accounts];
        memoryAccounts = nextAccounts;
        fs.writeFile(RELAY_ACCOUNTS_FILE, JSON.stringify(nextAccounts), () => {});
        res.statusCode = 200;
        res.end(JSON.stringify({ user: body.user }));
        return;
      }

      if (body.mode === 'signin') {
        const cleanId = String(body.identifier || '').trim().toLowerCase();
        const matched = accounts.find(
          (a) => String(a.identifier || '').toLowerCase() === cleanId
        );
        if (!matched) {
          res.statusCode = 404;
          res.end(JSON.stringify({ error: 'Account not found' }));
          return;
        }
        if (String(matched.passwordHash || '') !== String(body.passwordHash || '')) {
          res.statusCode = 401;
          res.end(JSON.stringify({ error: 'Invalid password' }));
          return;
        }
        res.statusCode = 200;
        res.end(JSON.stringify({ user: matched }));
        return;
      }

      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'Invalid account request' }));
    } catch (err) {
      res.statusCode = 400;
      res.end(
        JSON.stringify({ error: err instanceof Error ? err.message : 'Account request failed' })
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
      attachAccountsMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachAnalyzeFoodMiddleware(server.middlewares, env);
      attachRelayStateMiddleware(server.middlewares);
      attachAccountsMiddleware(server.middlewares);
    },
  };
}


function githubPagesSpaFallbackPlugin(): Plugin {
  return {
    name: 'plate-relay-github-pages-spa-fallback',
    closeBundle() {
      const outputDir = path.resolve(process.cwd(), 'dist');
      const indexFile = path.join(outputDir, 'index.html');
      const fallbackFile = path.join(outputDir, '404.html');

      if (fs.existsSync(indexFile)) {
        fs.copyFileSync(indexFile, fallbackFile);
      }
    },
  };
}

export default defineConfig(({ mode }) => ({
  // These files are runtime persistence, not source files. Watching their atomic
  // writes causes Vite to reload the app on every relay-state save.
  server: {
    watch: {
      ignored: ['**/.relay-state.json', '**/.relay-state.json.tmp', '**/.relay-accounts.json'],
    },
  },
  plugins: [react(), tailwindcss(), cloudVisionProxyPlugin(mode), githubPagesSpaFallbackPlugin()],
}));
