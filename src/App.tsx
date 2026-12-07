import { useEffect, useState } from 'react';
import {
  BowlFood,
  Bicycle,
  Storefront,
  Ticket,
  UsersThree,
  WifiSlash,
  TextAa,
  MapPin,
  CaretDown,
  CircleNotch,
} from '@phosphor-icons/react';
import type {
  DietaryTag,
  DonorSource,
  FoodCategory,
  GamificationState,
  Language,
  PhotoPreset,
  PhotoPresetId,
  RelayDonation,
  RoleTab,
  VolunteerCandidate,
} from './types';
import { TRANSLATIONS } from './data/translations';
import {
  INITIAL_GAMIFICATION,
  INITIAL_VOLUNTEERS,
  PHOTO_PRESETS,
  SURPLUS_FORECASTS,
  createInitialDonation,
} from './data/mockData';
import {
  evaluateSafetyRules,
  formatTimeOffsetFromBase,
  rankVolunteerCandidates,
} from './logic/safetyAndMatching';
import { DonorScreen } from './components/DonorScreen';
import { VolunteerScreen } from './components/VolunteerScreen';
import { HubScreen } from './components/HubScreen';
import { NeighbourScreen } from './components/NeighbourScreen';
import { CommunityScreen } from './components/CommunityScreen';
import { LocationModal } from './components/LocationModal';
import { PlateRelayLogo } from './components/PlateRelayLogo';
import {
  detectBrowserLocation,
  resolveManualLocation,
  type ResolvedLocation,
} from './logic/location';

const DEFAULT_LOCATION: ResolvedLocation = {
  areaLabel: 'Colombo 03 · Kollupitiya',
  hubName: 'Kollupitiya Community Hall',
  distanceMeters: 600,
  source: 'manual',
};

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
  const [language, setLanguage] = useState<Language>('en');
  const [activeRole, setActiveRole] = useState<RoleTab>('donor');
  const [largeText, setLargeText] = useState(false);
  const [lowDataMode, setLowDataMode] = useState(false);

  // Location state (auto-fetched on first load or entered by user)
  const [userLocation, setUserLocation] = useState<ResolvedLocation>(
    () => loadSavedLocation() || DEFAULT_LOCATION
  );
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Donor form state
  const [selectedPresetId, setSelectedPresetId] = useState<PhotoPresetId>('rice_curry_sealed');
  const [foodCategory, setFoodCategory] = useState<FoodCategory>('cooked');
  const [donorSource, setDonorSource] = useState<DonorSource>('cafe');
  const [portions, setPortions] = useState<number>(12);
  const [minutesSinceCooked, setMinutesSinceCooked] = useState<number>(20);
  const [keptTempControlled, setKeptTempControlled] = useState<boolean>(false);
  const [dietaryTags, setDietaryTags] = useState<DietaryTag[]>(['Veg', 'Halal']);
  const [hasPostedCurrent, setHasPostedCurrent] = useState<boolean>(false);

  // Live relay state
  const [donation, setDonation] = useState<RelayDonation>(createInitialDonation);
  const [volunteers, setVolunteers] = useState<VolunteerCandidate[]>(() =>
    rankVolunteerCandidates(INITIAL_VOLUNTEERS, 'cooked')
  );
  const [gamification, setGamification] = useState<GamificationState>(INITIAL_GAMIFICATION);
  const [pledgedForecastIds, setPledgedForecastIds] = useState<string[]>([]);

  const t = TRANSLATIONS[language];

  const applyLocation = (loc: ResolvedLocation) => {
    setUserLocation(loc);
    setLocationError(null);
    setLocationModalOpen(false);
    try {
      localStorage.setItem('plate_relay_location', JSON.stringify(loc));
    } catch {
      // ignore storage errors
    }
    const shortArea = loc.areaLabel.split('·').pop()?.trim() || loc.areaLabel;
    setDonation((prev) => ({
      ...prev,
      donorArea: shortArea,
      hubArea: shortArea,
      hubName: loc.hubName,
      hubDistanceMeters: loc.distanceMeters,
    }));
    setGamification((prev) => ({
      ...prev,
      neighbourhoodMissionTitle: `Zero-Bin Friday · ${shortArea}`,
    }));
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
    void handleAutoDetectLocation(true);
    // Run once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const appendLog = (
    current: RelayDonation['handoverLog'],
    actorRole: RelayDonation['handoverLog'][number]['actorRole'],
    actorName: string,
    action: string,
    detail: string,
    timestamp = '8:05 pm'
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

  const handleSelectPreset = (preset: PhotoPreset) => {
    setSelectedPresetId(preset.id);
    setFoodCategory(preset.foodCategory);
    setDonorSource(preset.donorSource);
    setPortions(preset.portions);
    setMinutesSinceCooked(preset.minutesSinceCooked);
    setKeptTempControlled(preset.keptTempControlled);
    setDietaryTags(preset.dietaryTags);
    setHasPostedCurrent(false);
  };

  const handleRepeatLastPost = () => {
    handleSelectPreset(PHOTO_PRESETS[0]);
  };

  const handleToggleDietaryTag = (tag: DietaryTag) => {
    setDietaryTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const handleSubmitPost = () => {
    const preset = PHOTO_PRESETS.find((p) => p.id === selectedPresetId) || PHOTO_PRESETS[0];
    const safety = evaluateSafetyRules({
      foodCategory,
      donorSource,
      minutesSinceCooked,
      keptTempControlled,
      aiFlags: preset.aiFlags,
    });

    const ranked = rankVolunteerCandidates(
      INITIAL_VOLUNTEERS.map((v) => ({ ...v, acceptedThisSession: 'pending' })),
      foodCategory
    );
    const firstEligible = ranked.find((v) => v.eligible) || null;
    const safeUntilLabel = formatTimeOffsetFromBase(19, 30, safety.minutesRemaining);

    setVolunteers(ranked);
    setHasPostedCurrent(true);

    setDonation((prev) => ({
      ...prev,
      donorName: preset.donorName,
      donorSource,
      title: preset.title,
      foodCategory,
      portionsPosted: portions,
      portionsConfirmed: portions,
      portionsHandedOut: 0,
      minutesRemaining: safety.minutesRemaining,
      clockState: safety.clockState,
      keptTempControlled,
      dietaryTags: dietaryTags.length ? dietaryTags : ['Veg'],
      photoPresetId: preset.id,
      aiSummary: preset.aiDetectedLabel,
      aiConfidence: preset.aiConfidence,
      aiFlags: preset.aiFlags,
      safeUntilLabel,
      stage: safety.isBlocked
        ? 'blocked_unsafe'
        : firstEligible
        ? 'offered_to_volunteer'
        : 'escalated_to_hub',
      assignedVolunteerId: firstEligible ? firstEligible.id : null,
      legEtaMinutes: firstEligible ? firstEligible.etaMinutes : 15,
      legDistanceKm: firstEligible ? firstEligible.distanceKm : 2.0,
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
      rejectionReason: null,
      neighbourStatus: 'waiting',
      handoverLog: [
        {
          id: 'log-post-1',
          timestamp: '7:30 pm',
          actorRole: 'Donor',
          actorName: preset.donorName,
          action: 'Surplus posted',
          detail: `${portions} portions (${preset.title}).`,
        },
        {
          id: 'log-post-2',
          timestamp: '7:30 pm',
          actorRole: 'System Rule',
          actorName: 'Safe-Until Clock',
          action: safety.isBlocked
            ? 'Blocked by safety rule'
            : `Clock ${safety.clockState} · OK until ${safeUntilLabel}`,
          detail: safety.isBlocked
            ? safety.blockReason || 'Blocked'
            : firstEligible
            ? `Offer sent to ${firstEligible.name}.`
            : 'Escalated to Hub Steward.',
        },
      ],
    }));
  };

  const handleTogglePickupChecklist = (key: keyof RelayDonation['pickupChecklist']) => {
    setDonation((prev) => ({
      ...prev,
      pickupChecklist: {
        ...prev.pickupChecklist,
        [key]: !prev.pickupChecklist[key],
      },
    }));
  };

  const handleAcceptLeg = () => {
    const vol = volunteers.find((v) => v.id === donation.assignedVolunteerId);
    setDonation((prev) => ({
      ...prev,
      stage: 'picked_up',
      handoverLog: appendLog(
        prev.handoverLog,
        'Volunteer',
        vol ? vol.name : 'Aisha R.',
        'Leg accepted',
        '3-point pickup check passed.',
        '7:42 pm'
      ),
    }));
  };

  const handleDeclineLeg = () => {
    const currentId = donation.assignedVolunteerId;
    const declinedName = volunteers.find((v) => v.id === currentId)?.name || 'Volunteer';

    const updated = rankVolunteerCandidates(
      volunteers.map((v) =>
        v.id === currentId ? { ...v, acceptedThisSession: 'declined' } : v
      ),
      donation.foodCategory
    );
    const nextEligible = updated.find((v) => v.eligible) || null;
    setVolunteers(updated);

    setDonation((prev) => ({
      ...prev,
      assignedVolunteerId: nextEligible ? nextEligible.id : null,
      legEtaMinutes: nextEligible ? nextEligible.etaMinutes : prev.legEtaMinutes,
      legDistanceKm: nextEligible ? nextEligible.distanceKm : prev.legDistanceKm,
      stage: nextEligible ? 'offered_to_volunteer' : 'escalated_to_hub',
      pickupChecklist: {
        containerSealed: false,
        looksSmellsNormal: false,
        withinClock: false,
      },
      handoverLog: appendLog(
        prev.handoverLog,
        'Volunteer',
        declinedName,
        'Declined offer',
        nextEligible
          ? `Offered to ${nextEligible.name}.`
          : 'Escalated to Hub Steward.',
        '7:45 pm'
      ),
    }));
  };

  const handleCompleteDropoff = () => {
    const vol = volunteers.find((v) => v.id === donation.assignedVolunteerId);
    setDonation((prev) => ({
      ...prev,
      stage: 'arrived_at_hub',
      handoverLog: appendLog(
        prev.handoverLog,
        'Volunteer',
        vol ? vol.name : 'Aisha R.',
        'Dropped off at Hub',
        `Arrived at ${prev.hubName}.`,
        '8:05 pm'
      ),
    }));
  };

  const handleToggleHubChecklist = (key: keyof RelayDonation['hubChecklist']) => {
    setDonation((prev) => ({
      ...prev,
      hubChecklist: {
        ...prev.hubChecklist,
        [key]: !prev.hubChecklist[key],
      },
    }));
  };

  const handleConfirmCheckIn = () => {
    setDonation((prev) => ({
      ...prev,
      stage: 'ready_for_neighbour',
      handoverLog: appendLog(
        prev.handoverLog,
        'Hub Steward',
        prev.hubName,
        'Hub check-in confirmed',
        `${prev.portionsConfirmed} portions confirmed. Plate Pass ${prev.platePassCode} issued.`,
        '8:06 pm'
      ),
    }));

    setGamification((prev) => ({
      ...prev,
      carePointsToday: Math.min(prev.dailyPointsCap, prev.carePointsToday + 15),
      carePointsFrozenReason: null,
      verifiedHours: prev.verifiedHours + 0.5,
      neighbourhoodConfirmedPlates:
        prev.neighbourhoodConfirmedPlates + donation.portionsConfirmed,
    }));
  };

  const handleRejectCheckIn = (reason: string) => {
    setDonation((prev) => ({
      ...prev,
      stage: 'hub_rejected',
      rejectionReason: reason,
      handoverLog: appendLog(
        prev.handoverLog,
        'Hub Steward',
        prev.hubName,
        'Batch rejected',
        reason,
        '8:06 pm'
      ),
    }));

    setGamification((prev) => ({
      ...prev,
      carePointsFrozenReason: `Care Points paused: Hub rejected (${reason}).`,
    }));
  };

  const handleHandOutByCode = (code: string): { ok: boolean; message: string } => {
    if (code !== donation.platePassCode) {
      return {
        ok: false,
        message: `Code "${code || 'empty'}" does not match an active pass.`,
      };
    }

    const nextHanded = Math.min(donation.portionsConfirmed, donation.portionsHandedOut + 1);
    setDonation((prev) => ({
      ...prev,
      portionsHandedOut: nextHanded,
      stage: 'collected',
      neighbourStatus: 'collected',
      handoverLog: appendLog(
        prev.handoverLog,
        'Hub Steward',
        prev.hubName,
        `Handed out (#${code})`,
        `Private pickup complete (${nextHanded}/${prev.portionsConfirmed}).`,
        '8:22 pm'
      ),
    }));

    return {
      ok: true,
      message: `Verified code ${code}. Handed out (${nextHanded} of ${donation.portionsConfirmed}).`,
    };
  };

  const handleMarkOnMyWay = () => {
    setDonation((prev) => ({
      ...prev,
      neighbourStatus: 'on_the_way',
      smsReplyHistory: [
        ...prev.smsReplyHistory,
        { sender: 'neighbour', text: '1', time: '8:10 pm' },
        {
          sender: 'system',
          text: `Confirmed: holding your meal until 9:00 pm. Show code ${prev.platePassCode}.`,
          time: '8:10 pm',
        },
      ],
      handoverLog: appendLog(
        prev.handoverLog,
        'Neighbour',
        'Private Pass',
        'Neighbour on the way',
        'Hub notified privately.',
        '8:10 pm'
      ),
    }));
  };

  const handlePassItOn = () => {
    const newCode = String(Math.floor(1000 + Math.random() * 8999));
    setDonation((prev) => ({
      ...prev,
      platePassCode: newCode,
      neighbourStatus: 'passed_on',
      smsReplyHistory: [
        ...prev.smsReplyHistory,
        { sender: 'neighbour', text: '2', time: '8:11 pm' },
        {
          sender: 'system',
          text: `Passed on quietly. New code ${newCode} sent to next matching neighbour.`,
          time: '8:11 pm',
        },
      ],
      handoverLog: appendLog(
        prev.handoverLog,
        'Neighbour',
        'Private Pass',
        'Plate passed on',
        `New private code ${newCode} issued.`,
        '8:11 pm'
      ),
    }));
  };

  const navItems: {
    id: RoleTab;
    label: string;
    Icon: typeof BowlFood;
    activeClass: string;
    mobileActiveClass: string;
  }[] = [
    {
      id: 'donor',
      label: t.nav.donor,
      Icon: BowlFood,
      activeClass: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-xs',
      mobileActiveClass: 'text-orange-700 border-t-2 border-orange-500 bg-orange-50/80',
    },
    {
      id: 'volunteer',
      label: t.nav.volunteer,
      Icon: Bicycle,
      activeClass: 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-xs',
      mobileActiveClass: 'text-emerald-700 border-t-2 border-emerald-600 bg-emerald-50/80',
    },
    {
      id: 'hub',
      label: t.nav.hub,
      Icon: Storefront,
      activeClass: 'bg-gradient-to-r from-sky-600 to-indigo-600 text-white shadow-xs',
      mobileActiveClass: 'text-sky-700 border-t-2 border-sky-600 bg-sky-50/80',
    },
    {
      id: 'neighbour',
      label: t.nav.neighbour,
      Icon: Ticket,
      activeClass: 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-xs',
      mobileActiveClass: 'text-violet-700 border-t-2 border-violet-600 bg-violet-50/80',
    },
    {
      id: 'community',
      label: t.nav.community,
      Icon: UsersThree,
      activeClass: 'bg-gradient-to-r from-rose-500 to-amber-500 text-white shadow-xs',
      mobileActiveClass: 'text-rose-700 border-t-2 border-rose-500 bg-rose-50/80',
    },
  ];

  return (
    <div
      className={`min-h-screen bg-gradient-to-br from-emerald-50/70 via-[#fafaf7] to-amber-50/60 text-slate-900 flex flex-col ${
        largeText ? 'a11y-large-text' : ''
      } ${lowDataMode ? 'low-data-mode' : ''}`}
    >
      {/* Clean Sticky Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-emerald-100 shadow-2xs">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-2.5 shrink-0">
            <PlateRelayLogo size={34} className="shrink-0" />
            <div>
              <span className="text-base font-extrabold tracking-tight text-slate-900 block leading-none">
                {t.appName}
              </span>
              <button
                type="button"
                onClick={() => setLocationModalOpen(true)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-emerald-800 mt-0.5 max-w-[175px]"
                title="Change neighbourhood"
              >
                {detectingLocation ? (
                  <CircleNotch className="w-3 h-3 text-emerald-700 animate-spin shrink-0" weight="bold" />
                ) : (
                  <MapPin className="w-3 h-3 text-emerald-700 shrink-0" weight="fill" />
                )}
                <span className="truncate">
                  {detectingLocation ? 'Locating…' : userLocation.areaLabel}
                </span>
                <CaretDown className="w-2.5 h-2.5 shrink-0 opacity-70" weight="bold" />
              </button>
            </div>
          </div>

          {/* Desktop Navigation Tabs */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1 bg-slate-100 p-1 rounded-xl"
          >
            {navItems.map(({ id, label, Icon, activeClass }) => {
              const active = activeRole === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveRole(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                    active ? activeClass : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  <Icon className="w-4 h-4" weight={active ? 'fill' : 'regular'} />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Language & Accessibility Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              {(
                [
                  { id: 'en', label: 'EN' },
                  { id: 'si', label: 'සිං' },
                  { id: 'ta', label: 'தமி' },
                ] as const
              ).map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setLanguage(l.id)}
                  className={`px-2 py-1 rounded-md text-[11px] font-bold transition-colors ${
                    language === l.id
                      ? 'bg-emerald-700 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setLargeText((v) => !v)}
              title="Large text"
              aria-pressed={largeText}
              className={`p-2 rounded-lg border text-xs transition-colors ${
                largeText
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <TextAa className="w-4 h-4" weight="bold" />
            </button>

            <button
              type="button"
              onClick={() => setLowDataMode((v) => !v)}
              title="Low-data mode"
              aria-pressed={lowDataMode}
              className={`p-2 rounded-lg border text-xs transition-colors ${
                lowDataMode
                  ? 'bg-amber-600 text-white border-amber-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <WifiSlash className="w-4 h-4" weight="bold" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-10">
        {activeRole === 'donor' && (
          <DonorScreen
            t={t}
            selectedPresetId={selectedPresetId}
            foodCategory={foodCategory}
            donorSource={donorSource}
            portions={portions}
            minutesSinceCooked={minutesSinceCooked}
            keptTempControlled={keptTempControlled}
            dietaryTags={dietaryTags}
            hasPostedCurrent={hasPostedCurrent}
            onSelectPreset={handleSelectPreset}
            onChangeCategory={(c) => {
              setFoodCategory(c);
              setHasPostedCurrent(false);
            }}
            onChangeSource={(s) => {
              setDonorSource(s);
              setHasPostedCurrent(false);
            }}
            onChangePortions={setPortions}
            onChangeMinutesSinceCooked={setMinutesSinceCooked}
            onToggleTempControlled={() => setKeptTempControlled((v) => !v)}
            onToggleDietaryTag={handleToggleDietaryTag}
            onRepeatLastPost={handleRepeatLastPost}
            onSubmitPost={handleSubmitPost}
            onGoToVolunteer={() => setActiveRole('volunteer')}
          />
        )}

        {activeRole === 'volunteer' && (
          <VolunteerScreen
            t={t}
            donation={donation}
            volunteers={volunteers}
            forecasts={SURPLUS_FORECASTS}
            pledgedForecastIds={pledgedForecastIds}
            onToggleChecklist={handleTogglePickupChecklist}
            onAcceptLeg={handleAcceptLeg}
            onDeclineLeg={handleDeclineLeg}
            onCompleteDropoff={handleCompleteDropoff}
            onTogglePledge={(id) =>
              setPledgedForecastIds((prev) =>
                prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
              )
            }
            onGoToHub={() => setActiveRole('hub')}
          />
        )}

        {activeRole === 'hub' && (
          <HubScreen
            t={t}
            donation={donation}
            onToggleHubCheck={handleToggleHubChecklist}
            onChangeReceivedPortions={(n) =>
              setDonation((prev) => ({ ...prev, portionsConfirmed: n }))
            }
            onConfirmCheckIn={handleConfirmCheckIn}
            onRejectCheckIn={handleRejectCheckIn}
            onHandOutByCode={handleHandOutByCode}
            onGoToNeighbour={() => setActiveRole('neighbour')}
            onGoToCommunity={() => setActiveRole('community')}
          />
        )}

        {activeRole === 'neighbour' && (
          <NeighbourScreen
            t={t}
            language={language}
            onChangeLanguage={setLanguage}
            donation={donation}
            onMarkOnMyWay={handleMarkOnMyWay}
            onPassItOn={handlePassItOn}
            onSendSmsReply={(r) => (r === '1' ? handleMarkOnMyWay() : handlePassItOn())}
            onGoToCommunity={() => setActiveRole('community')}
          />
        )}

        {activeRole === 'community' && (
          <CommunityScreen
            t={t}
            gamification={gamification}
            donation={donation}
            onCompleteLesson={() =>
              setGamification((prev) => ({
                ...prev,
                foodHandlingLessonDone: true,
                badges: prev.badges.map((b) =>
                  b.id === 'food-handling' ? { ...b, earned: true } : b
                ),
              }))
            }
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 grid grid-cols-5"
      >
        {navItems.map(({ id, label, Icon, mobileActiveClass }) => {
          const active = activeRole === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveRole(id)}
              className={`py-2.5 px-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
                active ? mobileActiveClass : 'text-slate-600 border-t-2 border-transparent'
              }`}
            >
              <Icon className="w-5 h-5" weight={active ? 'fill' : 'regular'} />
              <span className="truncate max-w-full">{label}</span>
            </button>
          );
        })}
      </nav>

      <LocationModal
        isOpen={locationModalOpen}
        currentLocation={userLocation}
        detecting={detectingLocation}
        errorMessage={locationError}
        onClose={() => setLocationModalOpen(false)}
        onAutoDetect={() => void handleAutoDetectLocation(true)}
        onSelectManual={handleSelectManualLocation}
      />
    </div>
  );
}

export default App;
