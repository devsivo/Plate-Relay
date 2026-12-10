import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BowlFood,
  Bicycle,
  Storefront,
  Ticket,
  UsersThree,
  MapPin,
  CaretDown,
  CircleNotch,
  Play,
  X,
  Trash,
  SlidersHorizontal,
  ArrowsLeftRight,
  UserCircle,
  Flame,
  Trophy,
} from '@phosphor-icons/react';
import type {
  CelebrationEvent,
  DietaryTag,
  DonorDraft,
  FoodQualityAnalysis,
  GamificationState,
  Language,
  LeaderboardEntry,
  PhotoPreset,
  RelayDonation,
  RoleTab,
  ScenarioId,
  SurplusForecast,
  VolunteerCandidate,
} from './types';
import { TRANSLATIONS } from './data/translations';
import {
  INITIAL_BADGES,
  INITIAL_VOLUNTEERS,
  SURPLUS_FORECASTS,
  createDemoScenario,
} from './data/mockData';
import {
  computeLiveClockState,
  deriveSafetyFlags,
  evaluateSafetyRules,
  formatClockTime,
  generatePlatePasses,
  generateUniquePassCode,
  getActivePlatePass,
  rankVolunteerCandidates,
} from './logic/safetyAndMatching';
import { DonorScreen } from './components/DonorScreen';
import { VolunteerScreen } from './components/VolunteerScreen';
import { HubScreen } from './components/HubScreen';
import { NeighbourScreen } from './components/NeighbourScreen';
import { CommunityScreen } from './components/CommunityScreen';
import { LeaderboardScreen } from './components/LeaderboardScreen';
import { LocationModal } from './components/LocationModal';
import { PlateRelayLogo } from './components/PlateRelayLogo';
import {
  RoleSelectorScreen,
  type OperationalRole,
} from './components/RoleSelectorScreen';
import { SettingsModal, type ThemeMode } from './components/SettingsModal';
import { AuthModal } from './components/AuthModal';
import { CelebrationToast } from './components/CelebrationToast';
import {
  getInitialSessionUser,
  type UserAccount,
} from './logic/auth';
import { LanguageProvider } from './logic/languageContext';
import { UI_COPY } from './data/translations';
import {
  STREAK_REWARDS,
  computeRewardUpdate,
  getDateKey,
  getTierProgress,
} from './logic/gamification';
import {
  checkPlacesAccessible,
  detectBrowserLocation,
  getHubCoordinates,
  getPickupCoordinates,
  hasLocationArrived,
  haversineMeters,
  resolveManualLocation,
  type ResolvedLocation,
} from './logic/location';
import {
  fetchServerRelayState,
  loadSharedNetworkState,
  loadUserProfileState,
  mergeSharedNetworkStates,
  pushServerRelayState,
  saveSharedNetworkLocal,
  saveUserProfileState,
  stripDemoVolunteers,
  subscribeSharedNetwork,
  upsertIndividualVolunteer,
  upsertLeaderboardEntry,
} from './logic/networkState';

const REAL_BACKUP_KEY = 'plate_relay_real_backup_v2';

const DEFAULT_LOCATION: ResolvedLocation = {
  areaLabel: 'Colombo 03 · Kollupitiya',
  hubName: 'Kollupitiya Community Hall',
  distanceMeters: 600,
  source: 'manual',
};

const EMPTY_DRAFT: DonorDraft = {
  donorName: '',
  title: '',
  foodCategory: 'cooked',
  donorSource: 'cafe',
  portions: 10,
  minutesSinceCooked: 15,
  keptTempControlled: false,
  dietaryTags: ['Veg'],
  photoDataUrl: undefined,
  containerSealedConfirmed: true,
  presetId: 'custom_upload',
};

interface WorkingState {
  donations: RelayDonation[];
  activeDonationId: string | null;
  volunteers: VolunteerCandidate[];
  forecasts: SurplusForecast[];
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
  earnedBadgeIds?: string[];
  leaderboard: LeaderboardEntry[];
}

function createCleanWorkingState(): WorkingState {
  return {
    donations: [],
    activeDonationId: null,
    volunteers: rankVolunteerCandidates(INITIAL_VOLUNTEERS, 'cooked'),
    forecasts: [],
    pledgedForecastIds: [],
    lastPostedDraft: null,
    neighbourDietaryPrefs: [],
    carePointsToday: 0,
    carePointsDateKey: getDateKey(),
    totalPoints: 0,
    streakDays: 0,
    lastActivityDateKey: null,
    carePointsFrozenReason: null,
    foodHandlingLessonDone: true,
    earnedBadgeIds: ['food-handling'],
    leaderboard: [],
  };
}

function buildLeaderboardEntryForUser(
  user: UserAccount,
  totalPoints: number,
  streakDays: number,
  badgesCount: number
): LeaderboardEntry {
  return {
    userId: user.id,
    displayName: user.displayName,
    isGuest: user.isGuest,
    totalPoints,
    streakDays,
    badgesCount,
    currentTierTitle: getTierProgress(totalPoints).currentTierTitle,
    updatedAtMs: Date.now(),
  };
}

function computeBadgesForState(
  donations: RelayDonation[],
  volunteers: VolunteerCandidate[],
  streakDays: number,
  carePointsFrozenReason: string | null,
  foodHandlingLessonDone: boolean,
  currentUserId?: string
): GamificationState['badges'] {
  const confirmedBatches = donations.filter(
    (d) =>
      (d.stage === 'ready_for_neighbour' || d.stage === 'collected') &&
      (!currentUserId || !d.hubUserId || d.hubUserId === currentUserId)
  );
  const hasAnyDonation = donations.some(
    (d) =>
      d.stage !== 'blocked_unsafe' &&
      (!currentUserId || !d.donorUserId || d.donorUserId === currentUserId)
  );
  const hasAnyDelivery =
    donations.some(
      (d) =>
        (!currentUserId || !d.volunteerUserId || d.volunteerUserId === currentUserId) &&
        (d.stage === 'arrived_at_hub' ||
          d.stage === 'ready_for_neighbour' ||
          d.stage === 'collected')
    ) ||
    volunteers.some(
      (v) =>
        (currentUserId ? v.userId === currentUserId : v.isUserProfile) &&
        v.legsThisWeek >= 1
    );
  const hasAnyReceive = donations.some(
    (d) =>
      (!currentUserId ||
        !d.acceptedReceiverUserId ||
        d.acceptedReceiverUserId === currentUserId) &&
      (d.receiverDecision === 'accepted_full' ||
        d.receiverDecision === 'accepted_small' ||
        d.stage === 'collected' ||
        d.neighbourStatus === 'collected' ||
        d.neighbourStatus === 'on_the_way')
  );
  const hasHubCheck = confirmedBatches.length >= 1;

  return INITIAL_BADGES.map((b) => {
    switch (b.id) {
      case 'first-donation':
        return { ...b, earned: hasAnyDonation };
      case 'first-receive':
        return { ...b, earned: hasAnyReceive };
      case 'first-delivery':
        return { ...b, earned: hasAnyDelivery };
      case 'first-hub-check':
        return { ...b, earned: hasHubCheck };
      case 'streak-day-1':
        return { ...b, earned: streakDays >= 1 };
      case 'streak-2':
        return { ...b, earned: streakDays >= 2 };
      case 'streak-3':
        return { ...b, earned: streakDays >= 3 };
      case 'streak-7':
        return { ...b, earned: streakDays >= 7 };
      case 'cold-chain':
        return { ...b, earned: confirmedBatches.length >= 3 && !carePointsFrozenReason };
      case 'food-handling':
        return { ...b, earned: foodHandlingLessonDone };
      default:
        return b;
    }
  });
}

function loadWorkingStateForUser(user: UserAccount, areaLabel = 'Colombo 03'): WorkingState {
  const shared = loadSharedNetworkState([]);
  const profile = loadUserProfileState(user);
  const volunteers = rankVolunteerCandidates(
    upsertIndividualVolunteer(stripDemoVolunteers(shared.volunteers), user, areaLabel),
    'cooked'
  );
  const entry = buildLeaderboardEntryForUser(
    user,
    profile.totalPoints,
    profile.streakDays,
    profile.earnedBadgeIds.length
  );
  const leaderboard = upsertLeaderboardEntry(shared.leaderboard, entry);

  return {
    donations: shared.donations,
    activeDonationId: profile.activeDonationId,
    volunteers,
    forecasts: shared.forecasts,
    pledgedForecastIds: profile.pledgedForecastIds,
    lastPostedDraft: profile.lastPostedDraft,
    neighbourDietaryPrefs: profile.neighbourDietaryPrefs,
    carePointsToday: profile.carePointsToday,
    carePointsDateKey: profile.carePointsDateKey,
    totalPoints: profile.totalPoints,
    streakDays: profile.streakDays,
    lastActivityDateKey: profile.lastActivityDateKey,
    carePointsFrozenReason: profile.carePointsFrozenReason,
    foodHandlingLessonDone: profile.foodHandlingLessonDone,
    earnedBadgeIds: profile.earnedBadgeIds,
    leaderboard,
  };
}

function loadSavedLocation(): ResolvedLocation | null {
  try {
    const raw = localStorage.getItem('plate_relay_location');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ResolvedLocation;
    if (parsed?.areaLabel && parsed?.hubName) return parsed;
  } catch {
    // ignore storage errors
  }
  return null;
}

export function App() {
  const [language, setLanguage] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('plate_relay_lang') as Language | null;
      return saved === 'si' || saved === 'ta' || saved === 'en' ? saved : 'en';
    } catch {
      return 'en';
    }
  });
  const [selectedUserRole, setSelectedUserRole] = useState<OperationalRole | null>(null);
  const [activeRole, setActiveRole] = useState<RoleTab>('donor');
  const [largeText, setLargeText] = useState<boolean>(() => {
    try {
      return localStorage.getItem('plate_relay_large_text') === 'true';
    } catch {
      return false;
    }
  });
  const [highContrast, setHighContrast] = useState<boolean>(() => {
    try {
      return localStorage.getItem('plate_relay_high_contrast') === 'true';
    } catch {
      return false;
    }
  });
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('plate_relay_theme_mode') as ThemeMode | null;
      return saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'system';
    } catch {
      return 'system';
    }
  });
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [lowDataMode, setLowDataMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('plate_relay_low_data') === 'true';
    } catch {
      return false;
    }
  });
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [announcement, setAnnouncement] = useState<string>('');
  const [celebration, setCelebration] = useState<CelebrationEvent | null>(null);

  // Demo mode state
  const [demoMode, setDemoMode] = useState(false);
  const [activeScenario, setActiveScenario] = useState<ScenarioId>('normal');

  // Location state
  const [userLocation, setUserLocation] = useState<ResolvedLocation>(
    () => loadSavedLocation() || DEFAULT_LOCATION
  );
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Guest / Signed-in user session (automatically creates a Guest account on check-in)
  const [currentUser, setCurrentUser] = useState<UserAccount>(() =>
    getInitialSessionUser()
  );

  // Persisted working model state scoped to current user
  const [workingState, setWorkingState] = useState<WorkingState>(() =>
    loadWorkingStateForUser(currentUser)
  );
  const [draft, setDraft] = useState<DonorDraft>(() => ({
    ...EMPTY_DRAFT,
    donorName:
      currentUser.kitchenName ||
      currentUser.displayName ||
      workingState.lastPostedDraft?.donorName ||
      '',
  }));
  const [hasPostedCurrent, setHasPostedCurrent] = useState<boolean>(false);

  const t = TRANSLATIONS[language];

  // Auto-dismiss celebration toast after 4s
  useEffect(() => {
    if (!celebration) return;
    const timer = window.setTimeout(() => setCelebration(null), 4000);
    return () => window.clearTimeout(timer);
  }, [celebration]);

  // Live clock ticker every 15s
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  // Auto-detect OS/system theme changes in real time
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    setSystemPrefersDark(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolvedDark = themeMode === 'dark' || (themeMode === 'system' && systemPrefersDark);

  // Sync root document accessibility & theme attributes (lang, dark, root font scaling, high contrast)
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.classList.toggle('dark', resolvedDark);
    document.documentElement.classList.toggle('a11y-large-text', largeText);
    document.documentElement.classList.toggle('a11y-high-contrast', highContrast);
    try {
      localStorage.setItem('plate_relay_lang', language);
      localStorage.setItem('plate_relay_theme_mode', themeMode);
      localStorage.setItem('plate_relay_large_text', String(largeText));
      localStorage.setItem('plate_relay_high_contrast', String(highContrast));
      localStorage.setItem('plate_relay_low_data', String(lowDataMode));
    } catch {
      // ignore storage errors
    }
  }, [language, themeMode, resolvedDark, largeText, highContrast, lowDataMode]);

  const [gpsError, setGpsError] = useState<string | null>(null);
  const lastRemoteSigRef = useRef<string>('');
  const networkHydratedRef = useRef<boolean>(false);
  const deletedDonationIdsRef = useRef<Set<string>>(new Set());

  // Persist individual private profile + sync shared multi-user relay network
  useEffect(() => {
    if (demoMode) return;
    saveUserProfileState(currentUser.id, {
      pledgedForecastIds: workingState.pledgedForecastIds,
      lastPostedDraft: workingState.lastPostedDraft,
      neighbourDietaryPrefs: workingState.neighbourDietaryPrefs,
      carePointsToday: workingState.carePointsToday,
      carePointsDateKey: workingState.carePointsDateKey,
      totalPoints: workingState.totalPoints,
      streakDays: workingState.streakDays,
      lastActivityDateKey: workingState.lastActivityDateKey,
      carePointsFrozenReason: workingState.carePointsFrozenReason,
      foodHandlingLessonDone: workingState.foodHandlingLessonDone,
      earnedBadgeIds: workingState.earnedBadgeIds || ['food-handling'],
      activeDonationId: workingState.activeDonationId,
    });

    // Wait until initial server/local network hydration completes so a new guest tab never overwrites existing donations/leaderboard
    if (!networkHydratedRef.current) return;

    const myEntry = buildLeaderboardEntryForUser(
      currentUser,
      workingState.totalPoints,
      workingState.streakDays,
      (workingState.earnedBadgeIds || ['food-handling']).length
    );
    const nextLeaderboard = upsertLeaderboardEntry(workingState.leaderboard, myEntry);
    const localSnapshot = loadSharedNetworkState([]);
    const localCandidate = {
      version: 1,
      updatedAtMs: Date.now(),
      donations: workingState.donations,
      volunteers: stripDemoVolunteers(workingState.volunteers),
      forecasts: workingState.forecasts,
      leaderboard: nextLeaderboard,
    };
    const mergedPayload = mergeSharedNetworkStates(
      localSnapshot,
      localCandidate,
      deletedDonationIdsRef.current
    );
    const sig = JSON.stringify({
      donations: mergedPayload.donations,
      volunteers: mergedPayload.volunteers,
      forecasts: mergedPayload.forecasts,
      leaderboard: mergedPayload.leaderboard,
    });
    if (sig !== lastRemoteSigRef.current) {
      lastRemoteSigRef.current = sig;
      saveSharedNetworkLocal(mergedPayload);
      void pushServerRelayState(
        mergedPayload,
        Array.from(deletedDonationIdsRef.current)
      );
    }
  }, [workingState, demoMode, currentUser]);

  // Listen for live multi-tab (BroadcastChannel/storage) & cross-browser (/api/relay-state) updates
  useEffect(() => {
    if (demoMode) return;
    const applyIncomingNetwork = (incoming: {
      version?: number;
      updatedAtMs?: number;
      donations: RelayDonation[];
      volunteers: VolunteerCandidate[];
      forecasts: SurplusForecast[];
      leaderboard: LeaderboardEntry[];
    }) => {
      const areaShort =
        userLocation.areaLabel.split('·').pop()?.trim() || userLocation.areaLabel;
      setWorkingState((prev) => {
        const myEntry = buildLeaderboardEntryForUser(
          currentUser,
          prev.totalPoints,
          prev.streakDays,
          (prev.earnedBadgeIds || ['food-handling']).length
        );
        const currentNetwork = {
          version: 1,
          updatedAtMs: Date.now(),
          donations: prev.donations,
          volunteers: stripDemoVolunteers(prev.volunteers),
          forecasts: prev.forecasts,
          leaderboard: upsertLeaderboardEntry(prev.leaderboard, myEntry),
        };
        const merged = mergeSharedNetworkStates(
          currentNetwork,
          {
            version: incoming.version ?? 1,
            updatedAtMs: incoming.updatedAtMs ?? Date.now(),
            donations: incoming.donations,
            volunteers: stripDemoVolunteers(incoming.volunteers),
            forecasts: incoming.forecasts,
            leaderboard: incoming.leaderboard || [],
          },
          deletedDonationIdsRef.current
        );
        const mergedVolunteers = rankVolunteerCandidates(
          upsertIndividualVolunteer(merged.volunteers, currentUser, areaShort),
          'cooked'
        );
        const mergedLeaderboard = upsertLeaderboardEntry(merged.leaderboard, myEntry);
        const nextActiveId =
          prev.activeDonationId && merged.donations.some((d) => d.id === prev.activeDonationId)
            ? prev.activeDonationId
            : merged.donations[0]?.id || null;

        const sig = JSON.stringify({
          donations: merged.donations,
          volunteers: mergedVolunteers,
          forecasts: merged.forecasts,
          leaderboard: mergedLeaderboard,
        });
        lastRemoteSigRef.current = sig;

        return {
          ...prev,
          donations: merged.donations,
          activeDonationId: nextActiveId,
          volunteers: mergedVolunteers,
          forecasts: merged.forecasts,
          leaderboard: mergedLeaderboard,
        };
      });
    };

    const unsub = subscribeSharedNetwork((s) => applyIncomingNetwork(s));
    void fetchServerRelayState().then((s) => {
      if (s) {
        applyIncomingNetwork(s);
      }
      networkHydratedRef.current = true;
    });
    const poll = window.setInterval(() => {
      void fetchServerRelayState().then((s) => {
        if (s) applyIncomingNetwork(s);
      });
    }, 2000);

    return () => {
      unsub();
      window.clearInterval(poll);
    };
  }, [demoMode, currentUser, userLocation.areaLabel]);

  const handleAuthSuccess = (nextUser: UserAccount, message: string) => {
    const areaShort =
      userLocation.areaLabel.split('·').pop()?.trim() || userLocation.areaLabel;
    networkHydratedRef.current = false;
    setCurrentUser(nextUser);
    setAuthModalOpen(false);
    setAnnouncement(message);
    setHasPostedCurrent(false);

    const nextState = loadWorkingStateForUser(nextUser, areaShort);
    setWorkingState(nextState);
    setDraft((prev) => ({
      ...prev,
      donorName: nextUser.kitchenName || nextUser.displayName,
    }));

    void fetchServerRelayState().then(() => {
      networkHydratedRef.current = true;
    });

    if (nextUser.preferredRole && !selectedUserRole) {
      setSelectedUserRole(nextUser.preferredRole);
      setActiveRole(nextUser.preferredRole);
    }
  };

  const applyLocation = (loc: ResolvedLocation) => {
    setUserLocation(loc);
    setLocationError(null);
    setLocationModalOpen(false);
    try {
      localStorage.setItem('plate_relay_location', JSON.stringify(loc));
    } catch {
      // ignore storage errors
    }
  };

  const handleAutoDetectLocation = async (openPromptOnFail = true) => {
    setDetectingLocation(true);
    setLocationError(null);
    try {
      const detected = await detectBrowserLocation(lowDataMode);
      applyLocation(detected);
    } catch {
      setLocationError(
        'Could not get GPS automatically. Enter your area below or choose one.'
      );
      if (openPromptOnFail) {
        setLocationModalOpen(true);
      }
    } finally {
      setDetectingLocation(false);
    }
  };

  const handleSelectManualLocation = (input: string) => {
    const resolved = resolveManualLocation(input);
    applyLocation(resolved);
  };

  useEffect(() => {
    const saved = loadSavedLocation();
    if (saved) {
      applyLocation(saved);
      return;
    }
    void handleAutoDetectLocation(false);
    // Run once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live-computed active donation with real wall-clock countdown
  const liveDonations = useMemo(() => {
    return workingState.donations.map((d) => {
      const locked = d.stage === 'blocked_unsafe' || d.stage === 'hub_rejected';
      const live = computeLiveClockState(d.safeUntilMs, nowMs, locked);
      return {
        ...d,
        minutesRemaining: live.minutesRemaining,
        clockState: live.clockState,
      };
    });
  }, [workingState.donations, nowMs]);

  const activeDonation = useMemo(() => {
    if (liveDonations.length === 0) return null;
    return (
      liveDonations.find((d) => d.id === workingState.activeDonationId) ||
      liveDonations[0]
    );
  }, [liveDonations, workingState.activeDonationId]);

  const shortArea =
    userLocation.areaLabel.split('·').pop()?.trim() || userLocation.areaLabel;

  const assignedVolunteerForActive = useMemo(() => {
    if (!activeDonation?.assignedVolunteerId) return null;
    return (
      workingState.volunteers.find((v) => v.id === activeDonation.assignedVolunteerId) || null
    );
  }, [activeDonation, workingState.volunteers]);

  // Auto-advance "searching_matches" into "awaiting_hub_allocation" (Hub allocates own portions before notifying outsiders)
  useEffect(() => {
    const searchingBatches = workingState.donations.filter(
      (d) => d.stage === 'searching_matches'
    );
    if (searchingBatches.length === 0) return;

    const timer = window.setTimeout(() => {
      setWorkingState((prev) => ({
        ...prev,
        donations: prev.donations.map((d) => {
          if (d.stage !== 'searching_matches') return d;
          const hubReady = d.hubAccepted === true;
          const receiverAlreadyAccepted = d.receiverDecision && d.receiverDecision !== 'pending';
          const nextStage = !hubReady
            ? 'awaiting_hub_allocation'
            : receiverAlreadyAccepted
            ? d.assignedVolunteerId
              ? 'offered_to_volunteer'
              : 'escalated_to_hub'
            : 'awaiting_receiver';
          return {
            ...d,
            stage: nextStage,
          };
        }),
      }));
    }, 1100);

    return () => window.clearTimeout(timer);
  }, [workingState.donations]);

  // Live route telemetry progression while volunteer is in transit (unless real device GPS is active)
  useEffect(() => {
    const leg1Active = Boolean(
      activeDonation &&
        activeDonation.stage === 'picked_up' &&
        activeDonation.liveTracking?.active &&
        !activeDonation.liveTracking.usingRealGps &&
        activeDonation.deliveryPhase !== 'pickup_check'
    );
    const leg2Active = Boolean(
      activeDonation &&
        activeDonation.outsiderDeliveryStatus === 'picked_up' &&
        activeDonation.outsiderDeliveryTracking?.active
    );

    if (!activeDonation || (!leg1Active && !leg2Active)) {
      return;
    }

    const hubCoords = getHubCoordinates(activeDonation.hubName);
    const pickupCoords = getPickupCoordinates(activeDonation.donorName, activeDonation.hubName);
    const outsiderFallbackCoords = getPickupCoordinates(
      `outsider-${activeDonation.acceptedReceiverUserId || currentUser.id}`,
      activeDonation.hubName
    );
    const isToPickup = activeDonation.deliveryPhase === 'to_pickup';

    const interval = window.setInterval(() => {
      const now = Date.now();
      setWorkingState((prev) => ({
        ...prev,
        donations: prev.donations.map((d) => {
          if (d.id !== activeDonation.id) return d;

          let nextLiveTracking = d.liveTracking;
          if (
            d.stage === 'picked_up' &&
            d.liveTracking?.active &&
            !d.liveTracking.usingRealGps &&
            d.deliveryPhase !== 'pickup_check'
          ) {
            const targetLat = isToPickup
              ? d.liveTracking.pickupLat ?? pickupCoords.lat
              : d.liveTracking.dropoffLat ?? hubCoords.lat;
            const targetLng = isToPickup
              ? d.liveTracking.pickupLng ?? pickupCoords.lng
              : d.liveTracking.dropoffLng ?? hubCoords.lng;
            const legTotalKm = isToPickup
              ? Number(Math.max(0.5, d.legDistanceKm * 0.45).toFixed(2))
              : d.legDistanceKm;
            const legTotalEta = isToPickup
              ? Math.max(2, Math.round(d.legEtaMinutes * 0.4))
              : d.legEtaMinutes;

            const nextPct = Math.min(100, d.liveTracking.progressPct + 12);
            const arrived = nextPct >= 100;
            const ratioRemaining = arrived ? 0 : Math.max(0.05, (100 - nextPct) / 100);
            const nextLat = arrived
              ? targetLat
              : d.liveTracking.lat + (targetLat - d.liveTracking.lat) * 0.28;
            const nextLng = arrived
              ? targetLng
              : d.liveTracking.lng + (targetLng - d.liveTracking.lng) * 0.28;
            const nextDist = arrived ? 0 : Number((legTotalKm * ratioRemaining).toFixed(2));
            const nextEta = arrived ? 0 : Math.max(1, Math.ceil(legTotalEta * ratioRemaining));
            const locationLabel = arrived
              ? isToPickup
                ? `Arrived at pickup (${d.donorName})`
                : `Arrived at ${d.hubName}`
              : isToPickup
              ? `Driving to pickup · ${d.donorName}`
              : nextPct < 35
              ? `Departed ${d.donorName}`
              : nextPct < 75
              ? `Driving via ${d.donorArea}`
              : `Approaching ${d.hubName}`;

            nextLiveTracking = {
              ...d.liveTracking,
              lat: nextLat,
              lng: nextLng,
              locationLabel,
              progressPct: nextPct,
              etaMinutes: nextEta,
              distanceRemainingKm: nextDist,
              lastUpdatedLabel: formatClockTime(now),
              lastUpdatedMs: now,
            };
          }

          let nextOutsiderTracking = d.outsiderDeliveryTracking;
          if (d.outsiderDeliveryStatus === 'picked_up' && d.outsiderDeliveryTracking?.active) {
            const destLat =
              d.outsiderDeliveryTracking.dropoffLat ??
              d.outsiderDeliveryLat ??
              outsiderFallbackCoords.lat;
            const destLng =
              d.outsiderDeliveryTracking.dropoffLng ??
              d.outsiderDeliveryLng ??
              outsiderFallbackCoords.lng;
            const totalKm = Math.max(0.8, d.legDistanceKm);
            const totalEta = Math.max(4, Math.round(d.legEtaMinutes * 0.8));

            const nextPct = Math.min(100, d.outsiderDeliveryTracking.progressPct + 14);
            const arrived = nextPct >= 100;
            const ratioRemaining = arrived ? 0 : Math.max(0.05, (100 - nextPct) / 100);
            const nextLat = arrived
              ? destLat
              : d.outsiderDeliveryTracking.lat +
                (destLat - d.outsiderDeliveryTracking.lat) * 0.3;
            const nextLng = arrived
              ? destLng
              : d.outsiderDeliveryTracking.lng +
                (destLng - d.outsiderDeliveryTracking.lng) * 0.3;
            const nextDist = arrived ? 0 : Number((totalKm * ratioRemaining).toFixed(2));
            const nextEta = arrived ? 0 : Math.max(1, Math.ceil(totalEta * ratioRemaining));
            const areaLabel = d.outsiderDeliveryArea || 'Outsider drop-off';

            nextOutsiderTracking = {
              ...d.outsiderDeliveryTracking,
              lat: nextLat,
              lng: nextLng,
              locationLabel: arrived
                ? `Arrived near ${areaLabel}`
                : nextPct < 40
                ? `Left ${d.hubName} · En route to outsider`
                : `Approaching ${areaLabel}`,
              progressPct: nextPct,
              etaMinutes: nextEta,
              distanceRemainingKm: nextDist,
              lastUpdatedLabel: formatClockTime(now),
              lastUpdatedMs: now,
            };
          }

          return {
            ...d,
            liveTracking: nextLiveTracking,
            outsiderDeliveryTracking: nextOutsiderTracking,
          };
        }),
      }));
    }, 2500);

    return () => window.clearInterval(interval);
  }, [
    activeDonation?.id,
    activeDonation?.stage,
    activeDonation?.deliveryPhase,
    activeDonation?.donorName,
    activeDonation?.hubName,
    activeDonation?.liveTracking?.active,
    activeDonation?.liveTracking?.usingRealGps,
    activeDonation?.outsiderDeliveryStatus,
    activeDonation?.outsiderDeliveryTracking?.active,
    currentUser.id,
  ]);

  // Real device GPS watcher when volunteer enables "Share Live GPS"
  useEffect(() => {
    if (
      !activeDonation ||
      activeDonation.stage !== 'picked_up' ||
      !activeDonation.liveTracking?.usingRealGps
    ) {
      return;
    }
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGpsError('Geolocation is not supported on this browser.');
      return;
    }

    const hubCoords = getHubCoordinates(activeDonation.hubName);
    const pickupCoords = getPickupCoordinates(activeDonation.donorName, activeDonation.hubName);
    const isToPickup = activeDonation.deliveryPhase === 'to_pickup';
    const targetCoords = isToPickup ? pickupCoords : hubCoords;
    const targetName = isToPickup ? activeDonation.donorName : activeDonation.hubName;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsError(null);
        const now = Date.now();
        const { latitude, longitude } = pos.coords;
        const metersToTarget = haversineMeters(
          latitude,
          longitude,
          targetCoords.lat,
          targetCoords.lng
        );
        const distKm = Number((metersToTarget / 1000).toFixed(2));
        const etaMin = metersToTarget <= 150 ? 0 : Math.max(1, Math.ceil((distKm / 18) * 60));
        const totalMeters = Math.max(400, activeDonation.legDistanceKm * 1000);
        const progressPct =
          metersToTarget <= 150
            ? 100
            : Math.min(94, Math.max(10, Math.round((1 - metersToTarget / totalMeters) * 100)));

        setWorkingState((prev) => ({
          ...prev,
          donations: prev.donations.map((d) =>
            d.id === activeDonation.id && d.liveTracking
              ? {
                  ...d,
                  liveTracking: {
                    ...d.liveTracking,
                    lat: latitude,
                    lng: longitude,
                    locationLabel: `Live GPS · ${distKm} km from ${targetName}`,
                    progressPct,
                    etaMinutes: etaMin,
                    distanceRemainingKm: distKm,
                    lastUpdatedLabel: formatClockTime(now),
                    lastUpdatedMs: now,
                  },
                }
              : d
          ),
        }));
      },
      () => {
        setGpsError('Could not read live GPS — continuing with route estimate.');
        setWorkingState((prev) => ({
          ...prev,
          donations: prev.donations.map((d) =>
            d.id === activeDonation.id && d.liveTracking
              ? { ...d, liveTracking: { ...d.liveTracking, usingRealGps: false } }
              : d
          ),
        }));
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [
    activeDonation?.id,
    activeDonation?.stage,
    activeDonation?.hubName,
    activeDonation?.legDistanceKm,
    activeDonation?.liveTracking?.usingRealGps,
  ]);

  // Clear post-checkout tracker on Food Provider view once food is delivered
  useEffect(() => {
    if (
      hasPostedCurrent &&
      activeDonation &&
      (activeDonation.stage === 'arrived_at_hub' ||
        activeDonation.stage === 'ready_for_neighbour' ||
        activeDonation.stage === 'collected')
    ) {
      setHasPostedCurrent(false);
      setDraft((prev) => ({
        ...EMPTY_DRAFT,
        donorName: prev.donorName,
        donorSource: prev.donorSource,
      }));
    }
  }, [hasPostedCurrent, activeDonation?.id, activeDonation?.stage]);

  // Dynamically computed community & gamification metrics from actual batches
  const gamification: GamificationState = useMemo(() => {
    const confirmedBatches = liveDonations.filter(
      (d) => d.stage === 'ready_for_neighbour' || d.stage === 'collected'
    );
    const confirmedPlates = confirmedBatches.reduce((sum, d) => sum + d.portionsConfirmed, 0);
    const uniqueHubs = new Set(confirmedBatches.map((d) => d.hubName)).size;
    const totalLegsCompleted = workingState.volunteers.reduce(
      (sum, v) => sum + (v.isUserProfile ? v.legsThisWeek : 0),
      0
    );
    const verifiedHours = Number((confirmedBatches.length * 0.5 + totalLegsCompleted * 0.25).toFixed(1));

    const badges = computeBadgesForState(
      liveDonations,
      workingState.volunteers,
      workingState.streakDays,
      workingState.carePointsFrozenReason,
      workingState.foodHandlingLessonDone,
      demoMode ? undefined : currentUser.id
    );

    const tier = getTierProgress(workingState.totalPoints);
    const streakRewards = STREAK_REWARDS.map((sr) => ({
      ...sr,
      unlocked: workingState.streakDays >= sr.days,
    }));

    return {
      carePointsToday: workingState.carePointsToday,
      dailyPointsCap: 100,
      totalPoints: workingState.totalPoints,
      streakDays: workingState.streakDays,
      currentTierTitle: tier.currentTierTitle,
      nextTierTitle: tier.nextTierTitle,
      pointsToNextTier: tier.pointsToNextTier,
      tierProgressPct: tier.tierProgressPct,
      carePointsFrozenReason: workingState.carePointsFrozenReason,
      verifiedHours,
      foodHandlingLessonDone: workingState.foodHandlingLessonDone,
      neighbourhoodMissionTitle: `Zero-Waste Relay · ${shortArea}`,
      neighbourhoodGoalPlates: 40,
      neighbourhoodConfirmedPlates: confirmedPlates,
      hubsServedThisWeek: uniqueHubs,
      streakRewards,
      badges,
    };
  }, [liveDonations, workingState, shortArea]);

  const triggerReward = (
    basePoints: number,
    actionTitle: string,
    actionSubtitle: string,
    stateOverride?: Partial<WorkingState>
  ) => {
    setWorkingState((prev) => {
      const merged = stateOverride ? { ...prev, ...stateOverride } : prev;
      const previouslyEarned = new Set(merged.earnedBadgeIds || ['food-handling']);
      const preStreakEstimate =
        merged.lastActivityDateKey === getDateKey()
          ? Math.max(1, merged.streakDays)
          : merged.streakDays + 1;
      const evaluatedPreBadges = computeBadgesForState(
        merged.donations,
        merged.volunteers,
        preStreakEstimate,
        merged.carePointsFrozenReason,
        merged.foodHandlingLessonDone,
        demoMode ? undefined : currentUser.id
      );
      const newlyUnlockedScenarioBadge = evaluatedPreBadges.find(
        (b) => b.earned && !previouslyEarned.has(b.id) && b.category === 'scenario'
      );

      const reward = computeRewardUpdate({
        basePoints,
        actionTitle,
        actionSubtitle,
        currentTotalPoints: merged.totalPoints,
        carePointsToday: merged.carePointsToday,
        carePointsDateKey: merged.carePointsDateKey,
        carePointsFrozenReason: merged.carePointsFrozenReason,
        streakDays: merged.streakDays,
        lastActivityDateKey: merged.lastActivityDateKey,
        newlyUnlockedBadge: newlyUnlockedScenarioBadge?.name,
      });

      const finalBadges = computeBadgesForState(
        merged.donations,
        merged.volunteers,
        reward.streakDays,
        merged.carePointsFrozenReason,
        merged.foodHandlingLessonDone,
        demoMode ? undefined : currentUser.id
      );
      const nextEarnedIds = Array.from(
        new Set([
          ...previouslyEarned,
          ...finalBadges.filter((b) => b.earned).map((b) => b.id),
        ])
      );
      const updatedLeaderboard = upsertLeaderboardEntry(
        merged.leaderboard,
        buildLeaderboardEntryForUser(
          currentUser,
          reward.totalPoints,
          reward.streakDays,
          nextEarnedIds.length
        )
      );

      setCelebration(reward.celebration);
      return {
        ...merged,
        totalPoints: reward.totalPoints,
        carePointsToday: reward.carePointsToday,
        carePointsDateKey: reward.carePointsDateKey,
        streakDays: reward.streakDays,
        lastActivityDateKey: reward.lastActivityDateKey,
        earnedBadgeIds: nextEarnedIds,
        leaderboard: updatedLeaderboard,
      };
    });
  };

  const appendLog = (
    current: RelayDonation['handoverLog'],
    actorRole: RelayDonation['handoverLog'][number]['actorRole'],
    actorName: string,
    action: string,
    detail: string,
    timestamp = formatClockTime(Date.now())
  ) => [
    ...current,
    {
      id: `log-${current.length + 1}-${Date.now()}`,
      timestamp,
      actorRole,
      actorName,
      action,
      detail,
    },
  ];

  // Demo Mode controls
  const loadDemoScenario = (scenarioId: ScenarioId) => {
    const result = createDemoScenario(scenarioId, userLocation, Date.now());
    setActiveScenario(scenarioId);
    setLowDataMode(result.lowDataMode);
    setWorkingState((prev) => ({
      ...prev,
      donations: [result.donation],
      activeDonationId: result.donation.id,
      volunteers: result.volunteers,
      forecasts: SURPLUS_FORECASTS,
      carePointsToday: result.carePointsToday,
      carePointsFrozenReason: result.carePointsFrozenReason,
    }));
    setActiveRole(result.recommendedRole);
    setHasPostedCurrent(false);
  };

  const handleEnterDemo = () => {
    if (demoMode) {
      handleExitDemo();
      return;
    }
    try {
      localStorage.setItem(REAL_BACKUP_KEY, JSON.stringify(workingState));
    } catch {
      // ignore storage errors
    }
    setDemoMode(true);
    loadDemoScenario('normal');
    setAnnouncement('Entered Demo mode with sample scenario.');
  };

  const handleExitDemo = () => {
    setDemoMode(false);
    setLowDataMode(false);
    setAnnouncement('Exited Demo mode. Restored working model.');
    try {
      const backupRaw = localStorage.getItem(REAL_BACKUP_KEY);
      if (backupRaw) {
        const restored = JSON.parse(backupRaw) as WorkingState;
        setWorkingState(restored);
        localStorage.removeItem(REAL_BACKUP_KEY);
      } else {
        setWorkingState(loadWorkingStateForUser(currentUser));
      }
    } catch {
      setWorkingState(createCleanWorkingState());
    }
    setActiveRole(selectedUserRole || 'donor');
  };

  // Donor Actions
  const handleUpdateDraft = (patch: Partial<DonorDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
    setHasPostedCurrent(false);
  };

  const handleSelectPreset = (preset: PhotoPreset) => {
    setDraft({
      donorName: preset.donorName,
      title: preset.title,
      foodCategory: preset.foodCategory,
      donorSource: preset.donorSource,
      portions: preset.portions,
      minutesSinceCooked: preset.minutesSinceCooked,
      keptTempControlled: preset.keptTempControlled,
      dietaryTags: preset.dietaryTags,
      photoDataUrl: undefined,
      containerSealedConfirmed: !preset.aiFlags.some((f) => f.code === 'open_lid'),
      presetId: preset.id,
    });
    setHasPostedCurrent(false);
  };

  const handleRepeatLastPost = () => {
    if (!workingState.lastPostedDraft) return;
    setDraft({
      ...workingState.lastPostedDraft,
      minutesSinceCooked: 10,
    });
    setHasPostedCurrent(false);
  };

  const handleToggleDietaryTag = (tag: DietaryTag) => {
    setDraft((prev) => {
      const exists = prev.dietaryTags.includes(tag);
      let next = exists
        ? prev.dietaryTags.filter((item) => item !== tag)
        : [...prev.dietaryTags, tag];
      if (!exists && tag === 'Veg') {
        next = next.filter((item) => item !== 'Non-Veg');
      } else if (!exists && tag === 'Non-Veg') {
        next = next.filter((item) => item !== 'Veg');
      }
      return { ...prev, dietaryTags: next };
    });
  };

  const handleSubmitPost = () => {
    const now = Date.now();
    const baseFlags = deriveSafetyFlags({
      title: draft.title,
      containerSealedConfirmed: draft.containerSealedConfirmed,
    });
    const flags = draft.aiAnalysis
      ? [
          ...draft.aiAnalysis.flags.filter((f) => f.code !== 'open_lid'),
          ...baseFlags,
        ]
      : baseFlags;

    const safety = evaluateSafetyRules({
      foodCategory: draft.foodCategory,
      donorSource: draft.donorSource,
      minutesSinceCooked: draft.minutesSinceCooked,
      keptTempControlled: draft.keptTempControlled,
      aiFlags: flags,
      aiSafeMinutesCap: draft.aiAnalysis?.aiSafeMinutes,
    });

    const resetVolunteers = rankVolunteerCandidates(
      workingState.volunteers.map((v) => ({
        ...v,
        area: v.isUserProfile ? shortArea : v.area,
        acceptedThisSession: 'pending',
      })),
      draft.foodCategory
    );
    const firstEligible = resetVolunteers.find((v) => v.eligible) || null;

    const cookedAtMs = now - draft.minutesSinceCooked * 60000;
    const safeUntilMs = now + safety.minutesRemaining * 60000;
    const deliverByMs = now + Math.min(safety.minutesRemaining, 45) * 60000;
    const cookedAtLabel = formatClockTime(cookedAtMs);
    const safeUntilLabel = formatClockTime(safeUntilMs);
    const batchId = `PR-${new Date(now).toISOString().slice(0, 10).replace(/-/g, '')}-${String(
      workingState.donations.length + 1
    ).padStart(2, '0')}`;

    const matchedDietary = draft.dietaryTags.length ? draft.dietaryTags : (['Veg'] as DietaryTag[]);
    const receiverAlias = `Neighbour #N-${11 + workingState.donations.length}`;
    const receiverDistance = Math.max(250, Math.round(userLocation.distanceMeters * 0.75));
    const nowTimeLabel = formatClockTime(now);

    const newDonation: RelayDonation = {
      id: batchId,
      createdAtMs: now,
      cookedAtMs,
      safeUntilMs,
      donorName: draft.donorName.trim(),
      donorArea: shortArea,
      donorSource: draft.donorSource,
      hubName: userLocation.hubName,
      hubArea: shortArea,
      hubDistanceMeters: userLocation.distanceMeters,
      title: draft.title.trim(),
      foodCategory: draft.foodCategory,
      portionsPosted: draft.portions,
      portionsConfirmed: draft.portions,
      portionsHandedOut: 0,
      cookedAtLabel,
      safeUntilLabel,
      minutesRemaining: safety.minutesRemaining,
      clockState: safety.clockState,
      keptTempControlled: draft.keptTempControlled,
      dietaryTags: matchedDietary,
      photoPresetId: draft.presetId,
      photoDataUrl: draft.photoDataUrl,
      aiAnalysis: draft.aiAnalysis,
      aiSummary: draft.aiAnalysis?.summary || safety.ruleExplanation,
      aiConfidence: draft.aiAnalysis?.confidence ?? 1,
      aiFlags: safety.detectedFlags,
      stage: safety.isBlocked ? 'blocked_unsafe' : 'searching_matches',
      legNumber: 1,
      totalLegs: 1,
      legEtaMinutes: firstEligible ? firstEligible.etaMinutes : 15,
      legDistanceKm: firstEligible ? firstEligible.distanceKm : 2.0,
      deliverByLabel: formatClockTime(deliverByMs),
      assignedVolunteerId: firstEligible ? firstEligible.id : null,
      declinedVolunteerIds: [],
      hubAccepted: false,
      hubOwnPortions: 0,
      outsiderPortionsAvailable: 0,
      volunteerAccepted: false,
      donorUserId: demoMode ? undefined : currentUser.id,
      receiverDecision: 'pending',
      requestedPortions: 0,
      receiverNotification: undefined,
      matchedReceiver: safety.isBlocked
        ? undefined
        : {
            alias: receiverAlias,
            area: shortArea,
            distanceFromHubMeters: receiverDistance,
            matchedDietaryTags: matchedDietary,
            channel: lowDataMode ? 'Basic Phone SMS' : 'App + SMS',
            matchedAtLabel: nowTimeLabel,
          },
      volunteerMessages: [],
      pickupChecklist: {
        containerSealed: false,
        looksSmellsNormal: false,
        withinClock: false,
      },
      hubChecklist: {
        sealedIntact: false,
        looksSmellsNormal: false,
        clockGreenOrAcceptable: false,
      },
      rejectionReason: safety.blockReason,
      platePassCode: '0000',
      platePasses: [],
      collectWindowLabel: `${formatClockTime(now + 20 * 60000)} to ${safeUntilLabel}`,
      neighbourStatus: 'waiting',
      neighbourCodeAlias: safety.isBlocked ? 'Blocked' : receiverAlias,
      smsReplyHistory: [],
      handoverLog: [
        {
          id: `log-post-1-${now}`,
          timestamp: nowTimeLabel,
          actorRole: 'Donor',
          actorName: draft.donorName.trim(),
          action: 'Surplus posted',
          detail: `${draft.portions} portions (${draft.title.trim()}).`,
        },
        {
          id: `log-post-2-${now}`,
          timestamp: nowTimeLabel,
          actorRole: 'System Rule',
          actorName: 'Safe-Until Clock',
          action: safety.isBlocked
            ? 'Blocked by safety rule'
            : `Clock ${safety.clockState} · OK until ${safeUntilLabel}`,
          detail: safety.isBlocked
            ? safety.blockReason || 'Blocked'
            : `Sent to ${userLocation.hubName} to check in portions needed before notifying outsiders.`,
        },
      ],
    };

    if (!safety.isBlocked) {
      triggerReward(
        10,
        'Food shared!',
        `Posted ${draft.portions} safe meals. ${userLocation.hubName} will allocate portions for outsiders next.`,
        {
          donations: [newDonation, ...workingState.donations],
          activeDonationId: newDonation.id,
          volunteers: resetVolunteers,
          lastPostedDraft: { ...draft },
        }
      );
    } else {
      setWorkingState((prev) => ({
        ...prev,
        donations: [newDonation, ...prev.donations],
        activeDonationId: newDonation.id,
        volunteers: resetVolunteers,
        lastPostedDraft: { ...draft },
      }));
    }
    setHasPostedCurrent(true);
    setAnnouncement(
      safety.isBlocked
        ? `Batch blocked by safety rule: ${safety.blockReason}`
        : `Food posted. Hub will check in how many meals are needed for Hub use, then outsiders will be notified.`
    );
  };

  // Helper to update the active donation in state
  const updateActiveDonation = (updater: (current: RelayDonation) => RelayDonation) => {
    if (!activeDonation) return;
    setWorkingState((prev) => ({
      ...prev,
      donations: prev.donations.map((d) => (d.id === activeDonation.id ? updater(d) : d)),
    }));
  };

  const handleVerifyPickupWithAi = (result: {
    photoDataUrl: string;
    analysis: FoodQualityAnalysis;
    sealedOk: boolean;
    looksOk: boolean;
    withinClockOk: boolean;
  }) => {
    if (!activeDonation) return;
    const vol = workingState.volunteers.find((v) => v.id === activeDonation.assignedVolunteerId);
    updateActiveDonation((d) => ({
      ...d,
      pickupPhotoDataUrl: result.photoDataUrl,
      pickupAiAnalysis: result.analysis,
      dietaryTags:
        result.analysis.isFood && result.analysis.suggestedDietaryTags.length > 0
          ? result.analysis.suggestedDietaryTags
          : d.dietaryTags,
      pickupChecklist: {
        containerSealed: result.sealedOk,
        looksSmellsNormal: result.looksOk,
        withinClock: result.withinClockOk,
      },
      handoverLog: appendLog(
        d.handoverLog,
        'Volunteer',
        vol ? vol.name : 'Volunteer',
        `AI pickup check: ${result.analysis.qualityGrade}`,
        `Quality ${result.analysis.qualityScore}/100 · ${result.analysis.summary}`
      ),
    }));
    setAnnouncement(
      `Volunteer AI pickup check: ${result.analysis.qualityGrade}, quality ${result.analysis.qualityScore} out of 100.`
    );
  };

  const handleVerifyHubWithAi = (result: {
    photoDataUrl: string;
    analysis: FoodQualityAnalysis;
    sealedOk: boolean;
    looksOk: boolean;
    withinClockOk: boolean;
  }) => {
    if (!activeDonation) return;
    updateActiveDonation((d) => ({
      ...d,
      hubPhotoDataUrl: result.photoDataUrl,
      hubAiAnalysis: result.analysis,
      dietaryTags:
        result.analysis.isFood && result.analysis.suggestedDietaryTags.length > 0
          ? result.analysis.suggestedDietaryTags
          : d.dietaryTags,
      hubChecklist: {
        sealedIntact: result.sealedOk,
        looksSmellsNormal: result.looksOk,
        clockGreenOrAcceptable: result.withinClockOk,
      },
      handoverLog: appendLog(
        d.handoverLog,
        'Hub Steward',
        d.hubName,
        `AI arrival check: ${result.analysis.qualityGrade}`,
        `Quality ${result.analysis.qualityScore}/100 · ${result.analysis.summary}`
      ),
    }));
    setAnnouncement(
      `Hub AI arrival check: ${result.analysis.qualityGrade}, quality ${result.analysis.qualityScore} out of 100.`
    );
  };

  // Volunteer Actions
  const handleTogglePickupChecklist = (key: keyof RelayDonation['pickupChecklist']) => {
    updateActiveDonation((d) => ({
      ...d,
      pickupChecklist: {
        ...d.pickupChecklist,
        [key]: !d.pickupChecklist[key],
      },
    }));
  };

  const handleReceiverAcceptPortion = (
    decision: 'accepted_full' | 'accepted_small',
    customSmallPortions?: number
  ) => {
    if (!activeDonation) return;
    if (activeDonation.hubAccepted === false) {
      setAnnouncement('Please wait for the Hub to finish checking in its own portions first.');
      return;
    }
    const maxOutsiderPool = Math.max(
      1,
      activeDonation.outsiderPortionsAvailable ?? activeDonation.portionsPosted
    );
    const existingClaims = activeDonation.receiverClaims || [];
    const claimedByOthers = existingClaims
      .filter((c) => c.userId !== currentUser.id)
      .reduce((sum, c) => sum + c.portions, 0);
    const remainingAvailable = Math.max(0, maxOutsiderPool - claimedByOthers);
    if (remainingAvailable <= 0) {
      setAnnouncement('All outsider meals in this batch have already been claimed by neighbours.');
      return;
    }

    const now = Date.now();
    const nowLabel = formatClockTime(now);
    const chosenPortions =
      decision === 'accepted_full'
        ? remainingAvailable
        : Math.max(
            1,
            Math.min(
              remainingAvailable,
              customSmallPortions ?? Math.max(1, Math.floor(remainingAvailable / 2))
            )
          );

    const existingOwnClaim = existingClaims.find((c) => c.userId === currentUser.id);
    const existingCodes = new Set(
      workingState.donations.flatMap((d) => [
        ...d.platePasses.map((p) => p.code),
        ...(d.receiverClaims || []).map((c) => c.passCode),
      ])
    );
    const myPassCode = existingOwnClaim?.passCode || generateUniquePassCode(existingCodes);
    const newClaim = {
      userId: currentUser.id,
      userName: currentUser.displayName,
      decision,
      portions: chosenPortions,
      passCode: myPassCode,
      claimedAtMs: now,
    };
    const nextClaims = [
      ...existingClaims.filter((c) => c.userId !== currentUser.id),
      newClaim,
    ];
    const totalRequested = nextClaims.reduce((sum, c) => sum + c.portions, 0);

    const ranked = rankVolunteerCandidates(
      workingState.volunteers,
      activeDonation.foodCategory,
      activeDonation.declinedVolunteerIds
    );
    const firstEligible =
      ranked.find(
        (v) =>
          v.eligible &&
          (demoMode ||
            checkPlacesAccessible(
              { areaLabel: v.area },
              { hubName: activeDonation.hubName, areaLabel: activeDonation.donorArea }
            ).accessible)
      ) || null;
    const needsVolunteerDispatch =
      !activeDonation.volunteerMessages?.length &&
      (activeDonation.stage === 'awaiting_receiver' ||
        activeDonation.stage === 'awaiting_hub_allocation' ||
        activeDonation.stage === 'searching_matches');
    const newVolMessage = needsVolunteerDispatch
      ? {
          id: `msg-${now}`,
          volunteerId: firstEligible?.id || 'vol-open',
          volunteerName: firstEligible?.name || 'Nearby Volunteers',
          timestamp: nowLabel,
          title: `Ride request: ${activeDonation.portionsPosted} portions from ${activeDonation.donorName}`,
          body: `${activeDonation.title} (${activeDonation.dietaryTags.join(', ')}). Deliver to ${
            activeDonation.hubName
          }${firstEligible ? ` (${firstEligible.etaMinutes} min · ${firstEligible.distanceKm} km)` : ''}. Safe until ${
            activeDonation.safeUntilLabel
          }.`,
          read: false,
        }
      : null;

    setWorkingState((prev) => ({
      ...prev,
      volunteers: needsVolunteerDispatch ? ranked : prev.volunteers,
      donations: prev.donations.map((d) =>
        d.id === activeDonation.id
          ? {
              ...d,
              receiverDecision: decision,
              requestedPortions: totalRequested,
              portionsConfirmed: Math.max(d.hubOwnPortions ?? 0, d.outsiderPortionsAvailable ?? d.portionsPosted),
              acceptedReceiverUserId: demoMode ? undefined : currentUser.id,
              receiverClaims: nextClaims,
              platePasses: [
                ...d.platePasses.filter((p) => p.userId !== currentUser.id && p.code !== myPassCode),
                {
                  code: myPassCode,
                  portions: chosenPortions,
                  status: 'active' as const,
                  neighbourAlias: currentUser.displayName,
                  userId: currentUser.id,
                  issuedAtMs: now,
                },
              ],
              platePassCode: d.platePassCode === '0000' ? myPassCode : d.platePassCode,
              matchedReceiver: d.matchedReceiver
                ? { ...d.matchedReceiver, alias: currentUser.displayName }
                : undefined,
              receiverNotification: d.receiverNotification
                ? { ...d.receiverNotification, read: true }
                : undefined,
              assignedVolunteerId:
                needsVolunteerDispatch && firstEligible ? firstEligible.id : d.assignedVolunteerId,
              legEtaMinutes:
                needsVolunteerDispatch && firstEligible ? firstEligible.etaMinutes : d.legEtaMinutes,
              legDistanceKm:
                needsVolunteerDispatch && firstEligible ? firstEligible.distanceKm : d.legDistanceKm,
              stage: needsVolunteerDispatch ? 'offered_to_volunteer' : d.stage,
              volunteerMessages: newVolMessage
                ? [...(d.volunteerMessages || []), newVolMessage]
                : d.volunteerMessages || [],
              handoverLog: appendLog(
                d.handoverLog,
                'Neighbour',
                currentUser.displayName,
                decision === 'accepted_full'
                  ? 'Accepted full available portion'
                  : 'Accepted portion',
                `${chosenPortions} portions reserved at ${d.hubName} (private code #${myPassCode}).`
              ),
            }
          : d
      ),
    }));

    triggerReward(
      5,
      decision === 'accepted_full' ? 'Meals reserved!' : 'Portion reserved!',
      `${chosenPortions} meals reserved under ${currentUser.displayName}. Open Google Maps to ${activeDonation.hubName}.`
    );
    setAnnouncement(
      `Reserved ${chosenPortions} meals for pickup at ${activeDonation.hubName}. Your private code and Google Maps route are ready.`
    );
  };

  const handleHubAcceptDonation = (hubOwnNeeded = 0) => {
    if (!activeDonation) return;
    const now = Date.now();
    const nowLabel = formatClockTime(now);
    const safeHubOwn = Math.max(
      0,
      Math.min(activeDonation.portionsPosted, Math.round(hubOwnNeeded))
    );
    const outsiderLeft = Math.max(0, activeDonation.portionsPosted - safeHubOwn);
    const ranked = rankVolunteerCandidates(
      workingState.volunteers,
      activeDonation.foodCategory,
      activeDonation.declinedVolunteerIds
    );
    const firstEligible =
      ranked.find(
        (v) =>
          v.eligible &&
          (demoMode ||
            checkPlacesAccessible(
              { areaLabel: v.area },
              { hubName: activeDonation.hubName, areaLabel: activeDonation.donorArea }
            ).accessible)
      ) || null;
    const vol = workingState.volunteers.find((v) => v.id === activeDonation.assignedVolunteerId);

    // Whenever Hub accepts, immediately notify nearby Volunteers to deliver the batch to the Hub
    const alreadyHasRideMsg = (activeDonation.volunteerMessages || []).length > 0;
    const hubDeliveryRideMsg =
      !alreadyHasRideMsg && !activeDonation.volunteerAccepted
        ? {
            id: `msg-hub-${now}`,
            volunteerId: firstEligible?.id || 'vol-open',
            volunteerName: firstEligible?.name || 'Nearby Volunteers',
            timestamp: nowLabel,
            title: `Hub delivery request: ${activeDonation.portionsPosted} portions from ${activeDonation.donorName}`,
            body: `${activeDonation.title} (${activeDonation.dietaryTags.join(', ')}). Deliver to ${activeDonation.hubName}${
              firstEligible ? ` (${firstEligible.etaMinutes} min · ${firstEligible.distanceKm} km)` : ''
            }. ${
              outsiderLeft > 0
                ? `${safeHubOwn} for Hub · ${outsiderLeft} for outsiders to collect at Hub.`
                : `All ${safeHubOwn} for Hub.`
            }`,
            read: false,
          }
        : null;

    const receiverNotification =
      outsiderLeft > 0
        ? {
            id: `recv-msg-${now}`,
            title: `Food available: ${activeDonation.title} (${outsiderLeft} meals for outsiders)`,
            body: `From ${activeDonation.donorName} (${activeDonation.dietaryTags.join(', ')}). ${
              safeHubOwn > 0 ? `Hub reserved ${safeHubOwn} for its own — ` : ''
            }${outsiderLeft} meals remaining! Review details & navigate to ${activeDonation.hubName} via Google Maps.`,
            timestamp: nowLabel,
            read: false,
          }
        : undefined;

    const canStartTrackerNow = Boolean(
      activeDonation.volunteerAccepted && activeDonation.stage === 'offered_to_volunteer'
    );
    const hubCoords = getHubCoordinates(activeDonation.hubName);
    const pickupCoords = getPickupCoordinates(activeDonation.donorName, activeDonation.hubName);
    const startLat = pickupCoords.lat - 0.006;
    const startLng = pickupCoords.lng - 0.005;

    setWorkingState((prev) => ({
      ...prev,
      volunteers: ranked,
      donations: prev.donations.map((d) =>
        d.id === activeDonation.id
          ? {
              ...d,
              hubAccepted: true,
              hubUserId: demoMode ? undefined : currentUser.id,
              hubOwnPortions: safeHubOwn,
              outsiderPortionsAvailable: outsiderLeft,
              portionsConfirmed: outsiderLeft > 0 ? outsiderLeft : safeHubOwn,
              receiverNotification,
              assignedVolunteerId: firstEligible ? firstEligible.id : d.assignedVolunteerId,
              legEtaMinutes: firstEligible ? firstEligible.etaMinutes : d.legEtaMinutes,
              legDistanceKm: firstEligible ? firstEligible.distanceKm : d.legDistanceKm,
              volunteerMessages: hubDeliveryRideMsg
                ? [...(d.volunteerMessages || []), hubDeliveryRideMsg]
                : d.volunteerMessages,
              deliveryPhase: canStartTrackerNow ? d.deliveryPhase || 'to_pickup' : d.deliveryPhase,
              stage: canStartTrackerNow
                ? 'picked_up'
                : !demoMode || firstEligible
                ? 'offered_to_volunteer'
                : 'escalated_to_hub',
              liveTracking: canStartTrackerNow
                ? {
                    active: true,
                    usingRealGps: false,
                    lat: startLat,
                    lng: startLng,
                    pickupLat: pickupCoords.lat,
                    pickupLng: pickupCoords.lng,
                    dropoffLat: hubCoords.lat,
                    dropoffLng: hubCoords.lng,
                    locationLabel: `Driving to pickup (${d.donorName})`,
                    progressPct: 12,
                    etaMinutes: Math.max(2, Math.round(d.legEtaMinutes * 0.4)),
                    distanceRemainingKm: Number(Math.max(0.5, d.legDistanceKm * 0.45).toFixed(2)),
                    lastUpdatedLabel: nowLabel,
                    lastUpdatedMs: now,
                  }
                : d.liveTracking,
              handoverLog: appendLog(
                d.handoverLog,
                'Hub Steward',
                d.hubName,
                outsiderLeft > 0
                  ? `Hub kept ${safeHubOwn} · Notified Volunteer & outsiders (${outsiderLeft} meals)`
                  : `Hub reserved all ${safeHubOwn} meals`,
                canStartTrackerNow
                  ? `Both Hub and ${vol?.name || 'Volunteer'} accepted. Navigating to pickup point!`
                  : outsiderLeft > 0
                  ? `Volunteer notified for Hub delivery & ${outsiderLeft} meals opened for outsiders.`
                  : 'Volunteer notified to deliver all portions to Hub.'
              ),
            }
          : d
      ),
    }));

    triggerReward(
      5,
      outsiderLeft > 0 ? 'Volunteers & outsiders notified!' : 'Hub allocation saved!',
      outsiderLeft > 0
        ? `Volunteer dispatched for Hub · ${outsiderLeft} meals opened for Food Receivers.`
        : `Reserved all ${safeHubOwn} meals for ${activeDonation.hubName}.`
    );
    setAnnouncement(
      outsiderLeft > 0
        ? `Hub reserved ${safeHubOwn} meals. Volunteer notified to deliver to Hub, and outsiders notified (${outsiderLeft} meals available).`
        : `Hub reserved all ${safeHubOwn} meals. Volunteer notified for Hub delivery.`
    );
  };

  const handleAcceptLeg = () => {
    if (!activeDonation) return;
    const now = Date.now();
    const myVol =
      workingState.volunteers.find((v) => v.userId === currentUser.id) ||
      workingState.volunteers.find((v) => v.id === activeDonation.assignedVolunteerId);
    const vol = myVol;
    const hubReady = activeDonation.hubAccepted === true;
    const hubCoords = getHubCoordinates(activeDonation.hubName);
    const pickupCoords = getPickupCoordinates(activeDonation.donorName, activeDonation.hubName);
    const startLat = pickupCoords.lat - 0.006;
    const startLng = pickupCoords.lng - 0.005;

    updateActiveDonation((d) => ({
      ...d,
      assignedVolunteerId: myVol ? myVol.id : d.assignedVolunteerId,
      volunteerUserId: demoMode ? undefined : currentUser.id,
      volunteerAccepted: true,
      deliveryPhase: 'to_pickup',
      stage: hubReady ? 'picked_up' : d.stage,
      volunteerMessages: (d.volunteerMessages || []).map((m) => ({ ...m, read: true })),
      liveTracking: hubReady
        ? {
            active: true,
            usingRealGps: false,
            lat: startLat,
            lng: startLng,
            pickupLat: pickupCoords.lat,
            pickupLng: pickupCoords.lng,
            dropoffLat: hubCoords.lat,
            dropoffLng: hubCoords.lng,
            locationLabel: `Driving to pickup (${d.donorName})`,
            progressPct: 12,
            etaMinutes: Math.max(2, Math.round(d.legEtaMinutes * 0.4)),
            distanceRemainingKm: Number(Math.max(0.5, d.legDistanceKm * 0.45).toFixed(2)),
            lastUpdatedLabel: formatClockTime(now),
            lastUpdatedMs: now,
          }
        : d.liveTracking,
      handoverLog: appendLog(
        d.handoverLog,
        'Volunteer',
        vol ? vol.name : 'Volunteer',
        hubReady
          ? 'Delivery accepted · Navigating to pickup'
          : 'Ride accepted · Pending Hub approval',
        hubReady
          ? `Volunteer accepted ride. Google Maps route started to ${d.donorName}.`
          : `Volunteer accepted ride. Tracker stays pending until ${d.hubName} accepts.`
      ),
    }));
    setAnnouncement(
      hubReady
        ? `Accepted delivery! Google Maps navigation to ${activeDonation.donorName} is active.`
        : `Ride accepted! Pending Hub acceptance to start live tracking.`
    );
    triggerReward(
      5,
      hubReady ? 'Ride accepted!' : 'Waiting for Hub!',
      hubReady
        ? `Follow Google Maps to pickup at ${activeDonation.donorName}.`
        : `Waiting for ${activeDonation.hubName} to accept before starting tracker.`
    );
  };

  const handleVolunteerArrivedAtPickup = () => {
    if (!activeDonation) return;
    const now = Date.now();
    const vol = workingState.volunteers.find((v) => v.id === activeDonation.assignedVolunteerId);
    const pickupCoords = getPickupCoordinates(activeDonation.donorName, activeDonation.hubName);
    updateActiveDonation((d) => ({
      ...d,
      deliveryPhase: 'pickup_check',
      liveTracking: d.liveTracking
        ? {
            ...d.liveTracking,
            lat: pickupCoords.lat,
            lng: pickupCoords.lng,
            locationLabel: `At pickup (${d.donorName}) · Checking food`,
            progressPct: 100,
            etaMinutes: 0,
            distanceRemainingKm: 0,
            lastUpdatedLabel: formatClockTime(now),
            lastUpdatedMs: now,
          }
        : d.liveTracking,
      handoverLog: appendLog(
        d.handoverLog,
        'Volunteer',
        vol ? vol.name : 'Volunteer',
        'Arrived at pickup point',
        `At ${d.donorName}. Completing AI photo check & 3-point inspection.`
      ),
    }));
    setAnnouncement(`Arrived at pickup (${activeDonation.donorName}). Complete AI food photo check before leaving.`);
  };

  const handleVolunteerStartDropoffDrive = () => {
    if (!activeDonation) return;
    if (
      !activeDonation.pickupPhotoDataUrl ||
      !activeDonation.pickupAiAnalysis ||
      !activeDonation.pickupAiAnalysis.isFood ||
      activeDonation.pickupAiAnalysis.qualityGrade === 'Unsafe / Blocked'
    ) {
      setAnnouncement('AI food photo check must pass before starting delivery drive.');
      return;
    }
    const now = Date.now();
    const vol = workingState.volunteers.find((v) => v.id === activeDonation.assignedVolunteerId);
    const hubCoords = getHubCoordinates(activeDonation.hubName);
    const pickupCoords = getPickupCoordinates(activeDonation.donorName, activeDonation.hubName);
    updateActiveDonation((d) => ({
      ...d,
      deliveryPhase: 'to_dropoff',
      liveTracking: {
        active: true,
        usingRealGps: d.liveTracking?.usingRealGps ?? false,
        lat: pickupCoords.lat,
        lng: pickupCoords.lng,
        pickupLat: pickupCoords.lat,
        pickupLng: pickupCoords.lng,
        dropoffLat: hubCoords.lat,
        dropoffLng: hubCoords.lng,
        locationLabel: `Picked up food · Driving to ${d.hubName}`,
        progressPct: 10,
        etaMinutes: d.legEtaMinutes,
        distanceRemainingKm: d.legDistanceKm,
        lastUpdatedLabel: formatClockTime(now),
        lastUpdatedMs: now,
      },
      handoverLog: appendLog(
        d.handoverLog,
        'Volunteer',
        vol ? vol.name : 'Volunteer',
        'Picked up food · Driving to Delivery Hub',
        `AI check passed. Navigating to ${d.hubName} (${d.legEtaMinutes} min).`
      ),
    }));
    setAnnouncement(`Food picked up! Google Maps route started to ${activeDonation.hubName}.`);
  };

  const handleToggleRealGps = () => {
    if (!activeDonation?.liveTracking) return;
    setGpsError(null);
    updateActiveDonation((d) =>
      d.liveTracking
        ? {
            ...d,
            liveTracking: {
              ...d.liveTracking,
              usingRealGps: !d.liveTracking.usingRealGps,
            },
          }
        : d
    );
  };

  const handleMarkMessageRead = (messageId: string) => {
    updateActiveDonation((d) => ({
      ...d,
      volunteerMessages: (d.volunteerMessages || []).map((m) =>
        m.id === messageId ? { ...m, read: true } : m
      ),
    }));
  };

  const handleMarkOutsiderMessageRead = (messageId: string) => {
    updateActiveDonation((d) => ({
      ...d,
      outsiderDeliveryMessages: (d.outsiderDeliveryMessages || []).map((m) =>
        m.id === messageId ? { ...m, read: true } : m
      ),
    }));
  };

  const handleRequestOutsiderDelivery = (coords?: {
    lat?: number;
    lng?: number;
    areaNote?: string;
  }) => {
    if (!activeDonation) return;
    const now = Date.now();
    const nowLabel = formatClockTime(now);
    const fallbackCoords = getPickupCoordinates(
      `outsider-${activeDonation.acceptedReceiverUserId || currentUser.id}`,
      activeDonation.hubName
    );
    const destLat = coords?.lat ?? fallbackCoords.lat;
    const destLng = coords?.lng ?? fallbackCoords.lng;
    const areaNote = coords?.areaNote?.trim() || shortArea;
    const portionsCount =
      activeDonation.requestedPortions ||
      activeDonation.outsiderPortionsAvailable ||
      activeDonation.portionsPosted;
    const ranked = rankVolunteerCandidates(
      workingState.volunteers,
      activeDonation.foodCategory,
      activeDonation.declinedVolunteerIds
    );
    const targetVol = ranked.find((v) => v.eligible) || workingState.volunteers[0];

    const outMsg = {
      id: `out-del-${now}`,
      volunteerId: targetVol?.id || 'vol-all',
      volunteerName: targetVol?.name || 'Nearby Volunteers',
      timestamp: nowLabel,
      title: `Outsider home delivery needed: ${portionsCount} meals from ${activeDonation.hubName}`,
      body: `Receiver is unable to pick up ${activeDonation.title}. Pick up at ${activeDonation.hubName} and deliver to outsider (${areaNote}).`,
      read: false,
    };

    updateActiveDonation((d) => ({
      ...d,
      outsiderPickupUnable: true,
      outsiderDeliveryStatus: 'requested',
      outsiderDeliveryArea: areaNote,
      outsiderDeliveryLat: destLat,
      outsiderDeliveryLng: destLng,
      outsiderDeliveryMessages: [...(d.outsiderDeliveryMessages || []), outMsg],
      handoverLog: appendLog(
        d.handoverLog,
        'Neighbour',
        d.matchedReceiver?.alias || 'Food Receiver',
        'Requested volunteer home delivery',
        `Outsider unable to pick up at ${d.hubName}. Separate delivery notification sent to volunteers (${areaNote}).`
      ),
    }));
    setAnnouncement(
      'Home delivery requested. A separate notification was sent to nearby volunteers.'
    );
  };

  const handleAcceptOutsiderDelivery = () => {
    if (!activeDonation) return;
    const now = Date.now();
    const nowLabel = formatClockTime(now);
    const myVol =
      workingState.volunteers.find((v) => v.userId === currentUser.id) ||
      workingState.volunteers.find((v) => v.id === activeDonation.assignedVolunteerId) ||
      workingState.volunteers[0];
    const hubCoords = getHubCoordinates(activeDonation.hubName);
    const destCoords = {
      lat:
        activeDonation.outsiderDeliveryLat ??
        getPickupCoordinates(
          `outsider-${activeDonation.acceptedReceiverUserId || currentUser.id}`,
          activeDonation.hubName
        ).lat,
      lng:
        activeDonation.outsiderDeliveryLng ??
        getPickupCoordinates(
          `outsider-${activeDonation.acceptedReceiverUserId || currentUser.id}`,
          activeDonation.hubName
        ).lng,
    };
    const estEta = Math.max(4, Math.round(activeDonation.legEtaMinutes * 0.8));
    const estDist = Number(Math.max(0.8, activeDonation.legDistanceKm).toFixed(2));

    updateActiveDonation((d) => ({
      ...d,
      outsiderDeliveryStatus: 'picked_up',
      outsiderDeliveryVolunteerId: myVol?.id,
      outsiderDeliveryVolunteerUserId: demoMode ? undefined : currentUser.id,
      outsiderDeliveryMessages: (d.outsiderDeliveryMessages || []).map((m) => ({
        ...m,
        read: true,
      })),
      outsiderDeliveryTracking: {
        active: true,
        usingRealGps: false,
        lat: hubCoords.lat,
        lng: hubCoords.lng,
        pickupLat: hubCoords.lat,
        pickupLng: hubCoords.lng,
        dropoffLat: destCoords.lat,
        dropoffLng: destCoords.lng,
        locationLabel: `Left ${d.hubName} · Delivering to outsider`,
        progressPct: 12,
        etaMinutes: estEta,
        distanceRemainingKm: estDist,
        lastUpdatedLabel: nowLabel,
        lastUpdatedMs: now,
      },
      handoverLog: appendLog(
        d.handoverLog,
        'Volunteer',
        myVol ? myVol.name : 'Volunteer',
        'Accepted outsider home delivery',
        `Google Maps route started from ${d.hubName} to outsider (${d.outsiderDeliveryArea || shortArea}).`
      ),
    }));
    triggerReward(
      5,
      'Home delivery accepted!',
      `Deliver ${activeDonation.title} from ${activeDonation.hubName} to outsider.`
    );
    setAnnouncement('Accepted outsider delivery request. Google Maps route is active.');
  };

  const handleDeclineOutsiderDelivery = () => {
    if (!activeDonation) return;
    updateActiveDonation((d) => ({
      ...d,
      outsiderDeliveryMessages: (d.outsiderDeliveryMessages || []).map((m) => ({
        ...m,
        read: true,
      })),
      handoverLog: appendLog(
        d.handoverLog,
        'Volunteer',
        'Volunteer',
        'Declined outsider home delivery',
        'Outsider home delivery request remains open for another volunteer.'
      ),
    }));
    setAnnouncement('Declined outsider delivery request.');
  };

  const handleCompleteOutsiderDelivery = () => {
    if (!activeDonation) return;
    const now = Date.now();
    const myVol =
      workingState.volunteers.find((v) => v.userId === currentUser.id) ||
      workingState.volunteers.find((v) => v.id === activeDonation.outsiderDeliveryVolunteerId);
    const shouldAlsoMarkCollected =
      activeDonation.stage === 'arrived_at_hub' || activeDonation.stage === 'ready_for_neighbour';
    const handedOutTotal = shouldAlsoMarkCollected
      ? Math.max(
          activeDonation.portionsHandedOut,
          activeDonation.requestedPortions || activeDonation.portionsConfirmed
        )
      : activeDonation.portionsHandedOut;

    const updatedDonations = workingState.donations.map((d) =>
      d.id === activeDonation.id
        ? {
            ...d,
            outsiderDeliveryStatus: 'delivered' as const,
            stage: shouldAlsoMarkCollected ? ('collected' as const) : d.stage,
            portionsHandedOut: handedOutTotal,
            outsiderDeliveryTracking: d.outsiderDeliveryTracking
              ? {
                  ...d.outsiderDeliveryTracking,
                  active: false,
                  lat: d.outsiderDeliveryTracking.dropoffLat ?? d.outsiderDeliveryTracking.lat,
                  lng: d.outsiderDeliveryTracking.dropoffLng ?? d.outsiderDeliveryTracking.lng,
                  progressPct: 100,
                  etaMinutes: 0,
                  distanceRemainingKm: 0,
                  locationLabel: 'Delivered to outsider doorstep',
                  lastUpdatedLabel: formatClockTime(now),
                  lastUpdatedMs: now,
                }
              : undefined,
            handoverLog: appendLog(
              d.handoverLog,
              'Volunteer',
              myVol ? myVol.name : 'Volunteer',
              'Delivered meal to outsider',
              `Completed home delivery of ${d.title} to outsider (${d.outsiderDeliveryArea || shortArea}).`
            ),
          }
        : d
    );

    triggerReward(
      15,
      'Delivered to outsider!',
      `Home delivery completed for ${activeDonation.title}.`,
      { donations: updatedDonations }
    );
    setAnnouncement(`Delivered ${activeDonation.title} to outsider!`);
  };

  const handleDeclineLeg = () => {
    if (!activeDonation) return;
    const now = Date.now();
    const nowLabel = formatClockTime(now);
    const myVol = workingState.volunteers.find((v) => v.userId === currentUser.id);
    const currentId = myVol?.id || activeDonation.assignedVolunteerId;
    const declinedName =
      workingState.volunteers.find((v) => v.id === currentId)?.name || currentUser.displayName;
    const nextDeclined =
      currentId && !activeDonation.declinedVolunteerIds.includes(currentId)
        ? [...activeDonation.declinedVolunteerIds, currentId]
        : activeDonation.declinedVolunteerIds;

    const updated = rankVolunteerCandidates(
      workingState.volunteers,
      activeDonation.foodCategory,
      nextDeclined
    );
    const nextEligible = updated.find((v) => v.eligible) || null;
    const keepOpenForOtherGuests = !demoMode || Boolean(nextEligible);

    setWorkingState((prev) => ({
      ...prev,
      volunteers: updated,
      donations: prev.donations.map((d) =>
        d.id === activeDonation.id
          ? {
              ...d,
              assignedVolunteerId: nextEligible ? nextEligible.id : null,
              declinedVolunteerIds: nextDeclined,
              legEtaMinutes: nextEligible ? nextEligible.etaMinutes : d.legEtaMinutes,
              legDistanceKm: nextEligible ? nextEligible.distanceKm : d.legDistanceKm,
              stage: keepOpenForOtherGuests ? 'offered_to_volunteer' : 'escalated_to_hub',
              volunteerMessages: [
                ...(d.volunteerMessages || []).map((m) => ({ ...m, read: true })),
                ...(keepOpenForOtherGuests
                  ? [
                      {
                        id: `msg-${now}`,
                        volunteerId: nextEligible?.id || 'vol-open',
                        volunteerName: nextEligible?.name || 'Nearby Volunteers',
                        timestamp: nowLabel,
                        title: `Pickup request: ${d.portionsPosted} portions from ${d.donorName}`,
                        body: `${d.title} (${d.dietaryTags.join(', ')}). Deliver to ${d.hubName}${
                          nextEligible ? ` (${nextEligible.etaMinutes} min · ${nextEligible.distanceKm} km)` : ''
                        }. Safe until ${d.safeUntilLabel}.`,
                        read: false,
                      },
                    ]
                  : []),
              ],
              pickupChecklist: {
                containerSealed: false,
                looksSmellsNormal: false,
                withinClock: false,
              },
              handoverLog: appendLog(
                d.handoverLog,
                'Volunteer',
                declinedName,
                'Declined offer',
                nextEligible
                  ? `Zero penalty · Message sent to ${nextEligible.name}.`
                  : !demoMode
                  ? 'Zero penalty · Offer remains open for other nearby volunteers.'
                  : 'Zero penalty · Escalated to Hub Steward.'
              ),
            }
          : d
      ),
    }));
  };

  const handleCompleteDropoff = () => {
    if (!activeDonation) return;
    const now = Date.now();
    const vol = workingState.volunteers.find((v) => v.id === activeDonation.assignedVolunteerId);
    const hubCoords = getHubCoordinates(activeDonation.hubName);
    const updatedDonations = workingState.donations.map((d) =>
      d.id === activeDonation.id
        ? {
            ...d,
            stage: 'arrived_at_hub' as const,
            liveTracking: d.liveTracking
              ? {
                  ...d.liveTracking,
                  active: false,
                  usingRealGps: false,
                  lat: hubCoords.lat,
                  lng: hubCoords.lng,
                  locationLabel: `Arrived at ${d.hubName}`,
                  progressPct: 100,
                  etaMinutes: 0,
                  distanceRemainingKm: 0,
                  lastUpdatedLabel: formatClockTime(now),
                  lastUpdatedMs: now,
                }
              : undefined,
            handoverLog: appendLog(
              d.handoverLog,
              'Volunteer',
              vol ? vol.name : 'Volunteer',
              'Dropped off at Hub',
              `Arrived at ${d.hubName}.`
            ),
          }
        : d
    );
    const nextPendingDelivery = updatedDonations.find(
      (d) =>
        d.id !== activeDonation.id &&
        (d.stage === 'searching_matches' ||
          d.stage === 'offered_to_volunteer' ||
          d.stage === 'picked_up')
    );

    triggerReward(
      15,
      'Delivered to Hub!',
      nextPendingDelivery
        ? `Great job delivering ${activeDonation.title}! Switching to next delivery: ${nextPendingDelivery.title}.`
        : `Great job bringing ${activeDonation.title} safely.`,
      {
        donations: updatedDonations,
        activeDonationId: nextPendingDelivery ? nextPendingDelivery.id : workingState.activeDonationId,
      }
    );
    setHasPostedCurrent(false);
    setAnnouncement(
      nextPendingDelivery
        ? `Delivered to Hub. Next delivery loaded: ${nextPendingDelivery.title}.`
        : `Delivered to Hub. Ready for next delivery.`
    );
  };

  const handleAddVolunteer = (input: {
    name: string;
    vehicle: VolunteerCandidate['vehicle'];
    etaMinutes: number;
    hasFoodHandlingBadge: boolean;
  }) => {
    const newVol: VolunteerCandidate = {
      id: `vol-${Date.now()}`,
      name: input.name,
      area: shortArea,
      vehicle: input.vehicle,
      etaMinutes: input.etaMinutes,
      distanceKm: Number((input.etaMinutes * 0.14).toFixed(1)),
      freeWindow: 'Available now',
      hasFoodHandlingBadge: input.hasFoodHandlingBadge,
      legsThisWeek: 0,
      acceptedThisSession: 'pending',
      eligible: true,
      matchScore: 0,
      isUserProfile: true,
    };

    const category = activeDonation?.foodCategory || 'cooked';
    const nextVolunteers = rankVolunteerCandidates(
      [newVol, ...workingState.volunteers],
      category,
      activeDonation?.declinedVolunteerIds || []
    );

    setWorkingState((prev) => ({
      ...prev,
      volunteers: nextVolunteers,
    }));
  };

  const handleAddForecast = (fc: Omit<SurplusForecast, 'id' | 'pledgedVolunteers'>) => {
    const created: SurplusForecast = {
      ...fc,
      id: `fc-${Date.now()}`,
      area: shortArea,
      pledgedVolunteers: 0,
    };
    setWorkingState((prev) => ({
      ...prev,
      forecasts: [created, ...prev.forecasts],
    }));
  };

  const handleTogglePledge = (forecastId: string) => {
    setWorkingState((prev) => {
      const already = prev.pledgedForecastIds.includes(forecastId);
      return {
        ...prev,
        pledgedForecastIds: already
          ? prev.pledgedForecastIds.filter((id) => id !== forecastId)
          : [...prev.pledgedForecastIds, forecastId],
        forecasts: prev.forecasts.map((f) =>
          f.id === forecastId
            ? {
                ...f,
                pledgedVolunteers: Math.max(0, f.pledgedVolunteers + (already ? -1 : 1)),
              }
            : f
        ),
      };
    });
  };

  // Hub Actions
  const handleToggleHubChecklist = (key: keyof RelayDonation['hubChecklist']) => {
    updateActiveDonation((d) => ({
      ...d,
      hubChecklist: {
        ...d.hubChecklist,
        [key]: !d.hubChecklist[key],
      },
    }));
  };

  const handleMarkArrivedAtHub = () => {
    if (!activeDonation) return;
    if (!hasLocationArrived(activeDonation)) {
      setAnnouncement(
        `Cannot mark as arrived yet — delivery is still ${
          activeDonation.liveTracking?.distanceRemainingKm ?? activeDonation.legDistanceKm
        } km away from ${activeDonation.hubName}.`
      );
      return;
    }
    updateActiveDonation((d) => ({
      ...d,
      stage: 'arrived_at_hub',
      liveTracking: d.liveTracking
        ? {
            ...d.liveTracking,
            active: false,
            progressPct: 100,
            distanceRemainingKm: 0,
            etaMinutes: 0,
            locationLabel: `Arrived at ${d.hubName}`,
          }
        : d.liveTracking,
      handoverLog: appendLog(
        d.handoverLog,
        'Hub Steward',
        d.hubName,
        'Marked arrived at Hub',
        'Batch received at Hub counter for safety check.'
      ),
    }));
  };

  const handleConfirmCheckIn = () => {
    if (!activeDonation) return;
    if (!hasLocationArrived(activeDonation)) {
      setAnnouncement(
        `Cannot approve arrival yet — delivery has not reached ${activeDonation.hubName}.`
      );
      return;
    }
    const now = Date.now();
    const existingCodes = new Set(
      workingState.donations.flatMap((d) => d.platePasses.map((p) => p.code))
    );
    const existingClaimedPasses = activeDonation.platePasses.filter((p) => Boolean(p.userId));
    const claimedTotal = existingClaimedPasses.reduce((sum, p) => sum + p.portions, 0);
    const unclaimedPortions = Math.max(0, activeDonation.portionsConfirmed - claimedTotal);
    const extraPasses =
      unclaimedPortions > 0
        ? generatePlatePasses(unclaimedPortions, now, existingCodes)
        : [];
    const passes = [...existingClaimedPasses, ...extraPasses];
    const firstPass = passes[0];

    triggerReward(
      15,
      'Food approved!',
      `${activeDonation.portionsConfirmed} meals checked & ready for pickup.`,
      {
        carePointsFrozenReason: null,
        volunteers: workingState.volunteers.map((v) =>
          v.id === activeDonation.assignedVolunteerId
            ? { ...v, legsThisWeek: v.legsThisWeek + 1 }
            : v
        ),
        donations: workingState.donations.map((d) =>
          d.id === activeDonation.id
            ? {
                ...d,
                stage: 'ready_for_neighbour',
                platePasses: passes,
                platePassCode: firstPass ? firstPass.code : '0000',
                neighbourCodeAlias: firstPass ? firstPass.neighbourAlias : 'Neighbour #N-11',
                collectWindowLabel: `${formatClockTime(now)} to ${d.safeUntilLabel}`,
                smsReplyHistory: firstPass
                  ? [
                      {
                        sender: 'system',
                        text: `Plate ready: ${d.hubName}, until ${d.safeUntilLabel}. Code ${firstPass.code} (${firstPass.portions} portions). ${d.dietaryTags.join(', ')}. Reply 1 if coming, 2 to pass on.`,
                        time: formatClockTime(now),
                      },
                    ]
                  : d.smsReplyHistory,
                handoverLog: appendLog(
                  d.handoverLog,
                  'Hub Steward',
                  d.hubName,
                  'Hub check-in confirmed',
                  `${d.portionsConfirmed} portions confirmed. Issued ${passes.length} Plate Passes (first #${firstPass?.code}).`,
                  formatClockTime(now)
                ),
              }
            : d
        ),
      }
    );
  };

  const handleRejectCheckIn = (reason: string) => {
    if (!activeDonation) return;
    setWorkingState((prev) => ({
      ...prev,
      carePointsFrozenReason: `Care Points paused: Hub rejected (${reason}).`,
      donations: prev.donations.map((d) =>
        d.id === activeDonation.id
          ? {
              ...d,
              stage: 'hub_rejected',
              rejectionReason: reason,
              handoverLog: appendLog(
                d.handoverLog,
                'Hub Steward',
                d.hubName,
                'Batch rejected',
                reason
              ),
            }
          : d
      ),
    }));
  };

  const handleHandOutByCode = (code: string): { ok: boolean; message: string } => {
    if (!activeDonation) {
      return { ok: false, message: 'No active batch.' };
    }
    if (activeDonation.clockState === 'RED') {
      return { ok: false, message: 'Safe-Until Clock expired. Cannot hand out.' };
    }

    const matchedPass = activeDonation.platePasses.find(
      (p) => p.code === code && p.status !== 'collected'
    );
    if (!matchedPass) {
      return {
        ok: false,
        message: `Code "${code || 'empty'}" does not match an active uncollected Plate Pass.`,
      };
    }

    const now = Date.now();
    const nextHanded = Math.min(
      activeDonation.portionsConfirmed,
      activeDonation.portionsHandedOut + matchedPass.portions
    );
    const allCollected = nextHanded >= activeDonation.portionsConfirmed;

    const updatedPasses = activeDonation.platePasses.map((p) =>
      p.code === code ? { ...p, status: 'collected' as const, collectedAtMs: now } : p
    );
    const nextActivePass =
      updatedPasses.find((p) => p.status === 'on_the_way') ||
      updatedPasses.find((p) => p.status === 'active') ||
      null;

    updateActiveDonation((d) => ({
      ...d,
      portionsHandedOut: nextHanded,
      platePasses: updatedPasses,
      platePassCode: nextActivePass ? nextActivePass.code : code,
      stage: allCollected ? 'collected' : 'ready_for_neighbour',
      neighbourStatus: allCollected ? 'collected' : 'waiting',
      smsReplyHistory:
        !allCollected && nextActivePass
          ? [
              ...d.smsReplyHistory,
              {
                sender: 'system',
                text: `Next pass ready: ${d.hubName}, until ${d.safeUntilLabel}. Code ${nextActivePass.code} (${nextActivePass.portions} portions). Reply 1 if coming, 2 to pass on.`,
                time: formatClockTime(now),
              },
            ]
          : d.smsReplyHistory,
      handoverLog: appendLog(
        d.handoverLog,
        'Hub Steward',
        d.hubName,
        `Handed out (#${code})`,
        `Verified ${matchedPass.portions} portions (${nextHanded}/${d.portionsConfirmed} handed out).`,
        formatClockTime(now)
      ),
    }));

    triggerReward(
      allCollected ? 10 : 5,
      allCollected ? 'All meals shared!' : 'Meal handed out!',
      `Code #${code} verified (${matchedPass.portions} meals).`
    );

    return {
      ok: true,
      message: `Verified code ${code} (${matchedPass.portions} portions). Handed out ${nextHanded} of ${activeDonation.portionsConfirmed}.`,
    };
  };

  // Neighbour Actions
  const handleMarkOnMyWay = () => {
    if (!activeDonation) return;
    const myPass =
      activeDonation.platePasses.find(
        (p) => p.userId === currentUser.id && p.status !== 'collected'
      ) || getActivePlatePass(activeDonation);
    const code = myPass?.code || activeDonation.platePassCode;
    const nowLabel = formatClockTime(Date.now());

    updateActiveDonation((d) => ({
      ...d,
      neighbourStatus: 'on_the_way',
      platePasses: d.platePasses.map((p) =>
        p.code === code ? { ...p, status: 'on_the_way' as const } : p
      ),
      smsReplyHistory: [
        ...d.smsReplyHistory,
        { sender: 'neighbour', text: '1', time: nowLabel },
        {
          sender: 'system',
          text: `Confirmed: holding ${myPass?.portions || 1} portions until ${d.safeUntilLabel}. Show code ${code}.`,
          time: nowLabel,
        },
      ],
      handoverLog: appendLog(
        d.handoverLog,
        'Neighbour',
        currentUser.displayName,
        `Neighbour on the way (#${code})`,
        'Hub notified privately.',
        nowLabel
      ),
    }));
    triggerReward(5, "You're on the way!", `Show code #${code} at ${activeDonation.hubName}.`);
  };

  const handlePassItOn = () => {
    if (!activeDonation) return;
    const myPass =
      activeDonation.platePasses.find(
        (p) => p.userId === currentUser.id && p.status !== 'collected'
      ) || getActivePlatePass(activeDonation);
    const oldCode = myPass?.code || activeDonation.platePassCode;
    const existingCodes = new Set(activeDonation.platePasses.map((p) => p.code));
    const newCode = generateUniquePassCode(existingCodes);
    const nowLabel = formatClockTime(Date.now());

    updateActiveDonation((d) => ({
      ...d,
      platePassCode: d.platePassCode === oldCode ? newCode : d.platePassCode,
      neighbourStatus: 'passed_on',
      platePasses: d.platePasses.map((p) =>
        p.code === oldCode ? { ...p, code: newCode, status: 'active' as const, userId: undefined } : p
      ),
      receiverClaims: (d.receiverClaims || []).filter((c) => c.userId !== currentUser.id),
      smsReplyHistory: [
        ...d.smsReplyHistory,
        { sender: 'neighbour', text: '2', time: nowLabel },
        {
          sender: 'system',
          text: `Passed on quietly. New code ${newCode} (${myPass?.portions || 1} portions) released to other neighbours.`,
          time: nowLabel,
        },
      ],
      handoverLog: appendLog(
        d.handoverLog,
        'Neighbour',
        currentUser.displayName,
        'Plate passed on',
        `Old code ${oldCode} released (${myPass?.portions || 1} portions open again).`,
        nowLabel
      ),
    }));
  };

  const handleRemoveBatch = (id: string) => {
    deletedDonationIdsRef.current.add(id);
    setWorkingState((prev) => {
      const remaining = prev.donations.filter((d) => d.id !== id);
      return {
        ...prev,
        donations: remaining,
        activeDonationId:
          prev.activeDonationId === id ? remaining[0]?.id || null : prev.activeDonationId,
      };
    });
  };

  const ui = UI_COPY[language];

  const navItems: {
    id: RoleTab;
    label: string;
    Icon: typeof BowlFood;
  }[] = [
    { id: 'donor', label: t.nav.donor, Icon: BowlFood },
    { id: 'volunteer', label: t.nav.volunteer, Icon: Bicycle },
    { id: 'hub', label: t.nav.hub, Icon: Storefront },
    { id: 'neighbour', label: t.nav.neighbour, Icon: Ticket },
    { id: 'community', label: t.nav.community, Icon: UsersThree },
    { id: 'leaderboard', label: t.nav.leaderboard, Icon: Trophy },
  ];

  const visibleNavItems = useMemo(() => {
    if (demoMode) return navItems;
    if (!selectedUserRole) return [];
    return navItems.filter(
      (item) =>
        item.id === selectedUserRole ||
        item.id === 'community' ||
        item.id === 'leaderboard'
    );
  }, [demoMode, selectedUserRole, navItems]);

  const roleDisplayName = (role: OperationalRole): string => {
    return ui.roles.names[role];
  };

  const handleSelectUserRole = (role: OperationalRole) => {
    setSelectedUserRole(role);
    setActiveRole(role);
    setAnnouncement(`Opened ${roleDisplayName(role)} workspace.`);
  };

  const handleReturnToRoleSelector = () => {
    if (demoMode) {
      handleExitDemo();
    }
    setSelectedUserRole(null);
    setAnnouncement('Returned to role selection screen.');
  };

  const navigateToRole = (target: RoleTab) => {
    setActiveRole(target);
    if (!demoMode && target !== 'community' && target !== 'leaderboard') {
      setSelectedUserRole(target);
    }
  };

  const activeVolunteer =
    workingState.volunteers.find((v) => v.isUserProfile) || workingState.volunteers[0];

  const getAccessibility = (d: RelayDonation) =>
    demoMode
      ? { accessible: true, distanceKm: 0 }
      : checkPlacesAccessible(
          { hubName: d.hubName, areaLabel: d.donorArea },
          {
            lat: userLocation.lat,
            lng: userLocation.lng,
            hubName: userLocation.hubName,
            areaLabel: userLocation.areaLabel,
          }
        );

  const unreadVolunteerMessagesCount = useMemo(
    () =>
      liveDonations.reduce((count, d) => {
        if (!getAccessibility(d).accessible) return count;
        return (
          count +
          (d.volunteerMessages || []).filter((m) => !m.read).length +
          (d.outsiderDeliveryMessages || []).filter((m) => !m.read).length
        );
      }, 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [liveDonations, demoMode, userLocation]
  );

  const unreadReceiverAlertsCount = useMemo(
    () =>
      liveDonations.filter(
        (d) =>
          getAccessibility(d).accessible &&
          d.hubAccepted !== false &&
          (d.outsiderPortionsAvailable ?? d.portionsPosted) > 0 &&
          (d.stage === 'awaiting_receiver' ||
            (d.receiverNotification && !d.receiverNotification.read))
      ).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [liveDonations, demoMode, userLocation]
  );

  const pendingHubAcceptCount = useMemo(
    () =>
      liveDonations.filter(
        (d) =>
          getAccessibility(d).accessible &&
          d.stage !== 'blocked_unsafe' &&
          d.stage !== 'hub_rejected' &&
          d.stage !== 'collected' &&
          d.hubAccepted === false
      ).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [liveDonations, demoMode, userLocation]
  );

  return (
    <LanguageProvider language={language}>
    <div
      className={`min-h-[100dvh] bg-[#f7f4ee] text-[#1f1b16] flex flex-col ${
        lowDataMode ? 'low-data-mode' : ''
      }`}
    >
      {/* Skip to main content for keyboard & screen reader users */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2.5 focus:rounded-[10px] focus:bg-[#15693b] focus:text-[#fdfbf7] focus:text-sm focus:font-medium"
      >
        Skip to main content
      </a>

      {/* Screen reader polite status announcements */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* Clean glossy white header with brand orange signature accent */}
      <header className="sticky top-0 z-30 bg-[#fdfbf7]/95 backdrop-blur-md border-b border-[#1f1b16]/10 shadow-[0_6px_20px_-14px_rgba(24,24,27,0.16)] no-print">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3">
          {/* Brand */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 lg:flex-initial">
            <button
              type="button"
              onClick={handleReturnToRoleSelector}
              aria-label={ui.header.backToRoles}
              title={ui.header.backToRoles}
              className="shrink-0 rounded-xl transition-transform duration-200 hover:scale-105 active:scale-95 cursor-pointer"
            >
              <PlateRelayLogo size={34} />
            </button>
            <div className="min-w-0">
              <button
                type="button"
                onClick={handleReturnToRoleSelector}
                title={ui.header.backToRoles}
                className="font-brand text-xl sm:text-[22px] text-[#1f1b16] hover:text-[#15693b] block leading-none truncate text-left transition-colors cursor-pointer"
              >
                {t.appName}
              </button>
              <button
                type="button"
                onClick={() => setLocationModalOpen(true)}
                className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-normal text-[#5e554a] hover:text-[#15693b] mt-1 max-w-[140px] sm:max-w-44 transition-colors"
                title={ui.header.changeLocation}
              >
                {detectingLocation ? (
                  <CircleNotch className="w-3.5 h-3.5 text-[#7b7266] animate-spin shrink-0" weight="regular" />
                ) : (
                  <MapPin className="w-3.5 h-3.5 text-[#7b7266] shrink-0" weight="regular" />
                )}
                <span className="truncate">
                  {detectingLocation ? ui.header.locating : userLocation.areaLabel}
                </span>
                <CaretDown className="w-3 h-3 shrink-0 text-[#7b7266]" weight="regular" />
              </button>
            </div>
          </div>

          {/* Desktop Navigation (scoped to user's chosen role + Community, or all 5 in Demo) */}
          {visibleNavItems.length > 0 && (
            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center gap-1 h-full"
            >
              {visibleNavItems.map(({ id, label }) => {
                const active = activeRole === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveRole(id)}
                    aria-current={active ? 'page' : undefined}
                    className={`relative h-16 px-3.5 inline-flex items-center text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'text-[#1f1b16]'
                        : 'text-[#5e554a] hover:text-[#1f1b16]'
                    }`}
                  >
                    <span>{label}</span>
                    {id === 'volunteer' && unreadVolunteerMessagesCount > 0 && (
                      <span
                        className="ml-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#15693b] text-[#fdfbf7] text-[10px] font-mono font-semibold"
                        aria-label={`${unreadVolunteerMessagesCount} unread volunteer alerts`}
                      >
                        {unreadVolunteerMessagesCount}
                      </span>
                    )}
                    {id === 'neighbour' && unreadReceiverAlertsCount > 0 && (
                      <span
                        className="ml-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#a14d0a] text-[#fdfbf7] text-[10px] font-mono font-semibold"
                        aria-label={`${unreadReceiverAlertsCount} food available alerts`}
                      >
                        {unreadReceiverAlertsCount}
                      </span>
                    )}
                    {id === 'hub' && pendingHubAcceptCount > 0 && (
                      <span
                        className="ml-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#a14d0a] text-[#fdfbf7] text-[10px] font-mono font-semibold"
                        aria-label={`${pendingHubAcceptCount} pending Hub acceptances`}
                      >
                        {pendingHubAcceptCount}
                      </span>
                    )}
                    {active && (
                      <span
                        className="absolute bottom-0 inset-x-3 h-[2px] bg-[#15693b]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          )}

          {/* Role switch + Points/Streak + Account + Demo + Settings */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (!demoMode && !selectedUserRole) {
                  setSelectedUserRole('donor');
                }
                setActiveRole('community');
              }}
              aria-label={`Points: ${workingState.totalPoints}, Streak: ${workingState.streakDays} days. View rewards`}
              title="Points & Streak rewards"
              className="hidden sm:inline-flex h-9 px-2.5 items-center gap-1.5 rounded-[10px] border border-[#1f1b16]/10 bg-[#efe9df] text-xs font-mono font-medium text-[#1f1b16] hover:bg-[#e5ddd0]"
            >
              <Flame className="w-3.5 h-3.5 text-[#a14d0a]" weight="fill" aria-hidden="true" />
              <span>{workingState.streakDays}{ui.header.dayShort}</span>
              <span className="opacity-40">·</span>
              <span className="text-[#15693b]">{workingState.totalPoints} {ui.header.pts}</span>
            </button>
            {!demoMode && selectedUserRole && (
              <button
                type="button"
                onClick={() => {
                  setSelectedUserRole(null);
                  setAnnouncement('Opened role selector.');
                }}
                title={ui.header.backToRoles}
                aria-label={`${roleDisplayName(selectedUserRole)}`}
                className="pr-btn h-9 px-2.5 rounded-[10px] border border-[#1f1b16]/15 bg-[#fdfbf7] text-xs font-medium text-[#1f1b16] hover:bg-[#efe9df] inline-flex items-center gap-1.5"
              >
                <ArrowsLeftRight className="w-3.5 h-3.5 text-[#15693b]" weight="regular" aria-hidden="true" />
                <span className="hidden sm:inline">{roleDisplayName(selectedUserRole)}</span>
                <span className="sm:hidden">{ui.header.roleBtn}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleEnterDemo}
              aria-pressed={demoMode}
              aria-label={demoMode ? ui.header.exitDemo : ui.header.demo}
              title={demoMode ? ui.header.exitDemo : ui.header.demo}
              className={`pr-btn h-9 px-2 sm:px-3 rounded-[10px] border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                demoMode
                  ? 'bg-[#15693b] text-[#fdfbf7] border-[#15693b] hover:bg-[#115530]'
                  : 'bg-[#fdfbf7] text-[#1f1b16] border-[#1f1b16]/15 hover:bg-[#efe9df]'
              }`}
            >
              {demoMode ? (
                <>
                  <X className="w-3.5 h-3.5" weight="bold" />
                  <span className="hidden sm:inline">{ui.header.exitDemo}</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 text-[#5c5347]" weight="regular" />
                  <span className="hidden sm:inline">{ui.header.demo}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              aria-label={
                currentUser.isGuest
                  ? `${currentUser.displayName}`
                  : currentUser.displayName
              }
              title={currentUser.isGuest ? ui.roles.signUpInBtn : currentUser.displayName}
              className={`pr-btn h-9 px-2 sm:px-2.5 inline-flex items-center gap-1.5 rounded-[10px] border text-xs font-medium transition-colors ${
                currentUser.isGuest
                  ? 'border-[#1f1b16]/15 bg-[#fdfbf7] text-[#1f1b16] hover:bg-[#efe9df]'
                  : 'border-[#15693b]/35 bg-[#15693b]/10 text-[#15693b]'
              }`}
            >
              <UserCircle className="w-4 h-4 shrink-0" weight="regular" aria-hidden="true" />
              <span className="hidden sm:inline max-w-28 truncate">
                {currentUser.isGuest ? currentUser.displayName : currentUser.displayName.split(' ')[0]}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsModalOpen(true)}
              aria-label={ui.header.settings}
              title={ui.header.settings}
              className="pr-btn h-9 px-2 sm:px-2.5 inline-flex items-center gap-1.5 rounded-[10px] border border-[#1f1b16]/15 bg-[#fdfbf7] text-xs font-medium text-[#1f1b16] hover:bg-[#efe9df]"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#5c5347]" weight="regular" aria-hidden="true" />
              <span className="hidden sm:inline">{ui.header.settings}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Interactive Demo Scenario Bar (only shown when Demo Mode is active) */}
      {demoMode && (
        <div className="bg-[#1c1a18] text-[#efe9de] border-b border-[#efe9de]/10 no-print">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-medium text-[#4cc38a] mr-1">
                {ui.header.demoScenariosLabel}
              </span>
              {(
                [
                  { id: 'normal', label: ui.header.scenarios.normal },
                  { id: 'unsafe_listing', label: ui.header.scenarios.unsafe_listing },
                  { id: 'no_volunteer', label: ui.header.scenarios.no_volunteer },
                  { id: 'hub_reject', label: ui.header.scenarios.hub_reject },
                  { id: 'poor_connectivity', label: ui.header.scenarios.poor_connectivity },
                ] as const
              ).map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => loadDemoScenario(sc.id)}
                  className={`h-8 px-2.5 rounded-lg text-xs font-medium transition-colors ${
                    activeScenario === sc.id
                      ? 'bg-[#15693b] text-[#fdfbf7]'
                      : 'bg-[#262421] text-[#efe9de] hover:bg-[#34302b]'
                  }`}
                >
                  {sc.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleExitDemo}
              className="text-xs text-[#aaa398] hover:text-[#fdfbf7] underline underline-offset-2"
            >
              {ui.header.returnToReal}
            </button>
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <main
        id="main-content"
        tabIndex={-1}
        key={demoMode ? `demo-${activeRole}` : selectedUserRole ? `${selectedUserRole}-${activeRole}` : 'role-picker'}
        className={`flex-1 overflow-x-hidden w-full mx-auto px-3 sm:px-6 pr-enter focus:outline-none ${
          !demoMode && !selectedUserRole
            ? 'max-w-7xl py-3 sm:py-5 pb-5 flex flex-col'
            : 'max-w-6xl py-6 sm:py-8 pb-24 lg:pb-12'
        }`}
      >
        {!demoMode && !selectedUserRole ? (
          <RoleSelectorScreen
            language={language}
            currentUser={currentUser}
            activeBatchCount={liveDonations.length}
            unreadVolunteerAlerts={unreadVolunteerMessagesCount}
            unreadReceiverAlerts={unreadReceiverAlertsCount}
            pendingHubAlerts={pendingHubAcceptCount}
            areaLabel={shortArea}
            onSelectRole={handleSelectUserRole}
            onOpenAuth={() => setAuthModalOpen(true)}
            onOpenCommunity={() => {
              setSelectedUserRole('donor');
              setActiveRole('community');
            }}
            onOpenLeaderboard={() => {
              setSelectedUserRole('donor');
              setActiveRole('leaderboard');
            }}
            onOpenSettings={() => setSettingsModalOpen(true)}
            onStartDemo={handleEnterDemo}
          />
        ) : (
          <>
            {/* Active Batches Switcher when batches exist */}
            {liveDonations.length > 0 && (
              <div className="mb-6 flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[#5e554a] mr-1">
                  Active batches ({liveDonations.length}):
                </span>
                {liveDonations.map((batch) => {
                  const selected = activeDonation?.id === batch.id;
                  const batchAccess = getAccessibility(batch);
                  return (
                    <div
                      key={batch.id}
                      className={`inline-flex items-center rounded-lg border text-xs overflow-hidden max-w-full ${
                        selected
                          ? 'border-[#15693b] bg-[#15693b]/10 text-[#15693b]'
                          : !batchAccess.accessible
                          ? 'border-[#1f1b16]/10 bg-[#efe9df] text-[#7b7266]'
                          : 'border-[#1f1b16]/10 bg-[#fdfbf7] text-[#5e554a]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setWorkingState((prev) => ({ ...prev, activeDonationId: batch.id }))
                        }
                        className="h-8 px-2.5 sm:px-3 font-medium truncate max-w-[220px] sm:max-w-56"
                      >
                        {batch.title} ·{' '}
                        {!batchAccess.accessible
                          ? `Far (${batchAccess.distanceKm ? `${batchAccess.distanceKm} km` : 'out of area'})`
                          : batch.stage === 'searching_matches'
                          ? 'Preparing'
                          : batch.stage === 'awaiting_hub_allocation'
                          ? 'Hub check-in'
                          : batch.stage === 'awaiting_receiver'
                          ? 'Waiting outsider'
                          : batch.stage === 'offered_to_volunteer'
                          ? batch.volunteerAccepted && batch.hubAccepted === false
                            ? 'Pending Hub'
                            : 'Waiting volunteer'
                          : batch.stage === 'picked_up'
                          ? 'On the way'
                          : batch.stage === 'arrived_at_hub'
                          ? 'At Hub'
                          : batch.stage === 'ready_for_neighbour'
                          ? 'Ready for pickup'
                          : batch.stage === 'collected'
                          ? 'All picked up'
                          : batch.stage === 'escalated_to_hub'
                          ? 'Hub pickup'
                          : 'Not safe'}
                      </button>
                      {!demoMode && (
                        <button
                          type="button"
                          onClick={() => handleRemoveBatch(batch.id)}
                          aria-label={`Remove ${batch.title}`}
                          className="h-8 w-7 inline-flex items-center justify-center border-l border-[#1f1b16]/10 hover:text-[#dc2626]"
                        >
                          <Trash className="w-3.5 h-3.5" weight="regular" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {activeRole === 'donor' && (
              <DonorScreen
                t={t}
                demoMode={demoMode}
                draft={draft}
                activeDonation={activeDonation}
                assignedVolunteer={assignedVolunteerForActive}
                hasLastPost={Boolean(workingState.lastPostedDraft)}
                hasPostedCurrent={
                  hasPostedCurrent &&
                  (!activeDonation?.donorUserId ||
                    demoMode ||
                    activeDonation.donorUserId === currentUser.id)
                }
                lastPostedTitle={workingState.lastPostedDraft?.title}
                onUpdateDraft={handleUpdateDraft}
                onSelectPreset={handleSelectPreset}
                onToggleDietaryTag={handleToggleDietaryTag}
                onRepeatLastPost={handleRepeatLastPost}
                onSubmitPost={handleSubmitPost}
                onStartNewPost={() => {
                  setDraft((prev) => ({
                    ...EMPTY_DRAFT,
                    donorName: prev.donorName,
                    donorSource: prev.donorSource,
                  }));
                  setHasPostedCurrent(false);
                }}
                onGoToVolunteer={() => navigateToRole('volunteer')}
              />
            )}

            {activeRole === 'volunteer' && (
              <VolunteerScreen
                t={t}
                donation={activeDonation}
                currentUserId={demoMode ? undefined : currentUser.id}
                accessibleInfo={activeDonation ? getAccessibility(activeDonation) : undefined}
                userAreaLabel={userLocation.areaLabel}
                onOpenLocationModal={() => setLocationModalOpen(true)}
                volunteers={workingState.volunteers}
                forecasts={workingState.forecasts}
                pledgedForecastIds={workingState.pledgedForecastIds}
                gpsError={gpsError}
                onToggleChecklist={handleTogglePickupChecklist}
                onVerifyPickupWithAi={handleVerifyPickupWithAi}
                onAcceptLeg={handleAcceptLeg}
                onDeclineLeg={handleDeclineLeg}
                onArrivedAtPickup={handleVolunteerArrivedAtPickup}
                onStartDropoffDrive={handleVolunteerStartDropoffDrive}
                onCompleteDropoff={handleCompleteDropoff}
                onMarkMessageRead={handleMarkMessageRead}
                onAcceptOutsiderDelivery={handleAcceptOutsiderDelivery}
                onDeclineOutsiderDelivery={handleDeclineOutsiderDelivery}
                onCompleteOutsiderDelivery={handleCompleteOutsiderDelivery}
                onMarkOutsiderMessageRead={handleMarkOutsiderMessageRead}
                onToggleRealGps={handleToggleRealGps}
                onTogglePledge={handleTogglePledge}
                onAddForecast={handleAddForecast}
                onAddVolunteer={handleAddVolunteer}
                onGoToDonor={() => navigateToRole('donor')}
                onGoToHub={() => navigateToRole('hub')}
                onStartDemo={handleEnterDemo}
              />
            )}

            {activeRole === 'hub' && (
              <HubScreen
                t={t}
                donation={activeDonation}
                accessibleInfo={activeDonation ? getAccessibility(activeDonation) : undefined}
                userAreaLabel={userLocation.areaLabel}
                userHubName={userLocation.hubName}
                onOpenLocationModal={() => setLocationModalOpen(true)}
                onToggleHubCheck={handleToggleHubChecklist}
                onVerifyHubWithAi={handleVerifyHubWithAi}
                onChangeReceivedPortions={(n) =>
                  updateActiveDonation((d) => ({ ...d, portionsConfirmed: n }))
                }
                onMarkArrivedAtHub={handleMarkArrivedAtHub}
                onHubAcceptDonation={handleHubAcceptDonation}
                onConfirmCheckIn={handleConfirmCheckIn}
                onRejectCheckIn={handleRejectCheckIn}
                onHandOutByCode={handleHandOutByCode}
                onGoToDonor={() => navigateToRole('donor')}
                onGoToNeighbour={() => navigateToRole('neighbour')}
                onGoToCommunity={() => navigateToRole('community')}
                onStartDemo={handleEnterDemo}
              />
            )}

            {activeRole === 'neighbour' && (
              <NeighbourScreen
                t={t}
                language={language}
                onChangeLanguage={setLanguage}
                donation={activeDonation}
                currentUserId={demoMode ? undefined : currentUser.id}
                accessibleInfo={activeDonation ? getAccessibility(activeDonation) : undefined}
                userAreaLabel={userLocation.areaLabel}
                onOpenLocationModal={() => setLocationModalOpen(true)}
                assignedVolunteer={assignedVolunteerForActive}
                neighbourDietaryPrefs={workingState.neighbourDietaryPrefs}
                onToggleDietaryPref={(tag) =>
                  setWorkingState((prev) => ({
                    ...prev,
                    neighbourDietaryPrefs: prev.neighbourDietaryPrefs.includes(tag)
                      ? prev.neighbourDietaryPrefs.filter((x) => x !== tag)
                      : [...prev.neighbourDietaryPrefs, tag],
                  }))
                }
                onMarkOnMyWay={handleMarkOnMyWay}
                onAcceptPortion={handleReceiverAcceptPortion}
                onRequestOutsiderDelivery={handleRequestOutsiderDelivery}
                onPassItOn={handlePassItOn}
                onSendSmsReply={(r) => (r === '1' ? handleMarkOnMyWay() : handlePassItOn())}
                onGoToDonor={() => navigateToRole('donor')}
                onGoToHub={() => navigateToRole('hub')}
                onGoToCommunity={() => navigateToRole('community')}
                onStartDemo={handleEnterDemo}
              />
            )}

            {activeRole === 'community' && (
              <CommunityScreen
                t={t}
                gamification={gamification}
                donations={liveDonations}
                leaderboard={upsertLeaderboardEntry(
                  workingState.leaderboard,
                  buildLeaderboardEntryForUser(
                    currentUser,
                    workingState.totalPoints,
                    workingState.streakDays,
                    gamification.badges.filter((b) => b.earned).length
                  )
                )}
                currentUserId={currentUser.id}
                activeDonation={activeDonation}
                volunteerName={
                  !currentUser.isGuest
                    ? currentUser.displayName
                    : activeVolunteer?.name || currentUser.displayName
                }
                areaLabel={shortArea}
                onCompleteLesson={() =>
                  setWorkingState((prev) => ({
                    ...prev,
                    foodHandlingLessonDone: true,
                    volunteers: rankVolunteerCandidates(
                      prev.volunteers.map((v) =>
                        v.isUserProfile ? { ...v, hasFoodHandlingBadge: true } : v
                      ),
                      activeDonation?.foodCategory || 'cooked',
                      activeDonation?.declinedVolunteerIds || []
                    ),
                  }))
                }
              />
            )}

            {activeRole === 'leaderboard' && (
              <LeaderboardScreen
                leaderboard={upsertLeaderboardEntry(
                  workingState.leaderboard,
                  buildLeaderboardEntryForUser(
                    currentUser,
                    workingState.totalPoints,
                    workingState.streakDays,
                    gamification.badges.filter((b) => b.earned).length
                  )
                )}
                currentUserId={currentUser.id}
                areaLabel={shortArea}
                onGoToCommunity={() => navigateToRole('community')}
                onGoToShareFood={() => navigateToRole('donor')}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile & Tablet Bottom Navigation Bar */}
      {visibleNavItems.length > 0 && (
        <nav
          aria-label="Mobile navigation"
          className={`lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#fdfbf7] border-t border-[#1f1b16]/10 grid pb-[env(safe-area-inset-bottom)] no-print ${
            visibleNavItems.length === 2
              ? 'grid-cols-2'
              : visibleNavItems.length === 3
              ? 'grid-cols-3'
              : 'grid-cols-6'
          }`}
        >
          {visibleNavItems.map(({ id, label, Icon }) => {
            const active = activeRole === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveRole(id)}
                aria-current={active ? 'page' : undefined}
                className={`h-14 py-2 px-1 flex flex-col items-center justify-center gap-0.5 text-xs font-medium transition-colors ${
                  active
                    ? 'text-[#15693b] border-t-2 border-[#15693b] bg-[#15693b]/5'
                    : 'text-[#5e554a] border-t-2 border-transparent'
                }`}
              >
                <div className="relative">
                  <Icon className="w-4 h-4" weight="regular" />
                  {id === 'volunteer' && unreadVolunteerMessagesCount > 0 && (
                    <span
                      className="absolute -top-1 -right-2 min-w-[14px] h-[14px] px-0.5 rounded-full bg-[#15693b] text-[#fdfbf7] text-[9px] font-mono flex items-center justify-center"
                      aria-hidden="true"
                    >
                      {unreadVolunteerMessagesCount}
                    </span>
                  )}
                </div>
                <span className="truncate max-w-full">{label}</span>
              </button>
            );
          })}
        </nav>
      )}

      <AuthModal
        isOpen={authModalOpen}
        currentUser={currentUser}
        defaultRole={selectedUserRole || undefined}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      <LocationModal
        isOpen={locationModalOpen}
        currentLocation={userLocation}
        detecting={detectingLocation}
        errorMessage={locationError}
        onClose={() => setLocationModalOpen(false)}
        onAutoDetect={() => void handleAutoDetectLocation(true)}
        onSelectManual={handleSelectManualLocation}
      />

      <SettingsModal
        isOpen={settingsModalOpen}
        language={language}
        themeMode={themeMode}
        resolvedDark={resolvedDark}
        largeText={largeText}
        highContrast={highContrast}
        lowDataMode={lowDataMode}
        onClose={() => setSettingsModalOpen(false)}
        onChangeLanguage={(lang) => {
          setLanguage(lang);
          setAnnouncement(`Language changed to ${lang}`);
        }}
        onChangeTheme={(mode) => {
          setThemeMode(mode);
          setAnnouncement(`Theme set to ${mode}`);
        }}
        onToggleLargeText={() =>
          setLargeText((v) => {
            const next = !v;
            setAnnouncement(next ? 'Bigger text enabled' : 'Bigger text disabled');
            return next;
          })
        }
        onToggleHighContrast={() =>
          setHighContrast((v) => {
            const next = !v;
            setAnnouncement(next ? 'High contrast enabled' : 'High contrast disabled');
            return next;
          })
        }
        onToggleLowData={() =>
          setLowDataMode((v) => {
            const next = !v;
            setAnnouncement(next ? 'Save mobile data enabled' : 'Save mobile data disabled');
            return next;
          })
        }
      />
      <CelebrationToast event={celebration} onDismiss={() => setCelebration(null)} />
    </div>
    </LanguageProvider>
  );
}

export default App;
