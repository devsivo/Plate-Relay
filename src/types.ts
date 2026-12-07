export type Language = 'en' | 'si' | 'ta';

export type RoleTab = 'donor' | 'volunteer' | 'hub' | 'neighbour' | 'community';

export type ScenarioId =
  | 'normal'
  | 'unsafe_listing'
  | 'no_volunteer'
  | 'hub_reject'
  | 'poor_connectivity';

export type ClockState = 'GREEN' | 'AMBER' | 'RED';

export type FoodCategory = 'cooked' | 'bakery' | 'packaged' | 'produce';

export type DonorSource = 'cafe' | 'bakery' | 'hotel' | 'household';

export type DietaryTag = 'Veg' | 'Halal' | 'No Beef' | 'No Pork' | 'Dairy-Free';

export type DonationStage =
  | 'draft'
  | 'blocked_unsafe'
  | 'offered_to_volunteer'
  | 'escalated_to_hub'
  | 'picked_up'
  | 'arrived_at_hub'
  | 'hub_rejected'
  | 'ready_for_neighbour'
  | 'collected';

export type PhotoPresetId =
  | 'rice_curry_sealed'
  | 'bakery_buns_sealed'
  | 'open_lid_mixed'
  | 'raw_fish_tray';

export interface PhotoPreset {
  id: PhotoPresetId;
  label: string;
  donorName: string;
  donorSource: DonorSource;
  foodCategory: FoodCategory;
  title: string;
  portions: number;
  minutesSinceCooked: number;
  keptTempControlled: boolean;
  dietaryTags: DietaryTag[];
  /** Simulated CV detection result */
  aiDetectedLabel: string;
  aiConfidence: number;
  aiFlags: {
    code: 'open_lid' | 'raw_meat_fish' | 'partly_eaten' | 'mixed_raw_cooked' | 'household_cooked';
    severity: 'block' | 'review';
    message: string;
  }[];
  visualTone: 'emerald' | 'amber' | 'rose';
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

export interface RelayDonation {
  id: string;
  donorName: string;
  donorArea: string;
  donorSource: DonorSource;
  hubName: string;
  hubArea: string;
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
  aiSummary: string;
  aiConfidence: number;
  aiFlags: PhotoPreset['aiFlags'];
  stage: DonationStage;
  legNumber: 1 | 2;
  totalLegs: 1 | 2;
  legEtaMinutes: number;
  legDistanceKm: number;
  deliverByLabel: string;
  assignedVolunteerId: string | null;
  pickupChecklist: PickupChecklist;
  hubChecklist: HubChecklist;
  rejectionReason: string | null;
  platePassCode: string;
  collectWindowLabel: string;
  neighbourStatus: 'waiting' | 'on_the_way' | 'passed_on' | 'collected';
  neighbourCodeAlias: string;
  smsReplyHistory: { sender: 'system' | 'neighbour'; text: string; time: string }[];
  handoverLog: HandoverLogEntry[];
}

export interface GamificationState {
  carePointsToday: number;
  dailyPointsCap: number;
  carePointsFrozenReason: string | null;
  verifiedHours: number;
  foodHandlingLessonDone: boolean;
  neighbourhoodMissionTitle: string;
  neighbourhoodGoalPlates: number;
  neighbourhoodConfirmedPlates: number;
  hubsServedThisWeek: number;
  badges: {
    id: string;
    name: string;
    description: string;
    earned: boolean;
    requiredForCooked?: boolean;
  }[];
}
