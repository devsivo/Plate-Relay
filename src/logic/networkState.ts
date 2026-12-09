import type {
  DietaryTag,
  DonorDraft,
  LeaderboardEntry,
  RelayDonation,
  SurplusForecast,
  VolunteerCandidate,
} from '../types';
import { getDateKey } from './gamification';
import type { UserAccount } from './auth';

export interface SharedNetworkState {
  version: number;
  updatedAtMs: number;
  donations: RelayDonation[];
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
  earnedBadgeIds: string[];
  activeDonationId: string | null;
}

const SHARED_NETWORK_KEY = 'plate_relay_shared_network_v1';
const PROFILE_PREFIX = 'plate_relay_user_profile_v1_';
const LEGACY_STATE_PREFIX = 'plate_relay_working_state_v2_';
const CHANNEL_NAME = 'plate_relay_network_channel_v1';

export function loadSharedNetworkState(fallbackVolunteers: VolunteerCandidate[]): SharedNetworkState {
  try {
    const raw = localStorage.getItem(SHARED_NETWORK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SharedNetworkState>;
      return {
        version: typeof parsed.version === 'number' ? parsed.version : 1,
        updatedAtMs: typeof parsed.updatedAtMs === 'number' ? parsed.updatedAtMs : Date.now(),
        donations: Array.isArray(parsed.donations) ? parsed.donations : [],
        volunteers:
          Array.isArray(parsed.volunteers) && parsed.volunteers.length > 0
            ? parsed.volunteers
            : fallbackVolunteers,
        forecasts: Array.isArray(parsed.forecasts) ? parsed.forecasts : [],
        leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard : [],
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    version: 0,
    updatedAtMs: 0,
    donations: [],
    volunteers: fallbackVolunteers,
    forecasts: [],
    leaderboard: [],
  };
}

export function saveSharedNetworkLocal(state: SharedNetworkState): void {
  try {
    localStorage.setItem(SHARED_NETWORK_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage({ type: 'network_update', state });
      ch.close();
    }
  } catch {
    // ignore BroadcastChannel failures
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
        if (ev.data?.type === 'network_update' && ev.data?.state) {
          onUpdate(ev.data.state as SharedNetworkState);
        }
      };
    }
  } catch {
    // ignore
  }

  const onStorage = (ev: StorageEvent) => {
    if (ev.key === SHARED_NETWORK_KEY && ev.newValue) {
      try {
        const parsed = JSON.parse(ev.newValue) as SharedNetworkState;
        if (Array.isArray(parsed.donations)) {
          onUpdate(parsed);
        }
      } catch {
        // ignore
      }
    }
  };
  window.addEventListener('storage', onStorage);

  return () => {
    window.removeEventListener('storage', onStorage);
    try {
      channel?.close();
    } catch {
      // ignore
    }
  };
}

export async function fetchServerRelayState(): Promise<SharedNetworkState | null> {
  try {
    const res = await fetch('/api/relay-state', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<SharedNetworkState>;
    if (!Array.isArray(data.donations)) return null;
    return {
      version: typeof data.version === 'number' ? data.version : 0,
      updatedAtMs: typeof data.updatedAtMs === 'number' ? data.updatedAtMs : 0,
      donations: data.donations,
      volunteers: Array.isArray(data.volunteers) ? data.volunteers : [],
      forecasts: Array.isArray(data.forecasts) ? data.forecasts : [],
      leaderboard: Array.isArray(data.leaderboard) ? data.leaderboard : [],
    };
  } catch {
    return null;
  }
}

export async function pushServerRelayState(state: SharedNetworkState): Promise<void> {
  try {
    await fetch('/api/relay-state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        donations: state.donations,
        volunteers: state.volunteers,
        forecasts: state.forecasts,
        leaderboard: state.leaderboard,
      }),
    });
  } catch {
    // ignore offline/static host errors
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
    foodHandlingLessonDone: true,
    earnedBadgeIds: ['food-handling'],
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
      foodHandlingLessonDone:
        typeof parsed.foodHandlingLessonDone === 'boolean'
          ? parsed.foodHandlingLessonDone
          : true,
      earnedBadgeIds: Array.isArray(parsed.earnedBadgeIds)
        ? parsed.earnedBadgeIds
        : ['food-handling'],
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
    // ignore storage errors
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

export function upsertLeaderboardEntry(
  list: LeaderboardEntry[],
  entry: LeaderboardEntry
): LeaderboardEntry[] {
  const idx = list.findIndex((item) => item.userId === entry.userId);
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
