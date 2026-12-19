import { mergeDonation } from './handoverHistory.ts';
import type {
  DietaryTag,
  DonorDraft,
  LeaderboardEntry,
  RelayDonation,
  SurplusForecast,
  VolunteerCandidate,
} from '../types';
import { getDateKey, getTierProgress } from './gamification.ts';
import type { UserAccount } from './auth';

export interface SharedNetworkState {
  version: number;
  updatedAtMs: number;
  donations: RelayDonation[];
  deletedDonationIds: string[];
  volunteers: VolunteerCandidate[];
  forecasts: SurplusForecast[];
  leaderboard: LeaderboardEntry[];
}

export interface IndividualProfileState {
  pledgedForecastIds: string[];
  lastPostedDraft: DonorDraft | null;
  neighbourDietaryPrefs: DietaryTag[];
  carePointsToday: number;
  carePointsDateKey: string;
  totalPoints: number;
  streakDays: number;
  lastActivityDateKey: string | null;
  carePointsFrozenReason: string | null;
  foodHandlingLessonDone: boolean;
  foodHandlingLessonCompletedAtMs: number | null;
  earnedBadgeIds: string[];
  activeDonationId: string | null;
}

const SHARED_NETWORK_KEY = 'plate_relay_shared_network_v1';
const PROFILE_PREFIX = 'plate_relay_user_profile_v1_';
const LEGACY_STATE_PREFIX = 'plate_relay_working_state_v2_';
const CHANNEL_NAME = 'plate_relay_network_channel_v1';

const CAMPUS_HUB_NAME = 'University of Moratuwa Community Hub';
const CAMPUS_HUB_AREA = 'University of Moratuwa · Katubedda';
const CAMPUS_LAT = 6.79719;
const CAMPUS_LNG = 79.90109;

function migrateLegacyDemoDonationLocation(donation: RelayDonation): RelayDonation {
  const oldHub = (donation.hubName || '').toLowerCase();
  const shouldMove =
    oldHub.includes('jaffna') ||
    oldHub.includes('nallur') ||
    oldHub === 'moratuwa community hub';
  if (!shouldMove) return donation;

  let hash = 0;
  for (let i = 0; i < donation.donorName.length; i += 1) {
    hash = (hash * 31 + donation.donorName.charCodeAt(i)) | 0;
  }
  const donorLat = Number((CAMPUS_LAT + ((Math.abs(hash) % 5) - 2) * 0.0012).toFixed(5));
  const donorLng = Number((CAMPUS_LNG + ((Math.abs(hash >> 3) % 5) - 2) * 0.0012).toFixed(5));
  const liveTracking = donation.liveTracking
    ? {
        ...donation.liveTracking,
        pickupLat: donorLat,
        pickupLng: donorLng,
        dropoffLat: CAMPUS_LAT,
        dropoffLng: CAMPUS_LNG,
      }
    : donation.liveTracking;

  return {
    ...donation,
    donorArea: 'Katubedda',
    donorLat,
    donorLng,
    hubName: CAMPUS_HUB_NAME,
    hubArea: CAMPUS_HUB_AREA,
    hubLat: CAMPUS_LAT,
    hubLng: CAMPUS_LNG,
    hubDistanceMeters: 500,
    liveTracking,
  };
}

// The publishing and subscribing channels are separate instances in the same tab.
const senderId = Math.random().toString(36).slice(2);

export function relayContentSignature(state: SharedNetworkState): string {
  return JSON.stringify({
    donations: state.donations,
    deletedDonationIds: state.deletedDonationIds,
    volunteers: state.volunteers,
    forecasts: state.forecasts,
    leaderboard: state.leaderboard,
  });
}

const DEMO_VOLUNTEER_IDS = new Set([
  'vol-you',
  'vol-aisha',
  'vol-kavinda',
  'vol-dinesh',
  'vol-priya',
]);

export function stripDemoVolunteers(list: VolunteerCandidate[]): VolunteerCandidate[] {
  return list.filter((v) => !DEMO_VOLUNTEER_IDS.has(v.id));
}

export function mergeSharedNetworkStates(
  base: SharedNetworkState,
  incoming: SharedNetworkState
): SharedNetworkState {
  const deletedIds = new Set([...base.deletedDonationIds, ...incoming.deletedDonationIds]);
  const donationMap = new Map<string, RelayDonation>();
  for (const d of base.donations) {
    if (!deletedIds.has(d.id)) donationMap.set(d.id, d);
  }
  for (const d of incoming.donations) {
    if (deletedIds.has(d.id)) continue;
    const prev = donationMap.get(d.id);
    donationMap.set(d.id, prev ? mergeDonation(prev, d) : d);
  }
  const mergedDonations = Array.from(donationMap.values()).sort(
    (a, b) => b.createdAtMs - a.createdAtMs
  );

  const volMap = new Map<string, VolunteerCandidate>();
  for (const v of stripDemoVolunteers(base.volunteers)) {
    volMap.set(v.id, v);
  }
  for (const v of stripDemoVolunteers(incoming.volunteers)) {
    const prev = volMap.get(v.id);
    volMap.set(v.id, !prev || v.legsThisWeek >= prev.legsThisWeek ? v : prev);
  }

  const lbMap = new Map<string, LeaderboardEntry>();
  for (const entry of base.leaderboard) {
    lbMap.set(entry.userId, entry);
  }
  for (const entry of incoming.leaderboard) {
    const prev = lbMap.get(entry.userId);
    if (
      !prev ||
      entry.totalPoints > prev.totalPoints ||
      (entry.totalPoints === prev.totalPoints && entry.updatedAtMs >= prev.updatedAtMs)
    ) {
      lbMap.set(entry.userId, entry);
    }
  }
  const mergedLeaderboard = Array.from(lbMap.values()).sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    if (b.streakDays !== a.streakDays) return b.streakDays - a.streakDays;
    return b.badgesCount - a.badgesCount;
  });

  const fcMap = new Map<string, SurplusForecast>();
  for (const f of base.forecasts) fcMap.set(f.id, f);
  for (const f of incoming.forecasts) fcMap.set(f.id, f);

  return {
    version: Math.max(base.version, incoming.version),
    updatedAtMs: Math.max(base.updatedAtMs, incoming.updatedAtMs),
    donations: mergedDonations,
    deletedDonationIds: [...deletedIds].sort(),
    volunteers: Array.from(volMap.values()),
    forecasts: Array.from(fcMap.values()),
    leaderboard: mergedLeaderboard,
  };
}

export function loadSharedNetworkState(
  fallbackVolunteers: VolunteerCandidate[] = []
): SharedNetworkState {
  try {
    const raw = localStorage.getItem(SHARED_NETWORK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SharedNetworkState>;
      const deletedDonationIds = Array.isArray(parsed.deletedDonationIds) ? parsed.deletedDonationIds : [];
      const deletedIds = new Set(deletedDonationIds);
      return {
        version: typeof parsed.version === 'number' ? parsed.version : 1,
        updatedAtMs: typeof parsed.updatedAtMs === 'number' ? parsed.updatedAtMs : Date.now(),
        donations: Array.isArray(parsed.donations)
          ? parsed.donations
              .filter((donation) => !deletedIds.has(donation.id))
              .map(migrateLegacyDemoDonationLocation)
          : [],
        deletedDonationIds,
        volunteers: Array.isArray(parsed.volunteers)
          ? stripDemoVolunteers(parsed.volunteers)
          : stripDemoVolunteers(fallbackVolunteers),
        forecasts: Array.isArray(parsed.forecasts) ? parsed.forecasts : [],
        leaderboard: ensureStarterLeaderboard(
          Array.isArray(parsed.leaderboard) ? parsed.leaderboard : []
        ),
      };
    }
  } catch {
  }
  return {
    version: 0,
    updatedAtMs: 0,
    donations: [],
    deletedDonationIds: [],
    volunteers: stripDemoVolunteers(fallbackVolunteers),
    forecasts: [],
    leaderboard: ensureStarterLeaderboard([]),
  };
}

export function saveSharedNetworkLocal(state: SharedNetworkState): void {
  try {
    localStorage.setItem(SHARED_NETWORK_KEY, JSON.stringify(state));
  } catch {
  }
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage({ type: 'network_update', senderId, state });
      ch.close();
    }
  } catch {
  }
}

export function subscribeSharedNetwork(
  onUpdate: (state: SharedNetworkState) => void
): () => void {
  let channel: BroadcastChannel | null = null;
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = (ev) => {
        if (ev.data?.type === 'network_update' && ev.data.senderId !== senderId && ev.data.state) {
          onUpdate(ev.data.state as SharedNetworkState);
        }
      };
    }
  } catch {
  }

  const onStorage = (ev: StorageEvent) => {
    if (ev.key === SHARED_NETWORK_KEY && ev.newValue) {
      try {
        const parsed = JSON.parse(ev.newValue) as SharedNetworkState;
        if (Array.isArray(parsed.donations)) {
          onUpdate(parsed);
        }
      } catch {
      }
    }
  };
  window.addEventListener('storage', onStorage);

  return () => {
    window.removeEventListener('storage', onStorage);
    try {
      channel?.close();
    } catch {
    }
  };
}

export async function fetchServerRelayState(): Promise<SharedNetworkState | null> {
  if (!import.meta.env.DEV && import.meta.env.VITE_RELAY_STATE_API !== 'true') return null;
  try {
    const res = await fetch('/api/relay-state', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<SharedNetworkState>;
    if (!Array.isArray(data.donations)) return null;
    return {
      version: typeof data.version === 'number' ? data.version : 0,
      updatedAtMs: typeof data.updatedAtMs === 'number' ? data.updatedAtMs : 0,
      donations: data.donations.map(migrateLegacyDemoDonationLocation),
      deletedDonationIds: Array.isArray(data.deletedDonationIds) ? data.deletedDonationIds : [],
      volunteers: Array.isArray(data.volunteers) ? data.volunteers : [],
      forecasts: Array.isArray(data.forecasts) ? data.forecasts : [],
      leaderboard: Array.isArray(data.leaderboard) ? data.leaderboard : [],
    };
  } catch {
    return null;
  }
}

export async function pushServerRelayState(
  state: SharedNetworkState
): Promise<SharedNetworkState | null> {
  if (!import.meta.env.DEV && import.meta.env.VITE_RELAY_STATE_API !== 'true') return null;
  try {
    const res = await fetch('/api/relay-state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        donations: state.donations,
        volunteers: stripDemoVolunteers(state.volunteers),
        forecasts: state.forecasts,
        leaderboard: state.leaderboard,
        deletedDonationIds: state.deletedDonationIds,
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<SharedNetworkState>;
    if (!Array.isArray(data.donations)) return null;
    return {
      version: typeof data.version === 'number' ? data.version : state.version,
      updatedAtMs: typeof data.updatedAtMs === 'number' ? data.updatedAtMs : Date.now(),
      donations: data.donations,
      deletedDonationIds: Array.isArray(data.deletedDonationIds) ? data.deletedDonationIds : [],
      volunteers: stripDemoVolunteers(Array.isArray(data.volunteers) ? data.volunteers : []),
      forecasts: Array.isArray(data.forecasts) ? data.forecasts : [],
      leaderboard: Array.isArray(data.leaderboard) ? data.leaderboard : [],
    };
  } catch {
    return null;
  }
}

export function createCleanUserProfile(user: UserAccount): IndividualProfileState {
  return {
    pledgedForecastIds: [],
    lastPostedDraft: null,
    neighbourDietaryPrefs: user.dietaryPrefs || [],
    carePointsToday: 0,
    carePointsDateKey: getDateKey(),
    totalPoints: 0,
    streakDays: 0,
    lastActivityDateKey: null,
    carePointsFrozenReason: null,
    foodHandlingLessonDone: false,
    foodHandlingLessonCompletedAtMs: null,
    earnedBadgeIds: [],
    activeDonationId: null,
  };
}

export function loadUserProfileState(user: UserAccount): IndividualProfileState {
  const base = createCleanUserProfile(user);
  try {
    const raw =
      localStorage.getItem(`${PROFILE_PREFIX}${user.id}`) ||
      localStorage.getItem(`${LEGACY_STATE_PREFIX}${user.id}`);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<IndividualProfileState>;
    return {
      pledgedForecastIds: Array.isArray(parsed.pledgedForecastIds)
        ? parsed.pledgedForecastIds
        : [],
      lastPostedDraft: parsed.lastPostedDraft ?? null,
      neighbourDietaryPrefs: Array.isArray(parsed.neighbourDietaryPrefs)
        ? parsed.neighbourDietaryPrefs
        : base.neighbourDietaryPrefs,
      carePointsToday:
        typeof parsed.carePointsToday === 'number' ? parsed.carePointsToday : 0,
      carePointsDateKey:
        typeof parsed.carePointsDateKey === 'string'
          ? parsed.carePointsDateKey
          : base.carePointsDateKey,
      totalPoints: typeof parsed.totalPoints === 'number' ? parsed.totalPoints : 0,
      streakDays: typeof parsed.streakDays === 'number' ? parsed.streakDays : 0,
      lastActivityDateKey: parsed.lastActivityDateKey ?? null,
      carePointsFrozenReason: parsed.carePointsFrozenReason ?? null,
      // Only a timestamp written by an explicit lesson completion counts.
      // Older profiles may contain the previous auto-completed default.
      foodHandlingLessonDone: typeof parsed.foodHandlingLessonCompletedAtMs === 'number',
      foodHandlingLessonCompletedAtMs:
        typeof parsed.foodHandlingLessonCompletedAtMs === 'number'
          ? parsed.foodHandlingLessonCompletedAtMs
          : null,
      earnedBadgeIds: Array.isArray(parsed.earnedBadgeIds)
        ? parsed.earnedBadgeIds.filter((id) => id !== 'food-handling' || typeof parsed.foodHandlingLessonCompletedAtMs === 'number')
        : [],
      activeDonationId: parsed.activeDonationId ?? null,
    };
  } catch {
    return base;
  }
}

export function saveUserProfileState(userId: string, profile: IndividualProfileState): void {
  try {
    localStorage.setItem(`${PROFILE_PREFIX}${userId}`, JSON.stringify(profile));
  } catch {
  }
}

export function upsertIndividualVolunteer(
  volunteers: VolunteerCandidate[],
  user: UserAccount,
  shortArea: string
): VolunteerCandidate[] {
  const individualId = `vol-user-${user.id}`;
  const cleaned = volunteers.filter((v) => v.id !== 'vol-you');
  const existingIdx = cleaned.findIndex(
    (v) => v.id === individualId || v.userId === user.id
  );

  if (existingIdx >= 0) {
    const prev = cleaned[existingIdx];
    return cleaned.map((v) =>
      v.id === prev.id
        ? {
            ...v,
            userId: user.id,
            name: user.displayName,
            area: shortArea,
            vehicle: user.vehicle,
            isUserProfile: false,
          }
        : v
    );
  }

  const created: VolunteerCandidate = {
    id: individualId,
    userId: user.id,
    name: user.displayName,
    area: shortArea,
    vehicle: user.vehicle,
    etaMinutes: 9,
    distanceKm: 1.2,
    freeWindow: 'Available now',
    hasFoodHandlingBadge: true,
    legsThisWeek: 0,
    acceptedThisSession: 'pending',
    eligible: true,
    matchScore: 99,
  };
  return [created, ...cleaned];
}

const STARTER_HELPER_SPECS: {
  userId: string;
  displayName: string;
  minPts: number;
  maxPts: number;
  streakDays: number;
  badgesCount: number;
}[] = [
  {
    userId: 'seed-helper-1',
    displayName: 'Amaya Wijesinghe',
    minPts: 10,
    maxPts: 15,
    streakDays: 1,
    badgesCount: 2,
  },
  {
    userId: 'seed-helper-2',
    displayName: 'Tharindu Perera',
    minPts: 18,
    maxPts: 24,
    streakDays: 1,
    badgesCount: 3,
  },
  {
    userId: 'seed-helper-3',
    displayName: 'Nadia Hussain',
    minPts: 26,
    maxPts: 34,
    streakDays: 2,
    badgesCount: 4,
  },
];

export function ensureStarterLeaderboard(list: LeaderboardEntry[]): LeaderboardEntry[] {
  const existingIds = new Set(list.map((item) => item.userId));
  const now = Date.now();
  const additions: LeaderboardEntry[] = [];
  for (const spec of STARTER_HELPER_SPECS) {
    if (!existingIds.has(spec.userId)) {
      const pts =
        spec.minPts + Math.floor(Math.random() * (spec.maxPts - spec.minPts + 1));
      additions.push({
        userId: spec.userId,
        displayName: spec.displayName,
        isGuest: false,
        totalPoints: pts,
        streakDays: spec.streakDays,
        badgesCount: spec.badgesCount,
        currentTierTitle: getTierProgress(pts).currentTierTitle,
        updatedAtMs: now - 3600000,
      });
    }
  }
  if (additions.length === 0) return list;
  return [...list, ...additions].sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    if (b.streakDays !== a.streakDays) return b.streakDays - a.streakDays;
    return b.badgesCount - a.badgesCount;
  });
}

export function upsertLeaderboardEntry(
  list: LeaderboardEntry[],
  entry: LeaderboardEntry
): LeaderboardEntry[] {
  const idx = list.findIndex((item) => item.userId === entry.userId);
  // An incoming snapshot triggers a render and another local save. Advancing
  // the timestamp for unchanged scores would broadcast that snapshot forever.
  const prev = list[idx];
  if (prev && prev.displayName === entry.displayName && prev.isGuest === entry.isGuest &&
      prev.totalPoints === entry.totalPoints && prev.streakDays === entry.streakDays &&
      prev.badgesCount === entry.badgesCount && prev.currentTierTitle === entry.currentTierTitle) {
    return list;
  }
  const next =
    idx >= 0
      ? list.map((item, i) => (i === idx ? entry : item))
      : [entry, ...list];
  return [...next].sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    if (b.streakDays !== a.streakDays) return b.streakDays - a.streakDays;
    return b.badgesCount - a.badgesCount;
  });
}
