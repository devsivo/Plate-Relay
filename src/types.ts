export type Language = 'en' | 'si' | 'ta';

export type RoleTab = 'donor' | 'volunteer' | 'hub' | 'neighbour' | 'community' | 'leaderboard';

export type ScenarioId =
  | 'normal'
  | 'unsafe_listing'
  | 'no_volunteer'
  | 'hub_reject'
  | 'poor_connectivity';

export type ClockState = 'GREEN' | 'AMBER' | 'RED';

export type FoodCategory = 'cooked' | 'bakery' | 'packaged' | 'produce';

export type DonorSource = 'cafe' | 'bakery' | 'hotel' | 'household';

export type DietaryTag = 'Veg' | 'Non-Veg' | 'Halal' | 'No Beef' | 'No Pork' | 'Dairy-Free';

export type DonationStage =
  | 'draft'
  | 'searching_matches'
  | 'awaiting_hub_allocation'
  | 'awaiting_receiver'
  | 'blocked_unsafe'
  | 'offered_to_volunteer'
  | 'escalated_to_hub'
  | 'picked_up'
  | 'arrived_at_hub'
  | 'hub_rejected'
  | 'ready_for_neighbour'
  | 'collected'
  | 'cancelled_expired';

export type PhotoPresetId =
  | 'custom_upload'
  | 'rice_curry_sealed'
  | 'bakery_buns_sealed'
  | 'open_lid_mixed'
  | 'raw_fish_tray';

export interface SafetyFlag {
  code:
    | 'not_food'
    | 'open_lid'
    | 'raw_meat_fish'
    | 'partly_eaten'
    | 'mixed_raw_cooked'
    | 'household_cooked'
    | 'spoilage_risk';
  severity: 'block' | 'review';
  message: string;
}

export interface FoodQualityAnalysis {
  provider: 'gemini-free';
  modelLabel: string;
  isFood: boolean;
  detectedFoodTitle: string;
  detectedCategory: FoodCategory;
  estimatedPortions: number;
  estimatedMinutesSinceCooked: number;
  estimatedTempControlled: boolean;
  suggestedDietaryTags: DietaryTag[];
  qualityGrade: 'Visual Check: No Obvious Issue' | 'Needs Check' | 'Unsafe / Blocked';
  qualityScore: number;
  confidence: number;
  topLabels: { label: string; probability: number }[];
  visualChecks: {
    lightingOk: boolean;
    sharpnessOk: boolean;
    spoilageRisk: 'low' | 'moderate' | 'high';
    note: string;
  };
  aiSafeMinutes: number;
  boundedSafeMinutes: number;
  safeUntilLabel: string;
  clockState: ClockState;
  containerSealedLikely: boolean;
  flags: SafetyFlag[];
  summary: string;
  analyzedAtMs: number;
}

export interface PhotoPreset {
  id: Exclude<PhotoPresetId, 'custom_upload'>;
  label: string;
  donorName: string;
  donorSource: DonorSource;
  foodCategory: FoodCategory;
  title: string;
  portions: number;
  minutesSinceCooked: number;
  keptTempControlled: boolean;
  dietaryTags: DietaryTag[];
  /** Simulated CV detection result for sample demo presets */
  aiDetectedLabel: string;
  aiConfidence: number;
  aiFlags: SafetyFlag[];
  visualTone: 'emerald' | 'amber' | 'rose';
}

export interface DonorDraft {
  donorName: string;
  title: string;
  foodCategory: FoodCategory;
  donorSource: DonorSource;
  portions: number;
  minutesSinceCooked: number;
  keptTempControlled: boolean;
  dietaryTags: DietaryTag[];
  photoDataUrl?: string;
  containerSealedConfirmed: boolean;
  presetId: PhotoPresetId;
  aiAnalysis?: FoodQualityAnalysis;
}

export interface VolunteerCandidate {
  id: string;
  name: string;
  area: string;
  vehicle: 'Scooter' | 'Bicycle' | 'Car' | 'Walking';
  etaMinutes: number;
  distanceKm: number;
  freeWindow: string;
  hasFoodHandlingBadge: boolean;
  legsThisWeek: number;
  acceptedThisSession: 'pending' | 'declined' | 'accepted';
  /** Computed rule eligibility */
  eligible: boolean;
  ineligibleReason?: string;
  matchScore: number;
  isUserProfile?: boolean;
  userId?: string;
}

export interface HandoverLogEntry {
  id: string;
  timestamp: string;
  actorRole: 'Donor' | 'Volunteer' | 'Hub Steward' | 'Neighbour' | 'System Rule';
  actorName: string;
  action: string;
  detail: string;
}

export interface PickupChecklist {
  containerSealed: boolean;
  looksSmellsNormal: boolean;
  withinClock: boolean;
}

export interface HubChecklist {
  sealedIntact: boolean;
  looksSmellsNormal: boolean;
  clockGreenOrAcceptable: boolean;
}

export interface SurplusForecast {
  id: string;
  donorName: string;
  area: string;
  typicalWindow: string;
  typicalItem: string;
  likelyPortions: string;
  pledgedVolunteers: number;
  basisNote: string;
}

export interface PlatePass {
  code: string;
  portions: number;
  status: 'active' | 'on_the_way' | 'passed_on' | 'collected';
  neighbourAlias: string;
  userId?: string;
  issuedAtMs: number;
  collectedAtMs?: number;
}

export interface ReceiverClaim {
  userId: string;
  userName: string;
  decision: 'accepted_full' | 'accepted_small';
  portions: number;
  passCode: string;
  claimedAtMs: number;
}

export interface VolunteerMessage {
  id: string;
  volunteerId: string;
  volunteerName: string;
  timestamp: string;
  title: string;
  body: string;
  read: boolean;
}

export interface MatchedReceiverInfo {
  alias: string;
  area: string;
  distanceFromHubMeters: number;
  matchedDietaryTags: DietaryTag[];
  channel: 'App + SMS' | 'Basic Phone SMS';
  matchedAtLabel: string;
}

export type DeliveryLegPhase = 'to_pickup' | 'pickup_check' | 'to_dropoff';

export interface LiveTrackingState {
  active: boolean;
  usingRealGps: boolean;
  lat: number;
  lng: number;
  pickupLat?: number;
  pickupLng?: number;
  dropoffLat?: number;
  dropoffLng?: number;
  locationLabel: string;
  progressPct: number;
  etaMinutes: number;
  distanceRemainingKm: number;
  lastUpdatedLabel: string;
  lastUpdatedMs: number;
}

export interface RelayDonation {
  id: string;
  createdAtMs: number;
  cookedAtMs: number;
  safeUntilMs: number;
  donorName: string;
  donorArea: string;
  /** Fixed donor pickup coordinates captured when this donation is created. */
  donorLat?: number;
  donorLng?: number;
  donorSource: DonorSource;
  hubName: string;
  hubArea: string;
  /** Fixed hub coordinates captured with this donation. */
  hubLat?: number;
  hubLng?: number;
  hubDistanceMeters: number;
  title: string;
  foodCategory: FoodCategory;
  portionsPosted: number;
  portionsConfirmed: number;
  portionsHandedOut: number;
  cookedAtLabel: string;
  safeUntilLabel: string;
  minutesRemaining: number;
  clockState: ClockState;
  keptTempControlled: boolean;
  dietaryTags: DietaryTag[];
  photoPresetId: PhotoPresetId;
  photoDataUrl?: string;
  aiAnalysis?: FoodQualityAnalysis;
  aiSummary: string;
  aiConfidence: number;
  aiFlags: SafetyFlag[];
  stage: DonationStage;
  legNumber: 1 | 2;
  totalLegs: 1 | 2;
  legEtaMinutes: number;
  legDistanceKm: number;
  deliverByLabel: string;
  assignedVolunteerId: string | null;
  declinedVolunteerIds: string[];
  matchedReceiver?: MatchedReceiverInfo;
  receiverDecision?: 'pending' | 'accepted_full' | 'accepted_small';
  requestedPortions?: number;
  receiverNotification?: {
    id: string;
    title: string;
    body: string;
    timestamp: string;
    read: boolean;
  };
  hubAccepted?: boolean;
  hubOwnPortions?: number;
  outsiderPortionsAvailable?: number;
  volunteerAccepted?: boolean;
  donorHandedOver?: boolean;
  volunteerPickedUp?: boolean;
  volunteerHandedOff?: boolean;
  hubReceived?: boolean;
  donorUserId?: string;
  hubUserId?: string;
  acceptedReceiverUserId?: string;
  receiverClaims?: ReceiverClaim[];
  volunteerUserId?: string;
  deliveryPhase?: DeliveryLegPhase;
  volunteerMessages?: VolunteerMessage[];
  liveTracking?: LiveTrackingState;
  outsiderPickupUnable?: boolean;
  outsiderDeliveryStatus?: 'none' | 'requested' | 'picked_up' | 'delivered';
  outsiderDeliveryPassCode?: string;
  outsiderDeliveryArea?: string;
  outsiderDeliveryLat?: number;
  outsiderDeliveryLng?: number;
  outsiderDeliveryVolunteerId?: string | null;
  outsiderDeliveryVolunteerUserId?: string;
  outsiderDeliveryMessages?: VolunteerMessage[];
  outsiderDeliveryTracking?: LiveTrackingState;
  pickupChecklist: PickupChecklist;
  pickupPhotoDataUrl?: string;
  pickupAiAnalysis?: FoodQualityAnalysis;
  hubChecklist: HubChecklist;
  hubReservationAdjustments?: { userId: string; requestedPortions: number; approvedPortions: number }[];
  hubPhotoDataUrl?: string;
  hubAiAnalysis?: FoodQualityAnalysis;
  rejectionReason: string | null;
  platePassCode: string;
  platePasses: PlatePass[];
  collectWindowLabel: string;
  neighbourStatus: 'waiting' | 'on_the_way' | 'passed_on' | 'collected';
  neighbourCodeAlias: string;
  smsReplyHistory: { sender: 'system' | 'neighbour'; text: string; time: string }[];
  handoverLog: HandoverLogEntry[];
}

export interface LeaderboardEntry {
  userId: string;
  displayName: string;
  isGuest: boolean;
  totalPoints: number;
  streakDays: number;
  badgesCount: number;
  currentTierTitle: string;
  updatedAtMs: number;
}

export interface CelebrationEvent {
  id: string;
  title: string;
  subtitle: string;
  pointsEarned: number;
  streakDays: number;
  unlockedBadge?: string;
  unlockedGift?: string;
  unlockedReward?: string;
  tone: 'emerald' | 'gold';
}

export interface GamificationState {
  carePointsToday: number;
  dailyPointsCap: number;
  totalPoints: number;
  streakDays: number;
  currentTierTitle: string;
  nextTierTitle: string | null;
  pointsToNextTier: number;
  tierProgressPct: number;
  carePointsFrozenReason: string | null;
  verifiedHours: number;
  foodHandlingLessonDone: boolean;
  neighbourhoodMissionTitle: string;
  neighbourhoodGoalPlates: number;
  neighbourhoodConfirmedPlates: number;
  hubsServedThisWeek: number;
  streakRewards: {
    days: number;
    title: string;
    badgeName: string;
    giftName: string;
    giftDescription: string;
    bonusPoints: number;
    unlocked: boolean;
  }[];
  badges: {
    id: string;
    name: string;
    description: string;
    earned: boolean;
    requiredForCooked?: boolean;
    category?: 'scenario' | 'streak' | 'safety';
  }[];
}
