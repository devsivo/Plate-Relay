import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  CaretDown,
  Check,
  SlidersHorizontal,
  UserCircle,
  Flame,
  Trophy,
  House,
  ChartBar,
  GlobeHemisphereWest,
} from '@phosphor-icons/react';
import type {
  CelebrationEvent,
  DietaryTag,
  DonorDraft,
  GamificationState,
  Language,
  LeaderboardEntry,
  RelayDonation,
  RoleTab,
  SurplusForecast,
  VolunteerCandidate,
} from './types';
import { MAX_MEALS, MINUTE_MS, readDonorInputs } from './logic/numberInputs';
import { getRoleMeals, isTask, canReserve } from './logic/relayTasks';
import { relayGuide } from './data/relayGuide';
import { MealSwitcher } from './components/RelayGuide';
import { TRANSLATIONS } from './data/translations';
import { INITIAL_BADGES } from './data/mockData';
import {
  computeLiveClockState,
  isWithinSafetyWindow,
  deriveSafetyFlags,
  evaluateSafetyRules,
  formatClockTime,
  createDonationId,
  generateUniquePassCode,
  getActivePlatePass,
  rankVolunteerCandidates,
} from './logic/safetyAndMatching';
import {
  canRequestHomeDelivery,
  collectHomeDelivery,
  hasHomeDeliveryOffer,
  getAvailableReceiverPortions,
  getDispatchableHomeDeliveryPass,
  getHomeDeliveryPass,
  getReceiverPlatePass,
  getUnreservedHubPortions,
  isOpenPlatePass,
  isReservedPlatePass,
  isWithCourier,
  reconcileHubReservations,
  trimUnreservedPlatePasses,
} from './logic/platePass';
const VOLUNTEER_INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000;
const VOLUNTEER_MOVEMENT_THRESHOLD_METERS = 25;

const DonorScreen = lazy(() => import('./components/DonorScreen').then((module) => ({ default: module.DonorScreen })));
const VolunteerScreen = lazy(() => import('./components/VolunteerScreen').then((module) => ({ default: module.VolunteerScreen })));
const HubScreen = lazy(() => import('./components/HubScreen').then((module) => ({ default: module.HubScreen })));
const NeighbourScreen = lazy(() => import('./components/NeighbourScreen').then((module) => ({ default: module.NeighbourScreen })));
const CommunityScreen = lazy(() => import('./components/CommunityScreen').then((module) => ({ default: module.CommunityScreen })));
const LeaderboardScreen = lazy(() => import('./components/LeaderboardScreen').then((module) => ({ default: module.LeaderboardScreen })));
import { LocationModal } from './components/LocationModal';
import { PlateRelayLogo } from './components/PlateRelayLogo';
import {
  RoleSelectorScreen,
  type OperationalRole,
} from './components/RoleSelectorScreen';
import { SettingsModal, type ThemeMode } from './components/SettingsModal';
import { AuthModal } from './components/AuthModal';
import { toast, Toaster } from './components/ui/rar-toast';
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
  getDonationPickupCoordinates,
  getDonationHubCoordinates,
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
  relayContentSignature,
  pushServerRelayState,
  saveSharedNetworkLocal,
  saveUserProfileState,
  stripDemoVolunteers,
  subscribeSharedNetwork,
  upsertIndividualVolunteer,
  upsertLeaderboardEntry,
  type SharedNetworkState,
} from './logic/networkState';

const DEFAULT_LOCATION: ResolvedLocation = {
  areaLabel: 'University of Moratuwa · Katubedda',
  hubName: 'University of Moratuwa Community Hub',
  distanceMeters: 500,
  source: 'manual',
  lat: 6.79719,
  lng: 79.90109,
};

const EMPTY_DRAFT: DonorDraft = {
  donorName: '',
  title: '',
  foodCategory: 'unselected',
  donorSource: 'unselected',
  elapsedMinutesInput: '',
  keptTempControlled: false,
  dietaryTags: [],
  photoDataUrl: undefined,
  containerSealedConfirmed: false,
  presetId: 'custom_upload',
};

interface WorkingState {
  donations: RelayDonation[];
  deletedDonationIds: string[];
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
  foodHandlingLessonCompletedAtMs: number | null;
  earnedBadgeIds?: string[];
  leaderboard: LeaderboardEntry[];
  pendingCelebration?: CelebrationEvent;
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
      Boolean(currentUserId) &&
      d.acceptedReceiverUserId === currentUserId &&
      (d.receiverDecision === 'accepted_full' ||
        d.receiverDecision === 'accepted_small' ||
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

function loadWorkingStateForUser(user: UserAccount, areaLabel = 'Katubedda'): WorkingState {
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
    deletedDonationIds: shared.deletedDonationIds,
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
    foodHandlingLessonCompletedAtMs: profile.foodHandlingLessonCompletedAtMs,
    earnedBadgeIds: profile.earnedBadgeIds,
    leaderboard,
  };
}

function loadSavedDonorDraft(userId: string, fallback: DonorDraft): DonorDraft {
  try {
    const raw = localStorage.getItem(`plate_relay_donor_draft_v1_${userId}`);
    if (!raw) return fallback;
    const saved = JSON.parse(raw) as Partial<DonorDraft>;
    // Older drafts may carry a temperature history guessed from the photo.
    if (!('elapsedMinutesInput' in saved)) saved.keptTempControlled = false;
    return { ...fallback, ...saved };
  } catch {
    return fallback;
  }
}

function loadSavedLocation(): ResolvedLocation | null {
  try {
    const raw = localStorage.getItem('plate_relay_location');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ResolvedLocation;
    if (parsed?.areaLabel && parsed?.hubName) {
      // Move the old built-in Jaffna demo location to the Moratuwa hub.
      if (
        parsed.hubName.toLowerCase().includes('jaffna') ||
        parsed.hubName.toLowerCase().includes('nallur') ||
        parsed.hubName.toLowerCase().includes('moratuwa town') ||
        parsed.hubName.toLowerCase() === 'moratuwa community hub'
      ) {
        return { ...DEFAULT_LOCATION };
      }
      return parsed;
    }
  } catch {
  }
  return null;
}

const OPERATIONAL_ROLE_IDS: readonly OperationalRole[] = [
  'donor',
  'volunteer',
  'hub',
  'neighbour',
];

interface AppRoute {
  selectedUserRole: OperationalRole | null;
  activeRole: RoleTab;
}

function getOperationalRoleFromPath(segment: string): OperationalRole | null {
  if (segment === 'receiver' || segment === 'neighbour') return 'neighbour';
  return OPERATIONAL_ROLE_IDS.includes(segment as OperationalRole)
    ? (segment as OperationalRole)
    : null;
}

function getRouteSegmentForRole(role: OperationalRole): string {
  return role === 'neighbour' ? 'receiver' : role;
}

function getAppRouteFromPath(pathname: string): AppRoute {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0) {
    return { selectedUserRole: null, activeRole: 'donor' };
  }

  if (segments.length === 1 && segments[0] === 'impact') {
    return { selectedUserRole: 'donor', activeRole: 'community' };
  }
  if (segments.length === 1 && segments[0] === 'leaderboard') {
    return { selectedUserRole: 'donor', activeRole: 'leaderboard' };
  }
  if (segments.length === 1 && segments[0] === 'community') {
    return { selectedUserRole: 'donor', activeRole: 'community' };
  }

  const role = getOperationalRoleFromPath(segments[0]);
  if (!role) {
    return { selectedUserRole: null, activeRole: 'donor' };
  }

  if (
    segments.length === 2 &&
    (segments[1] === 'community' || segments[1] === 'leaderboard')
  ) {
    return {
      selectedUserRole: role,
      activeRole: segments[1],
    };
  }

  if (segments.length === 1) {
    return { selectedUserRole: role, activeRole: role };
  }

  return { selectedUserRole: null, activeRole: 'donor' };
}

function isSupportedAppPath(pathname: string): boolean {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0) return true;
  if (segments.length === 1 && ['impact', 'community', 'leaderboard'].includes(segments[0])) return true;

  const role = getOperationalRoleFromPath(segments[0]);
  if (!role) return false;

  return (
    segments.length === 1 ||
    (segments.length === 2 &&
      (segments[1] === 'community' || segments[1] === 'leaderboard'))
  );
}

function getPathForAppRoute(
  selectedUserRole: OperationalRole | null,
  activeRole: RoleTab
): string {
  if (!selectedUserRole) return '/';
  if (selectedUserRole === 'donor' && activeRole === 'community') return '/impact';
  if (selectedUserRole === 'donor' && activeRole === 'leaderboard') return '/leaderboard';
  const rolePath = getRouteSegmentForRole(selectedUserRole);
  if (activeRole === selectedUserRole) return `/${rolePath}`;
  return `/${rolePath}/${activeRole}`;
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
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const [languageTransitioning, setLanguageTransitioning] = useState(false);
  const [screenTransitioning, setScreenTransitioning] = useState(false);
  const languageTransitionTimer = useRef<number | null>(null);
  const languageMenuRef = useRef<HTMLDivElement | null>(null);
  const [selectedUserRole, setSelectedUserRole] = useState<OperationalRole | null>(
    () => getAppRouteFromPath(window.location.pathname).selectedUserRole
  );
  const [activeRole, setActiveRole] = useState<RoleTab>(
    () => getAppRouteFromPath(window.location.pathname).activeRole
  );
  const previousRouteKey = useRef(`${selectedUserRole ?? 'home'}:${activeRole}`);
  const mainRef = useRef<HTMLElement | null>(null);
  const focusMainAfterNavigation = useRef(false);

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

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );

  const [userLocation, setUserLocation] = useState<ResolvedLocation>(
    () => loadSavedLocation() || DEFAULT_LOCATION
  );
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [currentUser, setCurrentUser] = useState<UserAccount>(() =>
    getInitialSessionUser()
  );

  const [workingState, setWorkingState] = useState<WorkingState>(() =>
    loadWorkingStateForUser(currentUser)
  );
  const [draft, setDraft] = useState<DonorDraft>(() =>
    loadSavedDonorDraft(currentUser.id, {
      ...EMPTY_DRAFT,
      donorName:
        currentUser.kitchenName ||
        currentUser.displayName ||
        workingState.lastPostedDraft?.donorName ||
        '',
    })
  );
  const [hasPostedCurrent, setHasPostedCurrent] = useState<boolean>(false);

  const t = TRANSLATIONS[language];

  useEffect(() => {
    const handlePopState = () => {
      const route = getAppRouteFromPath(window.location.pathname);
      focusMainAfterNavigation.current = true;
      setSelectedUserRole(route.selectedUserRole);
      setActiveRole(route.activeRole);
    };

    const previousScrollRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.history.scrollRestoration = previousScrollRestoration;
    };
  }, []);

  useEffect(() => {
    const nextPath = getPathForAppRoute(selectedUserRole, activeRole);
    const currentPath = window.location.pathname;

    if (!isSupportedAppPath(currentPath)) {
      window.history.replaceState({ plateRelayRoute: true }, '', nextPath);
      return;
    }

    const currentRoute = getAppRouteFromPath(currentPath);
    const canonicalCurrentPath = getPathForAppRoute(
      currentRoute.selectedUserRole,
      currentRoute.activeRole
    );

    if (canonicalCurrentPath !== currentPath) {
      window.history.replaceState({ plateRelayRoute: true }, '', canonicalCurrentPath);
    }

    if (canonicalCurrentPath !== nextPath) {
      window.history.pushState({ plateRelayRoute: true }, '', nextPath);
    }
  }, [selectedUserRole, activeRole]);

  useEffect(() => {
    const routeKey = `${selectedUserRole ?? 'home'}:${activeRole}`;
    if (previousRouteKey.current === routeKey) return;
    previousRouteKey.current = routeKey;
    setScreenTransitioning(true);
    const timer = window.setTimeout(() => setScreenTransitioning(false), 280);
    return () => window.clearTimeout(timer);
  }, [selectedUserRole, activeRole]);

  useEffect(() => {
    focusMainAfterNavigation.current = false;
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    mainRef.current?.focus({ preventScroll: true });
  }, [selectedUserRole, activeRole]);

  useEffect(() => {
    const handleOnline = () => {
      lastRemoteSigRef.current = '';
      setIsOnline(true);
    };
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    setIsOnline(navigator.onLine);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  // Reassign inactive volunteers only before food pickup/handover.
  useEffect(() => {
    const timedOutIds = new Set(
      workingState.donations
        .filter((donation) => {
          const tracking = donation.liveTracking;
          const beforePickup =
            donation.volunteerAccepted === true &&
            Boolean(donation.assignedVolunteerId) &&
            Boolean(tracking?.active) &&
            !donation.volunteerPickedUp &&
            !donation.donorHandedOver &&
            donation.deliveryPhase !== 'to_dropoff' &&
            !['arrived_at_hub', 'ready_for_neighbour', 'collected', 'hub_rejected', 'blocked_unsafe', 'cancelled_expired'].includes(donation.stage);
          if (!beforePickup || !tracking) return false;
          const offline = nowMs - tracking.lastUpdatedMs >= VOLUNTEER_INACTIVITY_TIMEOUT_MS;
          const lastMovementMs = tracking.lastMovementMs ?? tracking.lastUpdatedMs;
          const stationary = tracking.usingRealGps &&
            nowMs - lastMovementMs >= VOLUNTEER_INACTIVITY_TIMEOUT_MS;
          return offline || stationary;
        })
        .map((donation) => donation.id)
    );

    if (timedOutIds.size === 0) return;

    setWorkingState((prev) => {
      const reassignedIds = new Set<string>();
      const donations = prev.donations.map((donation) => {
        if (
          !timedOutIds.has(donation.id) ||
          !donation.volunteerAccepted ||
          !donation.assignedVolunteerId ||
          !donation.liveTracking?.active ||
          donation.volunteerPickedUp ||
          donation.donorHandedOver ||
          donation.deliveryPhase === 'to_dropoff'
        ) return donation;

        const failedId = donation.assignedVolunteerId;
        const failedVolunteer = prev.volunteers.find((volunteer) => volunteer.id === failedId);
        const failedUserId = donation.volunteerUserId;
        const declinedIds = [...new Set([
          ...(donation.declinedVolunteerIds || []),
          failedId,
          ...(failedUserId ? ['vol-user-' + failedUserId] : []),
        ])];
        const ranked = rankVolunteerCandidates(prev.volunteers, donation.foodCategory, declinedIds);
        const nextVolunteer = ranked.find((volunteer) => volunteer.eligible) || null;
        reassignedIds.add(failedId);
        const nowLabel = formatClockTime(nowMs);
        const reason = nowMs - donation.liveTracking.lastUpdatedMs >= VOLUNTEER_INACTIVITY_TIMEOUT_MS
          ? 'stopped sending location updates for 15 minutes'
          : 'remained stationary for 15 minutes';
        const message = {
          id: 'msg-inactive-' + donation.id + '-' + nowMs,
          volunteerId: nextVolunteer?.id || 'vol-open',
          volunteerName: nextVolunteer?.name || 'Nearby Volunteers',
          timestamp: nowLabel,
          title: 'Delivery reassigned due to volunteer inactivity',
          body: nextVolunteer
            ? (failedVolunteer?.name || 'The assigned volunteer') + ' ' + reason + '. The delivery is now offered to ' + nextVolunteer.name + '.'
            : (failedVolunteer?.name || 'The assigned volunteer') + ' ' + reason + '. The delivery is open for another eligible volunteer.',
          read: false,
        };

        return {
          ...donation,
          assignedVolunteerId: nextVolunteer?.id || null,
          declinedVolunteerIds: declinedIds,
          volunteerAccepted: false,
          volunteerUserId: undefined,
          volunteerPickedUp: false,
          deliveryPhase: 'to_pickup' as const,
          stage: nextVolunteer ? ('offered_to_volunteer' as const) : ('escalated_to_hub' as const),
          legEtaMinutes: nextVolunteer?.etaMinutes ?? donation.legEtaMinutes,
          legDistanceKm: nextVolunteer?.distanceKm ?? donation.legDistanceKm,
          liveTracking: { ...donation.liveTracking, active: false, usingRealGps: false },
          pickupChecklist: { containerSealed: false, looksSmellsNormal: false, withinClock: false },
          volunteerMessages: [
            ...(donation.volunteerMessages || []).map((item) => ({ ...item, read: true })),
            message,
          ],
          handoverLog: appendLog(
            donation.handoverLog,
            'System Rule',
            'Plate Relay',
            'Volunteer assignment automatically reassigned',
            nextVolunteer
              ? reason + '. New offer sent to ' + nextVolunteer.name + '.'
              : reason + '. Delivery reopened for eligible volunteers and escalated to the Hub.'
          ),
        };
      });

      return {
        ...prev,
        volunteers: prev.volunteers.map((volunteer) =>
          reassignedIds.has(volunteer.id)
            ? { ...volunteer, acceptedThisSession: 'declined' as const }
            : volunteer
        ),
        donations,
      };
    });

    announceStatus('A volunteer was inactive for 15 minutes. The delivery has been reopened for another volunteer.', 'warning');
  }, [workingState.donations, workingState.volunteers, nowMs]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    setSystemPrefersDark(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolvedDark = themeMode === 'dark' || (themeMode === 'system' && systemPrefersDark);

  const [statusAnnouncement, setStatusAnnouncement] = useState('');

  const announceStatus = (
    message: string,
    type?: 'success' | 'error' | 'warning' | 'info',
    suppressToast = false
  ) => {
    setStatusAnnouncement(message);
    const resolvedType = type ?? (
      /cannot|failed|error|unable|not available/i.test(message) ? 'error' :
      /please wait|waiting|already|must |complete all|not yet/i.test(message) ? 'warning' :
      /confirmed|accepted|picked up|delivered|received|handed over|saved|created|earned|unlocked|enabled|disabled/i.test(message) ? 'success' :
      'info'
    );

    const isImportantSuccess = resolvedType === 'success' &&
      /food handover confirmed|picked up!|delivered|received|handed over|earned|unlocked|badge|reward|streak/i.test(message);
    if (!suppressToast && (resolvedType === 'error' || resolvedType === 'warning' || isImportantSuccess)) {
      toast[resolvedType](message);
    }
  };

  const lastCelebrationRef = useRef<CelebrationEvent | null>(null);

  useEffect(() => {
    const event = workingState.pendingCelebration;
    if (!event || lastCelebrationRef.current === event) return;
    lastCelebrationRef.current = event;
    showRewardToast(event);
  }, [workingState.pendingCelebration]);

  const showRewardToast = (event: CelebrationEvent) => {
    const details = [
      event.subtitle,
      event.pointsEarned > 0 ? '+' + event.pointsEarned + ' pts' : '',
      event.streakDays > 0 ? event.streakDays + '-day streak' : '',
      event.unlockedBadge ? '🏅 ' + event.unlockedBadge : '',
      event.unlockedGift ? '🎁 ' + event.unlockedGift : '',
      event.unlockedReward && !/bonus pts/i.test(event.unlockedReward) ? event.unlockedReward : '',
    ].filter(Boolean).join(' · ');
    toast.celebrate(event.title, details || 'Your kindness made a difference!');
  };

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
    }
  }, [language, themeMode, resolvedDark, largeText, highContrast, lowDataMode]);

  const [gpsError, setGpsError] = useState<string | null>(null);
  const lastRemoteSigRef = useRef<string>('');
  const networkHydratedRef = useRef<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem(`plate_relay_donor_draft_v1_${currentUser.id}`, JSON.stringify(draft));
    } catch {
    }
  }, [draft, currentUser.id]);

  useEffect(() => {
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
      foodHandlingLessonCompletedAtMs: workingState.foodHandlingLessonCompletedAtMs,
      earnedBadgeIds: workingState.earnedBadgeIds || [],
      activeDonationId: workingState.activeDonationId,
    });

    if (!networkHydratedRef.current) return;

    const myEntry = buildLeaderboardEntryForUser(
      currentUser,
      workingState.totalPoints,
      workingState.streakDays,
      (workingState.earnedBadgeIds || []).length
    );
    const nextLeaderboard = upsertLeaderboardEntry(workingState.leaderboard, myEntry);
    const localSnapshot = loadSharedNetworkState([]);
    const localCandidate = {
      version: 1,
      updatedAtMs: Date.now(),
      donations: workingState.donations,
      deletedDonationIds: workingState.deletedDonationIds,
      volunteers: stripDemoVolunteers(workingState.volunteers),
      forecasts: workingState.forecasts,
      leaderboard: nextLeaderboard,
    };
    const mergedPayload = mergeSharedNetworkStates(localSnapshot, localCandidate);
    const sig = relayContentSignature(mergedPayload);
    if (sig !== lastRemoteSigRef.current) {
      lastRemoteSigRef.current = sig;
      if (sig === relayContentSignature(localSnapshot)) return;
      saveSharedNetworkLocal(mergedPayload);
      void pushServerRelayState(mergedPayload);
    }
  }, [workingState, currentUser]);

  useEffect(() => {
    let disposed = false;
    const applyIncomingNetwork = (incoming: SharedNetworkState) => {
      if (disposed) return;
      const areaShort =
        userLocation.areaLabel.split('·').pop()?.trim() || userLocation.areaLabel;
      setWorkingState((prev) => {
        const myEntry = buildLeaderboardEntryForUser(
          currentUser,
          prev.totalPoints,
          prev.streakDays,
          (prev.earnedBadgeIds || []).length
        );
        const currentNetwork = {
          version: 1,
          updatedAtMs: Date.now(),
          donations: prev.donations,
          deletedDonationIds: prev.deletedDonationIds,
          volunteers: stripDemoVolunteers(prev.volunteers),
          forecasts: prev.forecasts,
          leaderboard: upsertLeaderboardEntry(prev.leaderboard, myEntry),
        };
        const merged = mergeSharedNetworkStates(
          currentNetwork,
          {
            ...incoming,
            deletedDonationIds: incoming.deletedDonationIds ?? [],
            volunteers: stripDemoVolunteers(incoming.volunteers),
            leaderboard: incoming.leaderboard || [],
          }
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

        if (merged.deletedDonationIds.length === prev.deletedDonationIds.length) {
          lastRemoteSigRef.current = relayContentSignature({
            ...merged, volunteers: mergedVolunteers, leaderboard: mergedLeaderboard,
          });
        }

        return {
          ...prev,
          donations: merged.donations,
          deletedDonationIds: merged.deletedDonationIds,
          activeDonationId: nextActiveId,
          volunteers: mergedVolunteers,
          forecasts: merged.forecasts,
          leaderboard: mergedLeaderboard,
        };
      });
    };

    const syncWithServer = async () => {
      if (!navigator.onLine) {
        if (!networkHydratedRef.current) {
          networkHydratedRef.current = true;
          setWorkingState((prev) => ({ ...prev }));
        }
        return;
      }
      const snapshot = await fetchServerRelayState();
      if (disposed) return;
      networkHydratedRef.current = true;
      if (!snapshot) return;

      const localSnapshot = loadSharedNetworkState([]);
      const merged = mergeSharedNetworkStates(snapshot, localSnapshot);
      if (relayContentSignature(merged) !== relayContentSignature(snapshot)) {
        const synced = await pushServerRelayState(merged);
        applyIncomingNetwork(synced ?? merged);
      } else {
        applyIncomingNetwork(snapshot);
      }
    };

    const unsub = subscribeSharedNetwork(applyIncomingNetwork);
    void syncWithServer();
    const poll = window.setInterval(() => void syncWithServer(), 15000);

    return () => {
      disposed = true;
      unsub();
      window.clearInterval(poll);
    };
  }, [currentUser, userLocation.areaLabel, isOnline]);

  const handleAuthSuccess = (nextUser: UserAccount, message: string) => {
    const areaShort =
      userLocation.areaLabel.split('·').pop()?.trim() || userLocation.areaLabel;
    networkHydratedRef.current = false;
    setCurrentUser(nextUser);
    setAuthModalOpen(false);
    announceStatus(message);
    setHasPostedCurrent(false);

    const nextState = loadWorkingStateForUser(nextUser, areaShort);
    setWorkingState(nextState);
    const name = nextUser.kitchenName || nextUser.displayName;
    if (nextUser.id !== currentUser.id) {
      setDraft(loadSavedDonorDraft(nextUser.id, { ...EMPTY_DRAFT, donorName: name }));
      setGpsError(null);
    } else {
      setDraft(prev => ({ ...prev, donorName: name }));
    }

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
    }
  };

  const locationRequest = useRef(0);
  const handleAutoDetectLocation = async (openPromptOnFail = true) => {
    const request = ++locationRequest.current;
    setDetectingLocation(true);
    setLocationError(null);
    try {
      const detected = await detectBrowserLocation(lowDataMode);
      if (request === locationRequest.current) applyLocation(detected);
    } catch {
      if (request !== locationRequest.current) return;
      setLocationError(
        'Could not get GPS automatically. Enter your area below or choose one.'
      );
      if (openPromptOnFail) {
        setLocationModalOpen(true);
      }
    } finally {
      if (request === locationRequest.current) setDetectingLocation(false);
    }
  };

  const handleSelectManualLocation = (input: string) => {
    locationRequest.current++;
    setDetectingLocation(false);
    const resolved = resolveManualLocation(input);
    applyLocation(resolved);
  };

  // Keep the shared app area fixed in Moratuwa. Volunteer live GPS is
  // requested separately by the volunteer tracking control.
  const liveDonations = useMemo(() => {
    return workingState.donations.map((d) => {
      const locked = d.stage === 'blocked_unsafe' || d.stage === 'hub_rejected' || d.stage === 'cancelled_expired';
      const live = computeLiveClockState(d.safeUntilMs, nowMs, locked);
      return {
        ...d,
        minutesRemaining: live.minutesRemaining,
        clockState: live.clockState,
        // Always derive the displayed deadline from the canonical timestamp.
        // Stored labels can become stale and diverge between role screens.
        safeUntilLabel: formatClockTime(d.safeUntilMs),
      };
    });
  }, [workingState.donations, nowMs]);

  const roleMeals = useMemo(() => getRoleMeals(
    liveDonations, currentUser.id, userLocation, workingState.neighbourDietaryPrefs,
    nowMs, workingState.activeDonationId
  ), [liveDonations, currentUser.id, userLocation, workingState.neighbourDietaryPrefs, nowMs, workingState.activeDonationId]);

  const homeTaskCounts = {
    donor: roleMeals.donor.filter(isTask).length,
    volunteer: roleMeals.volunteer.filter(isTask).length,
    hub: roleMeals.hub.filter(isTask).length,
    neighbour: roleMeals.neighbour.filter(isTask).length,
  };
  const options = selectedUserRole ? roleMeals[selectedUserRole] : [];
  const activeDonation = selectedUserRole
    ? (options.find(item => item.donation.id === workingState.activeDonationId) ?? options[0])?.donation ?? null
    : liveDonations.find(d => d.id === workingState.activeDonationId) ?? null;

  useEffect(() => {
    const expiredIds = liveDonations
      .filter((d) =>
        (!Number.isFinite(d.safeUntilMs) || nowMs >= d.safeUntilMs) &&
        !['blocked_unsafe', 'hub_rejected', 'collected', 'cancelled_expired'].includes(d.stage)
      )
      .map((d) => d.id);
    if (expiredIds.length === 0) return;

    setWorkingState((prev) => ({
      ...prev,
      donations: prev.donations.map((d) =>
        expiredIds.includes(d.id)
          ? {
              ...d,
              stage: 'cancelled_expired',
              volunteerAccepted: false,
              outsiderDeliveryStatus: 'none',
              liveTracking: d.liveTracking ? { ...d.liveTracking, active: false } : d.liveTracking,
              outsiderDeliveryTracking: d.outsiderDeliveryTracking
                ? { ...d.outsiderDeliveryTracking, active: false }
                : d.outsiderDeliveryTracking,
            }
          : d
      ),
    }));
    announceStatus('Food expired. The delivery has been automatically cancelled.');
  }, [liveDonations, nowMs, setWorkingState]);

  const shortArea =
    userLocation.areaLabel.split('·').pop()?.trim() || userLocation.areaLabel;

  const assignedVolunteerForActive = useMemo(() => {
    if (!activeDonation?.assignedVolunteerId) return null;
    return (
      workingState.volunteers.find((v) => v.id === activeDonation.assignedVolunteerId) || null
    );
  }, [activeDonation, workingState.volunteers]);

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
        (activeDonation.outsiderDeliveryStatus === 'accepted' || activeDonation.outsiderDeliveryStatus === 'picked_up') &&
        activeDonation.outsiderDeliveryTracking?.active
    );

    if (!activeDonation || (!leg1Active && !leg2Active)) {
      return;
    }

    const hubCoords = getDonationHubCoordinates(activeDonation);
    const pickupCoords = getDonationPickupCoordinates(activeDonation);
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
          if (
            (d.outsiderDeliveryStatus === 'accepted' || d.outsiderDeliveryStatus === 'picked_up') &&
            d.outsiderDeliveryTracking?.active
          ) {
            const isHeadingToHub = d.outsiderDeliveryStatus === 'accepted';
            const destLat = isHeadingToHub
              ? d.outsiderDeliveryTracking.dropoffLat ?? hubCoords.lat
              : d.outsiderDeliveryTracking.dropoffLat ?? d.outsiderDeliveryLat ?? outsiderFallbackCoords.lat;
            const destLng = isHeadingToHub
              ? d.outsiderDeliveryTracking.dropoffLng ?? hubCoords.lng
              : d.outsiderDeliveryTracking.dropoffLng ?? d.outsiderDeliveryLng ?? outsiderFallbackCoords.lng;
            const totalKm = Math.max(0.5, d.legDistanceKm * (isHeadingToHub ? 0.45 : 0.8));
            const totalEta = Math.max(3, Math.round(d.legEtaMinutes * (isHeadingToHub ? 0.4 : 0.8)));
            const nextPct = Math.min(100, d.outsiderDeliveryTracking.progressPct + (isHeadingToHub ? 12 : 14));
            const arrived = nextPct >= 100;
            const ratioRemaining = arrived ? 0 : Math.max(0.05, (100 - nextPct) / 100);
            const nextLat = arrived ? destLat : d.outsiderDeliveryTracking.lat + (destLat - d.outsiderDeliveryTracking.lat) * 0.3;
            const nextLng = arrived ? destLng : d.outsiderDeliveryTracking.lng + (destLng - d.outsiderDeliveryTracking.lng) * 0.3;
            const nextDist = arrived ? 0 : Number((totalKm * ratioRemaining).toFixed(2));
            const nextEta = arrived ? 0 : Math.max(1, Math.ceil(totalEta * ratioRemaining));
            const areaLabel = d.outsiderDeliveryArea || 'Receiver location';

            nextOutsiderTracking = {
              ...d.outsiderDeliveryTracking,
              lat: nextLat,
              lng: nextLng,
              locationLabel: arrived
                ? isHeadingToHub ? `Arrived at ${d.hubName}` : `Arrived near ${areaLabel}`
                : isHeadingToHub
                ? nextPct < 70 ? `Travelling to ${d.hubName}` : `Approaching ${d.hubName}`
                : nextPct < 40 ? `Left ${d.hubName} · En route to receiver` : `Approaching ${areaLabel}`,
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

  useEffect(() => {
    if (
      !activeDonation ||
      activeDonation.volunteerUserId !== currentUser.id ||
      (!activeDonation.volunteerAccepted && activeDonation.stage !== 'picked_up') ||
      !activeDonation.liveTracking?.usingRealGps
    ) {
      return;
    }
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGpsError('Geolocation is not supported on this browser.');
      return;
    }

    const hubCoords = getDonationHubCoordinates(activeDonation);
    const pickupCoords = getDonationPickupCoordinates(activeDonation);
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
                    lastMovementMs: haversineMeters(d.liveTracking.lat, d.liveTracking.lng, latitude, longitude) >= VOLUNTEER_MOVEMENT_THRESHOLD_METERS
                      ? now
                      : (d.liveTracking.lastMovementMs ?? d.liveTracking.lastUpdatedMs),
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
    activeDonation?.deliveryPhase,
    activeDonation?.volunteerUserId,
    currentUser.id,
    activeDonation?.liveTracking?.usingRealGps,
  ]);

  useEffect(() => {
    if (
      hasPostedCurrent &&
      activeDonation?.donorUserId === currentUser.id &&
      (activeDonation.stage === 'arrived_at_hub' ||
        activeDonation.stage === 'ready_for_neighbour' ||
        activeDonation.stage === 'collected')
    ) {
      setHasPostedCurrent(false);
      setDraft((prev) => ({
        ...EMPTY_DRAFT,
        donorName: prev.donorName,
      }));
    }
  }, [hasPostedCurrent, currentUser.id, activeDonation?.donorUserId, activeDonation?.stage]);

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
      currentUser.id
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
    stateOverride?: Partial<WorkingState> | ((current: WorkingState) => Partial<WorkingState> | null)
  ) => {
    setWorkingState((prev) => {
      const override = typeof stateOverride === 'function' ? stateOverride(prev) : stateOverride;
      if (override === null) return prev;
      const merged = override ? { ...prev, ...override } : prev;
      const previouslyEarned = new Set(merged.earnedBadgeIds || []);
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
        currentUser.id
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
        currentUser.id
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

      return {
        ...merged,
        totalPoints: reward.totalPoints,
        carePointsToday: reward.carePointsToday,
        carePointsDateKey: reward.carePointsDateKey,
        streakDays: reward.streakDays,
        lastActivityDateKey: reward.lastActivityDateKey,
        earnedBadgeIds: nextEarnedIds,
        leaderboard: updatedLeaderboard,
        pendingCelebration: reward.celebration,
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

  const handleConfirmDonorHandover = () => {
    if (!activeDonation || !isWithinSafetyWindow(activeDonation) || !activeDonation.volunteerAccepted || activeDonation.donorHandedOver) return;
    updateActiveDonation((d) => ({ ...d, donorHandedOver: true, handoverLog: appendLog(d.handoverLog, 'Donor', d.donorName, 'Handed over', `Donor physically handed ${d.title} to the assigned volunteer.`) }));
    announceStatus('Food handover confirmed. The volunteer can now confirm pickup.');
  };

  const handleUpdateDraft = (patch: Partial<DonorDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
    setHasPostedCurrent(false);
  };

  const handleRepeatLastPost = () => {
    if (!workingState.lastPostedDraft) return;
    setDraft({
      ...workingState.lastPostedDraft,
      elapsedMinutesInput: '',
      timeEnteredAtMs: undefined,
      keptTempControlled: false,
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

  // Move focus only after a local action replaces its controls, never on a network refresh.
  const focusNextStep = () => {
    window.requestAnimationFrame(() => {
      const main = mainRef.current;
      if (!main) return;
      main.scrollTop = 0;
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      (main.querySelector<HTMLElement>('[data-relay-guide]') ?? main).focus({ preventScroll: true });
    });
  };

  const handleSubmitPost = () => {
    const now = Date.now();
    const { portions, timing } = readDonorInputs(draft, now);
    if (portions === null || !timing) return;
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
      minutesSinceCooked: timing.elapsed,
      keptTempControlled: draft.keptTempControlled,
      aiFlags: flags,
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

    const cookedAtMs = timing.preparedAtMs;
    const safeUntilMs = timing.minuteStartMs + safety.minutesRemaining * MINUTE_MS;
    const deliverByMs = Math.min(safeUntilMs, now + 45 * MINUTE_MS);
    const cookedAtLabel = formatClockTime(cookedAtMs);
    const safeUntilLabel = formatClockTime(safeUntilMs);
    const batchId = createDonationId(now);

    const matchedDietary = draft.dietaryTags;
    const receiverAlias = `Neighbour #N-${11 + workingState.donations.length}`;
    const receiverDistance = Math.max(250, Math.round(DEFAULT_LOCATION.distanceMeters * 0.75));
    const nowTimeLabel = formatClockTime(now);
    // Keep each new donation tied to the same selected hub used by the Hub
    // workspace, so it appears in that Hub's incoming-food queue.
    const donorCoords = getPickupCoordinates(draft.donorName.trim(), userLocation.hubName);
    const hubCoords = getHubCoordinates(userLocation.hubName);

    const newDonation: RelayDonation = {
      id: batchId,
      createdAtMs: now,
      cookedAtMs,
      safeUntilMs,
      donorName: draft.donorName.trim(),
      donorArea: 'Katubedda · Moratuwa',
      donorLat: donorCoords.lat,
      donorLng: donorCoords.lng,
      donorSource: draft.donorSource,
      hubName: userLocation.hubName,
      hubArea: userLocation.areaLabel,
      hubLat: hubCoords.lat,
      hubLng: hubCoords.lng,
      hubDistanceMeters: userLocation.distanceMeters,
      title: draft.title.trim(),
      foodCategory: draft.foodCategory,
      portionsPosted: portions,
      portionsConfirmed: portions,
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
      donorUserId: currentUser.id,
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
          detail: `${portions} ${portions === 1 ? 'meal' : 'meals'} (${draft.title.trim()}).`,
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
            : `Sent to ${userLocation.hubName} to check in portions needed before notifying neighbours.`,
        },
      ],
    };

    if (!safety.isBlocked) {
      triggerReward(
        10,
        'Food shared!',
        `${newDonation.title} · ${userLocation.hubName}`,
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
    if (!safety.isBlocked) focusNextStep();
    announceStatus(
      safety.isBlocked
        ? `Batch blocked by safety rule: ${safety.blockReason}`
        : `Food posted. Hub will check in how many meals are needed for Hub use, then neighbours will be notified.`
    );
  };

  const updateActiveDonation = (updater: (current: RelayDonation) => RelayDonation) => {
    if (!activeDonation) return;
    setWorkingState((prev) => ({
      ...prev,
      donations: prev.donations.map((d) => (d.id === activeDonation.id ? updater(d) : d)),
    }));
  };

  const handleTogglePickupChecklist = (
    key: keyof RelayDonation['pickupChecklist'],
    checked: boolean
  ) => {
    updateActiveDonation((d) => ({
      ...d,
      pickupChecklist: {
        ...d.pickupChecklist,
        [key]: checked,
      },
    }));
  };

  const handleReceiverAcceptPortion = (
    decision: 'accepted_full' | 'accepted_small',
    customSmallPortions?: number
  ) => {
    if (!activeDonation) return;
    const now = Date.now();
    if (!isWithinSafetyWindow(activeDonation, now) || !canReserve(activeDonation, currentUser.id)) return;
    const existingClaims = activeDonation.receiverClaims || [];
    const remainingAvailable = getAvailableReceiverPortions(activeDonation);
    if (remainingAvailable <= 0) {
      announceStatus('All outsider meals in this batch have already been claimed by neighbours.');
      return;
    }

    const nowLabel = formatClockTime(now);
    const chosenPortions =
      decision === 'accepted_full'
        ? remainingAvailable
        : Math.max(
            1,
            Math.min(
              remainingAvailable,
              Math.floor(customSmallPortions ?? remainingAvailable / 2)
            )
          );

    const existingCodes = new Set(
      workingState.donations.flatMap((d) => [
        ...d.platePasses.map((p) => p.code),
        ...(d.receiverClaims || []).map((c) => c.passCode),
      ])
    );
    const myPassCode = generateUniquePassCode(existingCodes);
    const newClaim = {
      userId: currentUser.id,
      userName: currentUser.displayName,
      decision,
      portions: chosenPortions,
      passCode: myPassCode,
      claimedAtMs: now,
    };
    const nextClaims = [...existingClaims, newClaim];
    const totalRequested = nextClaims.reduce((sum, c) => sum + c.portions, 0);
    const newPass = {
      code: myPassCode,
      portions: chosenPortions,
      status: 'active' as const,
      neighbourAlias: currentUser.displayName,
      userId: currentUser.id,
      issuedAtMs: now,
    };

    const ranked = rankVolunteerCandidates(
      workingState.volunteers,
      activeDonation.foodCategory,
      activeDonation.declinedVolunteerIds
    );
    const firstEligible =
      ranked.find(
        (v) =>
          v.eligible &&
          checkPlacesAccessible(
            { areaLabel: v.area },
            { hubName: activeDonation.hubName, areaLabel: activeDonation.donorArea }
          ).accessible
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
      donations: prev.donations.map((d) => {
        if (d.id !== activeDonation.id) return d;
        const platePasses = [...d.platePasses, newPass];
        return {
          ...d,
          receiverDecision: decision,
          requestedPortions: totalRequested,
          acceptedReceiverUserId: currentUser.id,
          receiverClaims: nextClaims,
          platePasses: d.stage === 'ready_for_neighbour'
            ? trimUnreservedPlatePasses({ ...d, receiverClaims: nextClaims, platePasses })
            : platePasses,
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
            `${chosenPortions} portions reserved at ${d.hubName}.`
          ),
        };
      }),
    }));

    announceStatus(`Reserved ${chosenPortions} meals for pickup at ${activeDonation.hubName}.`);
  };

  const handleHubAcceptDonation = (hubOwnNeeded = 0) => {
    if (!activeDonation || !isWithinSafetyWindow(activeDonation)) return;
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
          checkPlacesAccessible(
            { areaLabel: v.area },
            { hubName: activeDonation.hubName, areaLabel: activeDonation.donorArea }
          ).accessible
      ) || null;
    const vol = workingState.volunteers.find((v) => v.id === activeDonation.assignedVolunteerId);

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
                ? `${safeHubOwn} for Hub · ${outsiderLeft} for neighbours to collect at Hub.`
                : `All ${safeHubOwn} for Hub.`
            }`,
            read: false,
          }
        : null;

    const receiverNotification =
      outsiderLeft > 0
        ? {
            id: `recv-msg-${now}`,
            title: `Food available: ${activeDonation.title} (${outsiderLeft} meals for neighbours)`,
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
    const hubCoords = getDonationHubCoordinates(activeDonation);
    const pickupCoords = getDonationPickupCoordinates(activeDonation);
    const startLat = userLocation.lat ?? (pickupCoords.lat - 0.006);
    const startLng = userLocation.lng ?? (pickupCoords.lng - 0.005);

    setWorkingState((prev) => ({
      ...prev,
      volunteers: ranked,
      donations: prev.donations.map((d) =>
        d.id === activeDonation.id
          ? {
              ...d,
              hubAccepted: true,
              hubUserId: currentUser.id,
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
                : 'offered_to_volunteer',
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
                  ? `Hub kept ${safeHubOwn} · Notified Volunteer & neighbours (${outsiderLeft} meals)`
                  : `Hub reserved all ${safeHubOwn} meals`,
                canStartTrackerNow
                  ? `Both Hub and ${vol?.name || 'Volunteer'} accepted. Navigating to pickup point!`
                  : outsiderLeft > 0
                  ? `Volunteer notified for Hub delivery & ${outsiderLeft} meals opened for neighbours.`
                  : 'Volunteer notified to deliver all portions to Hub.'
              ),
            }
          : d
      ),
    }));

    triggerReward(
      5,
      'Hub allocation saved!',
      `${safeHubOwn} · ${ui.hubExtra.mealsForHubLabel} · ${outsiderLeft} · ${ui.hubExtra.forOutsidersLabel}`
    );
    focusNextStep();
    announceStatus(
      outsiderLeft > 0
        ? `Hub reserved ${safeHubOwn} meals. Volunteer notified to deliver to Hub, and neighbours notified (${outsiderLeft} meals available).`
        : `Hub reserved all ${safeHubOwn} meals. Volunteer notified for Hub delivery.`
    );
  };

  const handleAcceptLeg = () => {
    if (!activeDonation || !isWithinSafetyWindow(activeDonation)) return;
    const now = Date.now();
    const myVol =
      workingState.volunteers.find((v) => v.userId === currentUser.id) ||
      workingState.volunteers.find((v) => v.id === activeDonation.assignedVolunteerId);
    const vol = myVol;
    const hubCoords = getDonationHubCoordinates(activeDonation);
    const pickupCoords = getDonationPickupCoordinates(activeDonation);
    const startLat = pickupCoords.lat - 0.006;
    const startLng = pickupCoords.lng - 0.005;
    const hubReady = activeDonation.hubAccepted === true;

    updateActiveDonation((d) => ({
      ...d,
      assignedVolunteerId: myVol ? myVol.id : d.assignedVolunteerId,
      volunteerUserId: currentUser.id,
      volunteerAccepted: true,
      deliveryPhase: 'to_pickup',
      stage: hubReady ? 'picked_up' : d.stage,
      volunteerMessages: (d.volunteerMessages || []).map((m) => ({ ...m, read: true })),
      liveTracking: {
            active: true,
            usingRealGps: true,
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
            lastMovementMs: now,
          },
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
    announceStatus(
      `Ride accepted! Allow location access to share your live position and live arrival estimates with ${activeDonation.donorName} and ${activeDonation.hubName}.`
    );
    triggerReward(
      5,
      'Ride accepted!',
      `Live location tracking starts automatically when you allow browser location access.`
    );
  };

  const handleVolunteerArrivedAtPickup = () => {
    if (!activeDonation || !isWithinSafetyWindow(activeDonation)) return;
    const now = Date.now();
    const vol = workingState.volunteers.find((v) => v.id === activeDonation.assignedVolunteerId);
    const pickupCoords = getDonationPickupCoordinates(activeDonation);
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
        relayGuide[language].pickupChecks
      ),
    }));
    announceStatus(relayGuide[language].pickupChecks);
  };

  const handleVolunteerStartDropoffDrive = () => {
    if (!activeDonation) {
      announceStatus('There is no active delivery to start.');
      return;
    }
    if (
      !activeDonation.donorHandedOver ||
      !activeDonation.pickupChecklist.containerSealed ||
      !activeDonation.pickupChecklist.looksSmellsNormal ||
      !isWithinSafetyWindow(activeDonation)
    ) {
      announceStatus(!activeDonation.donorHandedOver
        ? 'Wait for the donor to confirm Handed over before starting pickup.'
        : relayGuide[language].pickupChecks);
      return;
    }
    const now = Date.now();
    const vol = workingState.volunteers.find((v) => v.id === activeDonation.assignedVolunteerId);
    const hubCoords = getDonationHubCoordinates(activeDonation);
    const pickupCoords = getDonationPickupCoordinates(activeDonation);
    updateActiveDonation((d) => ({
      ...d,
      volunteerPickedUp: true,
      stage: 'picked_up',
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
        lastMovementMs: now,
      },
      handoverLog: appendLog(
        d.handoverLog,
        'Volunteer',
        vol ? vol.name : 'Volunteer',
        'Picked up',
        `Volunteer collected ${d.title} from ${d.donorName} and is travelling to ${d.hubName} (${d.legEtaMinutes} min).`
      ),
    }));
    announceStatus(`Food picked up! Google Maps route started to ${activeDonation.hubName}.`);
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

  const handleRequestOutsiderDelivery = (coords?: {
    lat?: number;
    lng?: number;
    areaNote?: string;
  }) => {
    if (!activeDonation || activeDonation.stage !== 'ready_for_neighbour') return;
    const now = Date.now();
    const pass = getReceiverPlatePass(activeDonation, currentUser.id);
    if (!pass || !canRequestHomeDelivery(activeDonation, currentUser.id, now)) return;
    const nowLabel = formatClockTime(now);
    const fallbackCoords = getPickupCoordinates(
      `outsider-${currentUser.id}`,
      activeDonation.hubName
    );
    const destLat = coords?.lat ?? fallbackCoords.lat;
    const destLng = coords?.lng ?? fallbackCoords.lng;
    const areaNote = coords?.areaNote?.trim() || shortArea;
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
      title: `Outsider home delivery needed: ${pass.portions} meals from ${activeDonation.hubName}`,
      body: `Receiver is unable to pick up ${activeDonation.title}. Pick up at ${activeDonation.hubName} and deliver to outsider (${areaNote}).`,
      read: false,
    };

    updateActiveDonation((d) => {
      const latestPass = getReceiverPlatePass(d, currentUser.id);
      if (latestPass?.code !== pass.code || !canRequestHomeDelivery(d, currentUser.id, now)) return d;
      return {
        ...d,
        outsiderPickupUnable: true,
        outsiderDeliveryStatus: 'requested',
        declinedHomeDeliveryUserIds: [],
        outsiderDeliveryPassCode: pass.code,
        outsiderDeliveryVolunteerId: undefined,
        outsiderDeliveryVolunteerUserId: undefined,
        outsiderDeliveryTracking: undefined,
        outsiderDeliveryArea: areaNote,
        outsiderDeliveryLat: destLat,
        outsiderDeliveryLng: destLng,
        outsiderDeliveryMessages: [...(d.outsiderDeliveryMessages || []), outMsg],
        handoverLog: appendLog(
          d.handoverLog,
          'Neighbour',
          currentUser.displayName,
          'Requested volunteer home delivery',
          `Outsider unable to pick up at ${d.hubName}. Separate delivery notification sent to volunteers (${areaNote}).`
        ),
      };
    });
    announceStatus(
      'Home delivery requested. A separate notification was sent to nearby volunteers.'
    );
  };

  const handleAcceptOutsiderDelivery = () => {
    const now = Date.now();
    if (!activeDonation || !hasHomeDeliveryOffer(activeDonation, currentUser.id, now)) return;
    const pass = getDispatchableHomeDeliveryPass(activeDonation, now);
    if (!pass) return;
    const nowLabel = formatClockTime(now);
    const myVol =
      workingState.volunteers.find((v) => v.userId === currentUser.id) ||
      workingState.volunteers.find((v) => v.id === activeDonation.assignedVolunteerId) ||
      workingState.volunteers[0];
    const hubCoords = getDonationHubCoordinates(activeDonation);
    const volunteerCoords = {
      lat: userLocation.lat ?? getPickupCoordinates(currentUser.displayName, activeDonation.hubName).lat,
      lng: userLocation.lng ?? getPickupCoordinates(currentUser.displayName, activeDonation.hubName).lng,
    };
    const acceptedDelivery: Partial<RelayDonation> = {
      outsiderDeliveryStatus: 'accepted',
      outsiderDeliveryPassCode: pass.code,
      outsiderDeliveryVolunteerId: myVol?.id,
      outsiderDeliveryVolunteerUserId: currentUser.id,
      outsiderDeliveryTracking: {
        active: true,
        usingRealGps: false,
        lat: volunteerCoords.lat,
        lng: volunteerCoords.lng,
        pickupLat: volunteerCoords.lat,
        pickupLng: volunteerCoords.lng,
        dropoffLat: hubCoords.lat,
        dropoffLng: hubCoords.lng,
        locationLabel: `Travelling to ${activeDonation.hubName}`,
        progressPct: 8,
        etaMinutes: Math.max(3, Math.round(activeDonation.legEtaMinutes * 0.4)),
        distanceRemainingKm: Number(Math.max(0.5, activeDonation.legDistanceKm * 0.45).toFixed(2)),
        lastUpdatedLabel: nowLabel,
        lastUpdatedMs: now,
      },
    };
    triggerReward(
      5,
      'Home delivery accepted!',
      `Deliver ${activeDonation.title} from ${activeDonation.hubName} to outsider.`,
      (prev) => {
        const donation = prev.donations.find((item) => item.id === activeDonation.id);
        if (!donation || !hasHomeDeliveryOffer(donation, currentUser.id, now) ||
          getDispatchableHomeDeliveryPass(donation, now)?.code !== pass.code) return null;
        const accepted = {
          ...donation,
          ...acceptedDelivery,
          outsiderDeliveryMessages: donation.outsiderDeliveryMessages?.map((message) => ({ ...message, read: true })),
          handoverLog: appendLog(
            donation.handoverLog,
            'Volunteer',
            myVol?.name ?? currentUser.displayName,
            'Accepted outsider home delivery',
            `Volunteer accepted the request and started travelling to ${donation.hubName} for the food handover.`
          ),
        };
        return { donations: prev.donations.map((item) => item.id === accepted.id ? accepted : item) };
      }
    );
    announceStatus(`Delivery accepted. Travel to ${activeDonation.hubName} and confirm the food handover when you arrive.`);
  };

  const handleConfirmOutsiderPickup = () => {
    if (!activeDonation || activeDonation.outsiderDeliveryStatus !== 'accepted') return;
    const tracking = activeDonation.outsiderDeliveryTracking;
    if (!tracking || tracking.progressPct < 100) {
      announceStatus(`Reach ${activeDonation.hubName} before confirming the food handover.`);
      return;
    }
    const now = Date.now();
    const hubCoords = getDonationHubCoordinates(activeDonation);
    const receiverCoords = {
      lat: activeDonation.outsiderDeliveryLat ?? getPickupCoordinates(
        `outsider-${activeDonation.acceptedReceiverUserId || currentUser.id}`, activeDonation.hubName
      ).lat,
      lng: activeDonation.outsiderDeliveryLng ?? getPickupCoordinates(
        `outsider-${activeDonation.acceptedReceiverUserId || currentUser.id}`, activeDonation.hubName
      ).lng,
    };
    const myVol = workingState.volunteers.find((v) => v.userId === currentUser.id) ||
      workingState.volunteers.find((v) => v.id === activeDonation.outsiderDeliveryVolunteerId);
    updateActiveDonation((d) => {
      if (d.outsiderDeliveryStatus !== 'accepted' ||
        d.outsiderDeliveryVolunteerUserId !== currentUser.id ||
        (d.outsiderDeliveryTracking?.progressPct ?? 0) < 100) return d;
      return {
        ...d,
        outsiderDeliveryStatus: 'picked_up',
        outsiderDeliveryTracking: {
          active: true,
          usingRealGps: false,
          lat: hubCoords.lat,
          lng: hubCoords.lng,
          pickupLat: hubCoords.lat,
          pickupLng: hubCoords.lng,
          dropoffLat: receiverCoords.lat,
          dropoffLng: receiverCoords.lng,
          locationLabel: `Food collected at ${d.hubName} · En route to receiver`,
          progressPct: 8,
          etaMinutes: Math.max(4, Math.round(d.legEtaMinutes * 0.8)),
          distanceRemainingKm: Number(Math.max(0.8, d.legDistanceKm).toFixed(2)),
          lastUpdatedLabel: formatClockTime(now),
          lastUpdatedMs: now,
        },
        handoverLog: appendLog(
          d.handoverLog,
          'Volunteer',
          myVol?.name ?? currentUser.displayName,
          'Collected food from Hub',
          `Volunteer reached ${d.hubName}, confirmed physical food handover, and started the route to ${d.outsiderDeliveryArea || 'the receiver location'}.`,
          formatClockTime(now)
        ),
      };
    });
    announceStatus(`Food handover confirmed at ${activeDonation.hubName}. The receiver route is now active.`);
  };

  const handleDeclineOutsiderDelivery = () => {
    const now = Date.now();
    if (!activeDonation || !hasHomeDeliveryOffer(activeDonation, currentUser.id, now)) return;
    updateActiveDonation(d => {
      if (!hasHomeDeliveryOffer(d, currentUser.id, now) ||
          d.outsiderDeliveryPassCode !== activeDonation.outsiderDeliveryPassCode) return d;
      return {
        ...d,
        declinedHomeDeliveryUserIds: [...(d.declinedHomeDeliveryUserIds ?? []), currentUser.id],
        handoverLog: appendLog(
          d.handoverLog, 'Volunteer', currentUser.displayName, 'Declined home delivery',
          'The request remains open for other volunteers.', formatClockTime(now)
        ),
      };
    });
    announceStatus('You declined this delivery. It is now available to other nearby helpers, and there is no penalty.');
  };

  const handleCompleteOutsiderDelivery = () => {
    if (!activeDonation) return;
    const now = Date.now();
    if ((activeDonation.outsiderDeliveryTracking?.progressPct ?? 0) < 100) {
      announceStatus(`Reach ${activeDonation.outsiderDeliveryArea || 'the receiver location'} before confirming delivery.`);
      return;
    }
    if (!collectHomeDelivery(activeDonation, currentUser.id, now)) return;
    const myVol =
      workingState.volunteers.find((v) => v.userId === currentUser.id) ||
      workingState.volunteers.find((v) => v.id === activeDonation.outsiderDeliveryVolunteerId);

    triggerReward(
      15,
      'Delivered to outsider!',
      `Home delivery completed for ${activeDonation.title}.`,
      (prev) => {
        const donation = prev.donations.find((item) => item.id === activeDonation.id);
        const delivered = donation && collectHomeDelivery(donation, currentUser.id, now);
        if (!delivered) return null;
        const tracking = delivered.outsiderDeliveryTracking;
        const updated = {
          ...delivered,
          outsiderDeliveryTracking: tracking ? {
            ...tracking,
            active: false,
            lat: tracking.dropoffLat ?? tracking.lat,
            lng: tracking.dropoffLng ?? tracking.lng,
            progressPct: 100,
            etaMinutes: 0,
            distanceRemainingKm: 0,
            locationLabel: 'Delivered to outsider doorstep',
            lastUpdatedLabel: formatClockTime(now),
            lastUpdatedMs: now,
          } : undefined,
          handoverLog: appendLog(
            delivered.handoverLog,
            'Volunteer',
            myVol?.name ?? currentUser.displayName,
            'Delivered meal to outsider',
            `Completed home delivery of ${delivered.title} to outsider (${delivered.outsiderDeliveryArea || shortArea}).`
          ),
        };
        return { donations: prev.donations.map((item) => item.id === updated.id ? updated : item) };
      }
    );
    announceStatus(`Delivered ${activeDonation.title} to outsider!`, undefined, true);
  };

  const handleDeclineLeg = () => {
    if (!activeDonation) return;
    const now = Date.now();
    const nowLabel = formatClockTime(now);
    const myVol = workingState.volunteers.find((v) => v.userId === currentUser.id);
    const currentId = myVol?.id || activeDonation.assignedVolunteerId || `vol-user-${currentUser.id}`;
    const declinedName =
      workingState.volunteers.find((v) => v.id === currentId)?.name || currentUser.displayName;
    const previouslyDeclined = activeDonation.declinedVolunteerIds || [];
    const userDeclineId = `vol-user-${currentUser.id}`;
    const nextDeclined = [...new Set([...previouslyDeclined, currentId, userDeclineId])];

    const updated = rankVolunteerCandidates(
      workingState.volunteers,
      activeDonation.foodCategory,
      nextDeclined
    );
    const nextEligible = updated.find((v) => v.eligible) || null;
    const keepOpenForOtherGuests = true;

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
                  : 'Zero penalty · Offer remains open for other nearby volunteers.'
              ),
            }
          : d
      ),
    }));
    announceStatus(
      nextEligible
        ? 'Delivery declined. This request is now offered to another nearby helper.'
        : 'Delivery declined. No other eligible helper is available right now; the Hub can arrange the next step.'
    );
  };

  const handleCompleteDropoff = () => {
    if (!activeDonation || activeDonation.stage !== 'picked_up' || !isWithinSafetyWindow(activeDonation) ||
      !activeDonation.donorHandedOver || !activeDonation.volunteerPickedUp) return;
    const now = Date.now();
    const vol = workingState.volunteers.find((v) => v.id === activeDonation.assignedVolunteerId);
    const hubCoords = getDonationHubCoordinates(activeDonation);
    const updatedDonations = workingState.donations.map((d) =>
      d.id === activeDonation.id
        ? {
            ...d,
            stage: 'arrived_at_hub' as const,
            volunteerHandedOff: true,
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
              'Handed off',
              `Volunteer physically handed ${d.title} to ${d.hubName}. Waiting for Hub receipt confirmation.`
            ),
          }
        : d
    );
    triggerReward(
      15,
      'Delivered to Hub!',
      relayGuide[language].inspect,
      { donations: updatedDonations, activeDonationId: activeDonation.id }
    );
    focusNextStep();
    announceStatus(relayGuide[language].inspect, undefined, true);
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

    toast.success(relayGuide[language].helperAdded, {
      description: input.etaMinutes > 20 ? ui.volunteerExtra.etaHint : input.name,
    });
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

  const handleToggleHubChecklist = (key: keyof RelayDonation['hubChecklist'], checked: boolean) => {
    updateActiveDonation((d) => ({
      ...d,
      hubChecklist: {
        ...d.hubChecklist,
        [key]: checked,
      },
    }));
  };

  const handleMarkArrivedAtHub = () => {
    if (!activeDonation || !isWithinSafetyWindow(activeDonation) || activeDonation.stage !== 'picked_up') return;
    if (!hasLocationArrived(activeDonation)) {
      announceStatus(
        `Cannot mark as arrived yet — delivery is still ${
          activeDonation.liveTracking?.distanceRemainingKm ?? activeDonation.legDistanceKm
        } km away from ${activeDonation.hubName}.`
      );
      return;
    }
    updateActiveDonation((d) => ({
      ...d,
      stage: 'arrived_at_hub',
      volunteerHandedOff: true,
      hubReceived: true,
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

  const handleConfirmCheckIn = (checklist: RelayDonation['hubChecklist'], received: number) => {
    if (!Number.isInteger(received) || received < 1 || received > MAX_MEALS) return;
    if (!activeDonation || activeDonation.stage !== 'arrived_at_hub') return;
    const now = Date.now();
    if (!isWithinSafetyWindow(activeDonation, now) || !checklist.sealedIntact ||
      !checklist.looksSmellsNormal || !checklist.clockGreenOrAcceptable) return;
    focusNextStep();
    const reconciled = reconcileHubReservations({ ...activeDonation, portionsConfirmed: received });
    // Open portions are already derived from received minus reserved and given.
    // Only actual reservations need a pass and a code.
    const passes = reconciled.platePasses.filter(p => isReservedPlatePass(reconciled, p));
    const firstPass = passes[0];

    triggerReward(
      15,
      'Food approved!',
      `${received} meals checked & ready for pickup.`,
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
                hubReceived: true,
                hubChecklist: checklist,
                portionsConfirmed: received,
                receiverClaims: reconciled.receiverClaims,
                requestedPortions: reconciled.requestedPortions,
                acceptedReceiverUserId: reconciled.acceptedReceiverUserId,
                receiverDecision: reconciled.receiverDecision,
                hubReservationAdjustments: reconciled.hubReservationAdjustments,
                platePasses: passes,
                platePassCode: firstPass ? firstPass.code : '0000',
                neighbourCodeAlias: firstPass ? firstPass.neighbourAlias : 'Neighbour #N-11',
                collectWindowLabel: `${formatClockTime(now)} to ${d.safeUntilLabel}`,
                smsReplyHistory: firstPass
                  ? [
                      {
                        sender: 'system',
                        text: `Plate ready: ${d.hubName}, until ${d.safeUntilLabel}. ${firstPass.portions} portions reserved. ${d.dietaryTags.join(', ')}. Reply 1 if coming, 2 to pass on.`,
                        time: formatClockTime(now),
                      },
                    ]
                  : d.smsReplyHistory,
                handoverLog: appendLog(
                  d.handoverLog,
                  'Hub Steward',
                  d.hubName,
                  'Received',
                  `${d.hubName} physically received and checked ${received} portions. Confirmed ${passes.length} meal reservations.${reconciled.hubReservationAdjustments?.length ? ` Adjusted ${reconciled.hubReservationAdjustments.length} reservations in booking order.` : ''}`,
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
              hubUserId: currentUser.id,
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

  const handleHandOutMeal = (
    targetCodeOrEmpty?: string,
    directPortionsCount = 1
  ): { ok: boolean; message: string } => {
    if (!activeDonation) {
      return { ok: false, message: 'No active batch.' };
    }
    const now = Date.now();
    if (!isWithinSafetyWindow(activeDonation, now)) {
      return { ok: false, message: 'Safe-Until Clock expired. Cannot hand out.' };
    }
    if (activeDonation.stage !== 'ready_for_neighbour') {
      return { ok: false, message: 'This batch is not ready for pickup.' };
    }

    const remainingAvailable = Math.max(
      0,
      activeDonation.portionsConfirmed - activeDonation.portionsHandedOut
    );
    if (remainingAvailable <= 0) {
      return { ok: false, message: 'All meals have already been handed out.' };
    }

    const code = targetCodeOrEmpty?.trim();
    const matchedPass = activeDonation.platePasses.find((p) => p.code === code && isOpenPlatePass(p));
    if (targetCodeOrEmpty !== undefined && !matchedPass) {
      return { ok: false, message: 'Select a valid, unused meal reservation.' };
    }
    const deliveryPass = getHomeDeliveryPass(activeDonation);
    const isDeliveryPass = matchedPass && matchedPass.code === deliveryPass?.code;
    if (matchedPass && isWithCourier(activeDonation, matchedPass)) {
      return { ok: false, message: 'This reservation is assigned to a volunteer for home delivery.' };
    }
    const cancelDelivery = isDeliveryPass && activeDonation.outsiderDeliveryStatus === 'requested';

    const available = matchedPass && isReservedPlatePass(activeDonation, matchedPass)
      ? remainingAvailable
      : getUnreservedHubPortions(activeDonation);
    const handOutPortions = matchedPass?.portions ?? Math.round(directPortionsCount);
    if (!Number.isFinite(handOutPortions) || handOutPortions < 1 || handOutPortions > available) {
      return { ok: false, message: 'There are not enough meals available for this handout.' };
    }
    const nextHanded = activeDonation.portionsHandedOut + handOutPortions;
    const allCollected = nextHanded >= activeDonation.portionsConfirmed;

    const platePasses = matchedPass
      ? activeDonation.platePasses.map((p) =>
          p.code === matchedPass.code
            ? { ...p, status: 'collected' as const, collectedAtMs: now }
            : p
        )
      : activeDonation.platePasses;
    const updatedPasses = trimUnreservedPlatePasses({ ...activeDonation, platePasses, portionsHandedOut: nextHanded });
    const nextActivePass = getActivePlatePass({ ...activeDonation, platePasses: updatedPasses });
    const legacyPass = !activeDonation.receiverClaims?.length &&
      getReceiverPlatePass(activeDonation, activeDonation.acceptedReceiverUserId);

    updateActiveDonation((d) => ({
      ...d,
      portionsHandedOut: nextHanded,
      platePasses: updatedPasses,
      platePassCode: legacyPass ? d.platePassCode : nextActivePass?.code ?? '0000',
      stage: allCollected ? 'collected' : 'ready_for_neighbour',
      neighbourStatus: allCollected ? 'collected' : 'waiting',
      ...(cancelDelivery ? { outsiderDeliveryStatus: 'none', outsiderPickupUnable: false } : {}),
      handoverLog: appendLog(
        d.handoverLog,
        'Hub Steward',
        d.hubName,
        'Supplied meal at Hub',
        `Handed out ${handOutPortions} meals (${nextHanded}/${d.portionsConfirmed} handed out).`,
        formatClockTime(now)
      ),
    }));

    triggerReward(
      allCollected ? 10 : 5,
      allCollected ? 'All meals shared!' : 'Meal handed out!',
      matchedPass
        ? `Supplied ${handOutPortions} meals to ${matchedPass.neighbourAlias}.`
        : `Supplied ${handOutPortions} meals directly at Hub.`
    );

    return {
      ok: true,
      message: `Supplied ${handOutPortions} meals (${nextHanded}/${activeDonation.portionsConfirmed}).`,
    };
  };

  const handleMarkOnMyWay = () => {
    if (!activeDonation || activeDonation.stage !== 'ready_for_neighbour' ||
      !isWithinSafetyWindow(activeDonation)) return;
    const myPass = getReceiverPlatePass(activeDonation, currentUser.id);
    if (myPass?.status !== 'active' || isWithCourier(activeDonation, myPass)) return;
    const code = myPass.code;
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
          text: `Confirmed: holding ${myPass.portions} portions until ${d.safeUntilLabel}. Your reservation is confirmed.`,
          time: nowLabel,
        },
      ],
      handoverLog: appendLog(
        d.handoverLog,
        'Neighbour',
        currentUser.displayName,
        'Neighbour on the way',
        'Hub notified privately.',
        nowLabel
      ),
    }));
  };

  const handlePassItOn = () => {
    if (!activeDonation || activeDonation.stage !== 'ready_for_neighbour' ||
      !isWithinSafetyWindow(activeDonation)) return;
    const nowLabel = formatClockTime(Date.now());

    updateActiveDonation((donation) => {
      const claims = donation.receiverClaims ?? [];
      const claim = claims.find((item) => item.userId === currentUser.id);
      const isLegacyReservation =
        claims.length === 0 &&
        donation.neighbourStatus !== 'passed_on' &&
        donation.acceptedReceiverUserId === currentUser.id;
      const pass = donation.platePasses.find((item) =>
        item.status !== 'collected' &&
        (item.userId === currentUser.id ||
          (!item.userId && (item.code === claim?.passCode ||
            (isLegacyReservation && item.code === donation.platePassCode))))
      );
      const deliveryPass = getHomeDeliveryPass(donation);
      const isDeliveryPass = pass && pass.code === deliveryPass?.code;
      if (pass && isWithCourier(donation, pass)) return donation;
      const cancelDelivery = isDeliveryPass && donation.outsiderDeliveryStatus === 'requested';
      if ((!claim && !pass && !isLegacyReservation) ||
        (claim && donation.platePasses.some((item) => item.code === claim.passCode && item.status === 'collected'))
      ) return donation;

      const remainingClaims = claims.filter((item) => item.userId !== currentUser.id);
      const lastClaim = remainingClaims[remainingClaims.length - 1];
      const remainingPasses = donation.platePasses.filter((item) => item.code !== pass?.code);
      const nextPass = getActivePlatePass({ ...donation, platePasses: remainingPasses });
      const releasedPortions = claim?.portions ?? pass?.portions ?? donation.requestedPortions ?? 1;
      const releaseMessage = `${releasedPortions} ${releasedPortions === 1 ? 'meal' : 'meals'} available again.`;

      return {
        ...donation,
        receiverClaims: remainingClaims,
        receiverDecision: lastClaim?.decision ?? 'pending',
        acceptedReceiverUserId: lastClaim?.userId,
        requestedPortions: remainingClaims.reduce((total, item) => total + item.portions, 0),
        platePasses: remainingPasses,
        platePassCode: nextPass?.code ?? '0000',
        neighbourCodeAlias: nextPass?.neighbourAlias ?? 'Pending pickup',
        neighbourStatus: 'passed_on',
        ...(cancelDelivery ? { outsiderDeliveryStatus: 'none', outsiderPickupUnable: false } : {}),
        smsReplyHistory: [
          ...donation.smsReplyHistory,
          { sender: 'neighbour', text: '2', time: nowLabel },
          { sender: 'system', text: releaseMessage, time: nowLabel },
        ],
        handoverLog: appendLog(
          donation.handoverLog,
          'Neighbour',
          currentUser.displayName,
          'Plate passed on',
          releaseMessage,
          nowLabel
        ),
      };
    });
  };

  const ui = UI_COPY[language];

  const roleDisplayName = (role: OperationalRole): string => {
    return ui.roles.names[role];
  };

  useEffect(() => {
    const screenName = !selectedUserRole
      ? ui.header.home
      : activeRole === 'community'
        ? ui.home.community
        : activeRole === 'leaderboard'
          ? ui.header.leaderboard
          : ui.roles.names[activeRole];

    document.title = screenName
      ? `${screenName} | Plate Relay`
      : 'Plate Relay';
  }, [selectedUserRole, activeRole, language, ui]);

  const selectMeal = (id: string) => {
    setWorkingState(prev => ({ ...prev, activeDonationId: id }));
  };

  const handleSelectUserRole = (role: OperationalRole) => {
    const meals = roleMeals[role];
    const current = meals.find(item => item.donation.id === workingState.activeDonationId);
    const preferred = meals[0];
    if (preferred && preferred.status !== current?.status) {
      selectMeal(preferred.donation.id);
    }
    focusMainAfterNavigation.current = true;
    setSelectedUserRole(role);
    setActiveRole(role);
    announceStatus(`Opened ${roleDisplayName(role)} workspace.`);
  };

  const handleCancelAllCurrentDeliveries = () => {
    const now = Date.now();
    const activeStages = new Set([
      'searching_matches',
      'awaiting_hub_allocation',
      'awaiting_receiver',
      'offered_to_volunteer',
      'escalated_to_hub',
      'picked_up',
      'arrived_at_hub',
      'ready_for_neighbour',
    ]);

    setWorkingState((prev) => ({
      ...prev,
      activeDonationId: null,
      donations: prev.donations.map((donation) => {
        const hasActiveOutsiderDelivery = ['requested', 'accepted', 'picked_up'].includes(donation.outsiderDeliveryStatus || 'none');
        if (!activeStages.has(donation.stage) && !hasActiveOutsiderDelivery) return donation;
        return {
          ...donation,
          stage: donation.stage === 'collected' ? 'collected' : 'cancelled_expired',
          rejectionReason: donation.stage === 'collected' ? donation.rejectionReason : 'Cancelled by the user from Settings.',
          volunteerAccepted: false,
          volunteerPickedUp: false,
          volunteerHandedOff: false,
          donorHandedOver: false,
          liveTracking: donation.liveTracking
            ? { ...donation.liveTracking, active: false }
            : donation.liveTracking,
          outsiderDeliveryStatus: 'none',
          outsiderDeliveryTracking: donation.outsiderDeliveryTracking
            ? { ...donation.outsiderDeliveryTracking, active: false }
            : donation.outsiderDeliveryTracking,
          outsiderDeliveryVolunteerId: null,
          outsiderDeliveryVolunteerUserId: undefined,
          handoverLog: [
            ...donation.handoverLog,
            {
              id: `settings-cancel-${now}-${donation.id}`,
              timestamp: new Date(now).toISOString(),
              actorRole: 'System Rule',
              actorName: currentUser.displayName,
              action: 'Delivery cancelled from Settings',
              detail: 'The in-progress delivery was stopped using the Settings reset control.',
            },
          ],
        };
      }),
    }));

    setHasPostedCurrent(false);
    setSelectedUserRole(null);
    setActiveRole('donor');
    setSettingsModalOpen(false);
    announceStatus('All in-progress deliveries have been cancelled. Returned to the role selection screen.');
    toast.success('Deliveries cancelled', {
      description: 'In-progress deliveries were stopped. Completed records were kept.',
    });
  };

  const handleReturnToRoleSelector = () => {
    if (selectedUserRole) focusMainAfterNavigation.current = true;
    setSelectedUserRole(null);
    announceStatus('Returned to role selection screen.');
  };

  const openHomeSection = (target: 'community' | 'leaderboard') => {
    focusMainAfterNavigation.current = true;
    setSelectedUserRole('donor');
    setActiveRole(target);
  };

  useEffect(() => {
    if (!languageMenuOpen) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!languageMenuRef.current?.contains(event.target as Node)) {
        setLanguageMenuOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLanguageMenuOpen(false);
    };

    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [languageMenuOpen]);

  const handleChangeLanguage = (lang: Language) => {
    if (lang !== language) {
      if (languageTransitionTimer.current !== null) {
        window.clearTimeout(languageTransitionTimer.current);
      }

      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduceMotion) {
        setLanguage(lang);
        setLanguageTransitioning(false);
      } else {
        setLanguageTransitioning(true);
        languageTransitionTimer.current = window.setTimeout(() => {
          setLanguage(lang);
          languageTransitionTimer.current = window.setTimeout(() => {
            setLanguageTransitioning(false);
            languageTransitionTimer.current = null;
          }, 490);
        }, 350);
      }
    }
    setLanguageMenuOpen(false);
    announceStatus(`Language changed to ${lang}`);
  };

  const navigateToRole = (target: RoleTab) => {
    setActiveRole(target);
    if (target !== 'community' && target !== 'leaderboard') {
      setSelectedUserRole(target);
    }
  };

  const getAccessibility = (d: RelayDonation) => {
    // The Moratuwa Hub workspace represents the fixed demo hub, not the
    // operator's personal GPS location. Hub operators testing from elsewhere
    // must still be able to inspect donations assigned to the Moratuwa hub.
    const donationHub = `${d.hubName || ''} ${d.hubArea || ''} ${d.donorArea || ''}`.toLowerCase();
    const isMoratuwaDemoDonation =
      donationHub.includes('moratuwa') || donationHub.includes('katubedda');
    if (selectedUserRole === 'hub' && isMoratuwaDemoDonation) {
      return { accessible: true, distanceKm: 0 };
    }
    return checkPlacesAccessible(
      { hubName: d.hubName, areaLabel: d.donorArea },
      {
        lat: userLocation.lat,
        lng: userLocation.lng,
        hubName: userLocation.hubName,
        areaLabel: userLocation.areaLabel,
      }
    );
  };

  return (
    <LanguageProvider language={language}>
    <Toaster position="top-center" />
    <div
      lang={language}
      className={`pr-app-root ${screenTransitioning ? 'pr-screen-transition' : ''} ${!selectedUserRole ? 'pr-app-root--home' : 'pr-app-root--workspace'} min-h-[100dvh] bg-[#fbf7ee] text-[#173c2b] flex flex-col ${
        lowDataMode ? 'low-data-mode' : ''
      } ${languageTransitioning ? 'pr-language-transition' : ''}`}
    >
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">{statusAnnouncement}</div>
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="mx-auto mt-2 w-[calc(100%-24px)] max-w-[1380px] rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs sm:text-sm text-amber-900"
        >
          <strong>You're offline.</strong> Changes are saved on this device. Live updates, cloud sync and AI photo checks will resume when the connection returns.
        </div>
      )}

      
      <header className="pr-site-header sticky top-0 z-40 mx-auto mt-3 w-[calc(100%-24px)] max-w-[1380px] rounded-[26px] border border-white/85 bg-[#fffdf6]/90 shadow-[0_10px_32px_-20px_rgba(52,65,42,.34)] backdrop-blur-xl no-print">
        <div className="pr-site-header-inner mx-auto flex min-h-[76px] flex-wrap items-center justify-between gap-3 px-3 py-2.5 sm:px-5 lg:flex-nowrap lg:px-7">
          <div className="pr-site-header-brand flex min-w-0 items-center">
            <a
              href="/"
              onClick={(event) => { event.preventDefault(); handleReturnToRoleSelector(); }}
              aria-label={ui.header.homeLinkLabel}
              title={ui.header.homeLinkLabel}
              className="pr-site-header-home-link group inline-flex min-w-0 items-center gap-3 rounded-2xl text-left outline-none transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:ring-[#17613d]/40 focus-visible:ring-offset-4"
            >
              <span className="shrink-0 transition-transform duration-200 group-hover:scale-[1.03]">
                <PlateRelayLogo size={48} />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="whitespace-nowrap font-brand text-[23px] leading-none tracking-tight text-[#12432e] sm:text-[25px]">
                  <span>Plate </span><span className="text-[#f47b16]">Relay</span>
                </span>
                <span className="mt-1.5 whitespace-nowrap text-[9px] font-semibold tracking-wide text-[#586357] sm:text-[10px]">{ui.header.tagline}</span>
              </span>
            </a>
          </div>
          <nav aria-label={ui.header.primaryNavigation} className="pr-site-header-nav order-3 flex w-full items-center justify-center gap-0.5 overflow-x-auto pb-1 lg:order-none lg:w-auto lg:gap-1 lg:pb-0">
            <button type="button" onClick={handleReturnToRoleSelector} aria-current={!selectedUserRole ? "page" : undefined} className={!selectedUserRole ? "inline-flex h-11 items-center gap-2 rounded-full bg-[#075b38] px-4 text-[13px] font-semibold text-white shadow-md" : "inline-flex h-11 items-center gap-2 rounded-full px-4 text-[13px] font-semibold text-[#405348] transition-colors hover:bg-[#edf2e7]"}><House size={16} weight="fill" aria-hidden="true" /> {ui.header.home}</button>
            <button type="button" onClick={() => openHomeSection("leaderboard")} aria-current={activeRole === "leaderboard" && selectedUserRole === "donor" ? "page" : undefined} className={activeRole === "leaderboard" && selectedUserRole === "donor" ? "inline-flex h-11 items-center gap-2 rounded-full bg-[#075b38] px-4 text-[13px] font-semibold text-white shadow-sm" : "inline-flex h-11 items-center gap-2 rounded-full px-4 text-[13px] font-semibold text-[#405348] transition-colors hover:bg-[#edf2e7]"}><Trophy size={16} aria-hidden="true" /> {ui.header.leaderboard}</button>
            <button type="button" onClick={() => openHomeSection("community")} aria-current={activeRole === "community" && selectedUserRole === "donor" ? "page" : undefined} className={activeRole === "community" && selectedUserRole === "donor" ? "inline-flex h-11 items-center gap-2 rounded-full bg-[#075b38] px-4 text-[13px] font-semibold text-white shadow-sm" : "inline-flex h-11 items-center gap-2 rounded-full px-4 text-[13px] font-semibold text-[#405348] transition-colors hover:bg-[#edf2e7]"}><ChartBar size={16} aria-hidden="true" /> {ui.header.impact}</button>
          </nav>
          <div className="pr-site-header-utilities ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button type="button" onClick={() => openHomeSection("community")} title={ui.header.pointsAndStreakRewards} className="hidden h-10 items-center gap-1.5 rounded-full border border-[#e8dfcf] bg-[#f7f3e8] px-3 text-xs font-semibold text-[#315540] xl:inline-flex"><Flame size={15} weight="fill" className="text-[#b85b16]" aria-hidden="true" /><span>{workingState.streakDays}{ui.header.dayShort}</span><span className="text-[#a6a092]">·</span><span className="text-[#17613d]">{workingState.totalPoints} {ui.header.pts}</span></button>
            <div ref={languageMenuRef} className="pr-site-header-language relative shrink-0">
              <button
                type="button"
                onClick={() => setLanguageMenuOpen((open) => !open)}
                aria-label={ui.header.chooseLanguage}
                aria-haspopup="menu"
                aria-expanded={languageMenuOpen}
                className={`group inline-flex h-11 items-center gap-2.5 rounded-full border px-3.5 text-[#365a43] shadow-[inset_0_1px_0_rgba(255,255,255,.95),0_4px_12px_-8px_rgba(32,72,43,.38)] transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#17613d]/15 ${languageMenuOpen ? 'border-[#8fb398] bg-white ring-4 ring-[#17613d]/10' : 'border-[#e8dfcf] bg-[linear-gradient(135deg,#fffefa,#f5f2e8)] hover:-translate-y-0.5 hover:border-[#b9cdb8] hover:bg-white hover:shadow-[0_8px_18px_-10px_rgba(25,83,49,.4)]'}`}
              >
                <GlobeHemisphereWest size={19} weight="regular" className="shrink-0 text-[#557b60] transition-transform duration-300 group-hover:rotate-12" aria-hidden="true" />
                <span className="min-w-[30px] text-left text-xs font-extrabold tracking-wide text-[#244b34]">
                  {language === 'en' ? 'EN' : language === 'si' ? 'සිංහල' : 'தமிழ்'}
                </span>
                <CaretDown size={14} weight="bold" className={`text-[#64806a] transition-transform duration-200 ${languageMenuOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>

              {languageMenuOpen && (
                <div
                  role="menu"
                  aria-label={ui.header.chooseLanguage}
                  dir="ltr"
                  className="pr-language-menu absolute right-0 top-[calc(100%+10px)] z-[120] w-[240px] max-w-[calc(100vw-24px)] origin-top-right overflow-hidden rounded-[18px] border border-[#e8e1d2] bg-[#fffefa] p-1.5 text-left shadow-[0_18px_45px_-16px_rgba(30,57,37,.32),0_4px_12px_-7px_rgba(30,57,37,.18)] ring-1 ring-white/80 animate-in fade-in slide-in-from-top-1 duration-150"
                >
                  <div className="px-3 pb-2 pt-2">
                    <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#8b927f]">{'CHOOSE LANGUAGE'}</p>
                  </div>
                  {([
                    { code: 'en', label: 'English', native: 'English' },
                    { code: 'si', label: 'Sinhala', native: 'සිංහල' },
                    { code: 'ta', label: 'Tamil', native: 'தமிழ்' },
                  ] as const).map((item) => {
                    const active = language === item.code;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        role="menuitemradio"
                        aria-checked={active}
                        onClick={() => handleChangeLanguage(item.code)}
                        className={`pr-language-option flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#17613d]/35 ${active ? 'bg-[#eaf3e5] text-[#175c37]' : 'text-[#4d5b4d] hover:bg-[#f5f3eb] hover:text-[#174b30]'}`}
                      >
                        <span className="flex min-w-0 flex-col">
                          <span className="text-[13px] font-bold leading-5">{item.native}</span>
                          <span className={`text-[10px] leading-4 ${active ? 'text-[#5e8066]' : 'text-[#92988d]'}`}>{item.label}</span>
                        </span>
                        {active ? (
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#17613d] text-white shadow-sm">
                            <Check size={13} weight="bold" aria-hidden="true" />
                          </span>
                        ) : (
                          <span className="h-6 w-6 shrink-0 rounded-full border border-[#e7e5dc] bg-white/80" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <button type="button" onClick={() => setAuthModalOpen(true)} aria-label={`${currentUser.displayName} · ${currentUser.isGuest ? ui.roles.signUpInBtn : ui.roles.myProfileBtn}`} title={currentUser.isGuest ? ui.roles.signUpInBtn : currentUser.displayName} className={`pr-site-header-account inline-flex h-10 max-w-[118px] items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition-colors sm:max-w-[150px] sm:px-3 ${currentUser.isGuest ? "border-[#e8dfcf] bg-white/85 text-[#314739] hover:bg-[#edf4e8]" : "border-[#15693b]/30 bg-[#e9f3e5] text-[#15693b]"}`}><UserCircle size={16} className="shrink-0" aria-hidden="true" /><span className="hidden truncate sm:inline">{currentUser.isGuest ? currentUser.displayName : currentUser.displayName.split(" ")[0]}</span></button>
            <button type="button" onClick={() => setSettingsModalOpen(true)} aria-label={ui.header.settings} title={ui.header.settings} className="pr-site-header-settings inline-flex h-10 items-center gap-1.5 rounded-[14px] border border-[#e8dfcf] bg-white/85 px-2.5 text-xs font-semibold text-[#314739] transition-colors hover:bg-[#edf4e8] sm:px-3"><SlidersHorizontal size={16} aria-hidden="true" /><span className="hidden sm:inline">{ui.header.settings}</span></button>
          </div>
        </div>
      </header>

      
      <main
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        key={`${currentUser.id}-${selectedUserRole ?? 'home'}-${activeRole}`}
        className={`flex-1 overflow-x-hidden w-full mx-auto px-3 sm:px-6 pr-enter focus:outline-none ${
          !selectedUserRole
            ? 'pr-home-main max-w-[1336px] px-4 py-6 sm:px-6 sm:py-7'
            : 'pr-workspace max-w-[1600px] my-5 px-4 py-6 sm:px-6 sm:py-8 pb-24 lg:pb-12'
        }`}
      >
        {!selectedUserRole ? (
          <RoleSelectorScreen
            currentUser={currentUser}
            taskCounts={homeTaskCounts}
            onSelectRole={handleSelectUserRole}
            onNavigate={(tab) => { if (tab === 'impact') openHomeSection('community'); }}
            stats={{
              mealsShared: gamification.neighbourhoodConfirmedPlates,
              peopleHelped: new Set(liveDonations.filter((d) => d.acceptedReceiverUserId && (d.stage === 'ready_for_neighbour' || d.stage === 'collected')).map((d) => d.acceptedReceiverUserId)).size,
              volunteerHours: Number(gamification.verifiedHours.toFixed(1)),
            }}
          />
        ) : (
          <Suspense fallback={<div role="status" aria-live="polite" className="mx-auto flex min-h-[240px] max-w-3xl items-center justify-center rounded-3xl border border-[#e8e2d4] bg-white/75 px-6 py-10 text-sm font-semibold text-[#526657]">Loading your workspace…</div>}>
          <>
            {activeRole === selectedUserRole && activeDonation && (
              <MealSwitcher options={options} value={activeDonation.id} onSelect={selectMeal} />
            )}
            {activeRole === 'donor' && (
              <DonorScreen
                t={t}
                draft={draft}
                activeDonation={activeDonation}
                assignedVolunteer={assignedVolunteerForActive}
                hasLastPost={Boolean(workingState.lastPostedDraft)}
                lastPostedTitle={workingState.lastPostedDraft?.title}
                onUpdateDraft={handleUpdateDraft}
                onToggleDietaryTag={handleToggleDietaryTag}
                onRepeatLastPost={handleRepeatLastPost}
                onSubmitPost={handleSubmitPost}
                onConfirmHandedOver={handleConfirmDonorHandover}
                onStartNewPost={() => {
                  setDraft((prev) => ({
                    ...EMPTY_DRAFT,
                    donorName: prev.donorName,
                  }));
                  setHasPostedCurrent(false);
                  focusNextStep();
                }}
              />
            )}

            {activeRole === 'volunteer' && (
              <VolunteerScreen
                key={activeDonation?.id}
                t={t}
                donation={activeDonation}
                currentUserId={currentUser.id}
                accessibleInfo={activeDonation ? getAccessibility(activeDonation) : undefined}
                userAreaLabel={userLocation.areaLabel}
                volunteers={workingState.volunteers}
                forecasts={workingState.forecasts}
                pledgedForecastIds={workingState.pledgedForecastIds}
                gpsError={gpsError}
                onToggleChecklist={handleTogglePickupChecklist}
                onAcceptLeg={handleAcceptLeg}
                onDeclineLeg={handleDeclineLeg}
                onArrivedAtPickup={handleVolunteerArrivedAtPickup}
                onStartDropoffDrive={handleVolunteerStartDropoffDrive}
                onCompleteDropoff={handleCompleteDropoff}
                onMarkMessageRead={handleMarkMessageRead}
                onAcceptOutsiderDelivery={handleAcceptOutsiderDelivery}
                onConfirmOutsiderPickup={handleConfirmOutsiderPickup}
                onDeclineOutsiderDelivery={handleDeclineOutsiderDelivery}
                onCompleteOutsiderDelivery={handleCompleteOutsiderDelivery}
                onToggleRealGps={handleToggleRealGps}
                onTogglePledge={handleTogglePledge}
                onAddForecast={handleAddForecast}
                onAddVolunteer={handleAddVolunteer}
                onGoToHub={() => navigateToRole('hub')}
              />
            )}

            {activeRole === 'hub' && (
              <HubScreen
                key={activeDonation?.id}
                t={t}
                donation={activeDonation}
                assignedVolunteer={assignedVolunteerForActive}
                accessibleInfo={activeDonation ? getAccessibility(activeDonation) : undefined}
                userAreaLabel={userLocation.areaLabel}
                userHubName={userLocation.hubName}
                onToggleHubCheck={handleToggleHubChecklist}
                onMarkArrivedAtHub={handleMarkArrivedAtHub}
                onHubAcceptDonation={handleHubAcceptDonation}
                onConfirmCheckIn={handleConfirmCheckIn}
                onRejectCheckIn={handleRejectCheckIn}
                onHandOutMeal={handleHandOutMeal}
                onGoToCommunity={() => navigateToRole('community')}
              />
            )}

            {activeRole === 'neighbour' && (
              <NeighbourScreen
                key={activeDonation?.id}
                t={t}
                donation={activeDonation}
                currentUserId={currentUser.id}
                accessibleInfo={activeDonation ? getAccessibility(activeDonation) : undefined}
                userAreaLabel={userLocation.areaLabel}
                assignedVolunteer={assignedVolunteerForActive}
                neighbourDietaryPrefs={workingState.neighbourDietaryPrefs}
                onClearDietaryPrefs={() => setWorkingState(prev => ({ ...prev, neighbourDietaryPrefs: [] }))}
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
                volunteerName={currentUser.displayName}
                areaLabel={shortArea}
                initialTab={selectedUserRole === 'hub' || selectedUserRole === 'neighbour' ? 'activity' : 'badges'}
                onCompleteLesson={() =>
                  setWorkingState((prev) => ({
                    ...prev,
                    foodHandlingLessonDone: true,
                    foodHandlingLessonCompletedAtMs: Date.now(),
                    earnedBadgeIds: [...new Set([...(prev.earnedBadgeIds || []), 'food-handling'])],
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
          </Suspense>
        )}
      </main>

      <AuthModal
        activeDeliveryCount={workingState.donations.filter((donation) => [
          'searching_matches', 'awaiting_hub_allocation', 'awaiting_receiver',
          'offered_to_volunteer', 'escalated_to_hub', 'picked_up',
          'arrived_at_hub', 'ready_for_neighbour',
        ].includes(donation.stage) || ['requested', 'accepted', 'picked_up'].includes(donation.outsiderDeliveryStatus || 'none')).length}
        onCancelAllDeliveries={handleCancelAllCurrentDeliveries}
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
        onOpenLocation={() => {
          setSettingsModalOpen(false);
          setLocationModalOpen(true);
        }}
        onChangeLanguage={handleChangeLanguage}
        onChangeTheme={(mode) => {
          setThemeMode(mode);
          announceStatus(`Theme set to ${mode}`);
        }}
        onToggleLargeText={() =>
          setLargeText((v) => {
            const next = !v;
            announceStatus(next ? 'Bigger text enabled' : 'Bigger text disabled');
            return next;
          })
        }
        onToggleHighContrast={() =>
          setHighContrast((v) => {
            const next = !v;
            announceStatus(next ? 'High contrast enabled' : 'High contrast disabled');
            return next;
          })
        }
        onToggleLowData={() =>
          setLowDataMode((v) => {
            const next = !v;
            announceStatus(next ? 'Save mobile data enabled' : 'Save mobile data disabled');
            return next;
          })
        }
      />
    </div>
    </LanguageProvider>
  );
}

export default App;
