import { relayGuide } from '../data/relayGuide';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowsClockwise,
  WarningOctagon,
  Warning,
  CheckCircle,
  ThermometerHot,
  UploadSimple,
  Trash,
  CheckSquare,
  Square,
  Sparkle,
  CircleNotch,
  CaretDown,
  X,
  MapPin,
  User,
  NavigationArrow,
} from '@phosphor-icons/react';
import type {
  DietaryTag,
  DonorDraft,
  DonorSource,
  FoodCategory,
  PhotoPresetId,
  RelayDonation,
  VolunteerCandidate,
} from '../types';
import type { TranslationPack } from '../data/translations';
import { PHOTO_PRESETS } from '../data/mockData';
import {
  deriveSafetyFlags,
  evaluateSafetyRules,
  formatTimeOffsetFromNow,
} from '../logic/safetyAndMatching';
import {
  analyzeFoodPhotoQuality,
  compressImageToDataUrl,
} from '../logic/foodQualityAi';
import { MAX_MEALS, readDonorInputs } from '../logic/numberInputs';
import { NumberRangeError } from './NumberRangeError';
import { ClockBanner } from './ClockBanner';
import { LiveTrackerCard } from './LiveTrackerCard';
import { NearbyDispatchMap } from './NearbyDispatchMap';
import { getDonationHubCoordinates, getDonationPickupCoordinates } from '../logic/location';
import { useScreenCardEffects } from '../logic/useScreenCardEffects';
import { useLanguageCopy } from '../logic/languageContext';

interface DonorScreenProps {
  t: TranslationPack;
  draft: DonorDraft;
  activeDonation: RelayDonation | null;
  assignedVolunteer: VolunteerCandidate | null;
  hasLastPost: boolean;
  lastPostedTitle?: string;
  onUpdateDraft: (patch: Partial<DonorDraft>) => void;
  onToggleDietaryTag: (tag: DietaryTag) => void;
  onRepeatLastPost: () => void;
  onSubmitPost: () => void;
  onStartNewPost: () => void;
  onConfirmHandedOver: () => void;
}

const ALL_CATEGORIES: { id: FoodCategory; label: string }[] = [
  { id: 'cooked', label: 'Cooked meal' },
  { id: 'bakery', label: 'Bread & buns' },
  { id: 'packaged', label: 'Sealed pack' },
  { id: 'produce', label: 'Fruits & veg' },
];

const ALL_SOURCES: { id: DonorSource; label: string }[] = [
  { id: 'cafe', label: 'Café' },
  { id: 'bakery', label: 'Bakery' },
  { id: 'hotel', label: 'Hotel' },
  { id: 'household', label: 'Home' },
];

const ALL_DIETARY: DietaryTag[] = ['Veg', 'Non-Veg', 'Halal', 'No Beef', 'No Pork', 'Dairy-Free'];

export const DonorScreen: React.FC<DonorScreenProps> = ({
  t,
  draft,
  activeDonation,
  assignedVolunteer,
  hasLastPost,
  lastPostedTitle,
  onUpdateDraft,
  onToggleDietaryTag,
  onRepeatLastPost,
  onSubmitPost,
  onStartNewPost,
  onConfirmHandedOver,
}) => {
  const { copy, translate, language } = useLanguageCopy();
  const screenRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const aiRequestIdRef = useRef(0);
  // A result from the previous screen must not update another guest's draft.
  useEffect(() => () => { aiRequestIdRef.current += 1; }, []);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [validationMsg, setValidationMsg] = useState<string | null>(null);
  const [analyzingAi, setAnalyzingAi] = useState(false);
  const [aiStatusMsg, setAiStatusMsg] = useState<string>('Checking your photo with AI…');
  const [aiError, setAiError] = useState(false);
  const [showMoreDetails, setShowMoreDetails] = useState(false);
  const [foodDetailsConfirmed, setFoodDetailsConfirmed] = useState(false);
  const [containerSealError, setContainerSealError] = useState(false);
  const [expiredNoticeDismissed, setExpiredNoticeDismissed] = useState(false);
  const [isNewPostMode, setIsNewPostMode] = useState(false);
  const [validateNumbers, setValidateNumbers] = useState(false);
  const { portionsInput, portions, timing } = readDonorInputs(draft, Date.now());
  const showPortionError = portions === null && (validateNumbers || draft.portions !== undefined);
  const showTimeError = !timing && (validateNumbers || draft.timeEnteredAtMs !== undefined);
  const timeLabel = copy.donorExtra.timeLabel[draft.foodCategory === 'unselected' ? 'cooked' : draft.foodCategory];
  const updateMinutes = (value: string) => {
    onUpdateDraft({ elapsedMinutesInput: value, timeEnteredAtMs: Date.now() });
  };

  useEffect(() => {
    setExpiredNoticeDismissed(false);
    setIsNewPostMode(false);
  }, [activeDonation?.id]);

  const safeDietaryTags: DietaryTag[] = Array.isArray(draft.dietaryTags)
    ? draft.dietaryTags
    : [];

  const activePreset =
    draft.presetId !== 'custom_upload'
      ? PHOTO_PRESETS.find(
          (p) => p.id === (draft.presetId as Exclude<PhotoPresetId, 'custom_upload'>)
        )
      : undefined;

  const baseFlags = deriveSafetyFlags({
    title: draft.title ?? '',
    containerSealedConfirmed: Boolean(draft.containerSealedConfirmed),
    presetFlags: activePreset?.aiFlags,
  });

  const aiFlags = Array.isArray(draft.aiAnalysis?.flags) ? draft.aiAnalysis.flags : [];
  const mergedFlags = draft.aiAnalysis
    ? [...aiFlags.filter((f) => f.code !== 'open_lid'), ...baseFlags]
    : baseFlags;

  const safety = evaluateSafetyRules({
    foodCategory: draft.foodCategory,
    donorSource: draft.donorSource,
    minutesSinceCooked: timing?.elapsed ?? 0,
    keptTempControlled: Boolean(draft.keptTempControlled),
    aiFlags: mergedFlags,
  });

  const safetyReasons = [
    ...(safety.blockReason ? [safety.blockReason] : []),
    ...safety.detectedFlags
      .filter((flag) => flag.code !== 'open_lid')
      .map((flag) => flag.message),
  ].filter((reason, index, all) => all.indexOf(reason) === index);
  const suggestedDietaryTags = Array.isArray(draft.aiAnalysis?.suggestedDietaryTags)
    ? draft.aiAnalysis.suggestedDietaryTags
    : [];

  const safeUntilLabel = formatTimeOffsetFromNow(safety.minutesRemaining, timing?.minuteStartMs);

  const runPhotoAiAnalysis = async (photoDataUrl: string) => {
    const requestId = ++aiRequestIdRef.current;
    setAnalyzingAi(true);
    setFoodDetailsConfirmed(false);
    setValidationMsg(null);
    setAiStatusMsg('Looking at your food photo…');
    setAiError(false);
    try {
      const analysis = await analyzeFoodPhotoQuality({
        photoDataUrl,
        language,
        onStatus: (msg) => {
          if (requestId === aiRequestIdRef.current) setAiStatusMsg(msg);
        },
      });

      if (requestId !== aiRequestIdRef.current) return;
      onUpdateDraft({
        photoDataUrl,
        presetId: 'custom_upload',
        aiAnalysis: analysis,
        ...(analysis.isFood
          ? {
              title: analysis.detectedFoodTitle,
              foodCategory: analysis.detectedCategory,
              // Only apply broad visual suggestions. Ingredient, halal and
              // allergen claims still require confirmation from the donor.
              dietaryTags: analysis.suggestedDietaryTags.filter(
                (tag): tag is DietaryTag => tag === 'Veg' || tag === 'Non-Veg'
              ),
            }
          : { dietaryTags: [] }),
      });
      if (analysis.isFood && analysis.qualityGrade !== 'Unsafe / Blocked') {
        setShowMoreDetails(true);
      }
    } catch (err) {
      if (requestId !== aiRequestIdRef.current) return;
      console.error('Vision AI analysis failed:', err);
      setAiError(true);
    } finally {
      if (requestId === aiRequestIdRef.current) setAnalyzingAi(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setValidationMsg(null);
    setFoodDetailsConfirmed(false);
    const uploadRequestId = ++aiRequestIdRef.current;
    setAnalyzingAi(true);
    setAiStatusMsg('Preparing your photo…');
    setPhotoError(null);
    setAiError(false);
    onUpdateDraft({ photoDataUrl: undefined, aiAnalysis: undefined });
    try {
      const dataUrl = await compressImageToDataUrl(file);
      if (uploadRequestId !== aiRequestIdRef.current) return;
      onUpdateDraft({
        photoDataUrl: dataUrl,
        presetId: 'custom_upload',
        aiAnalysis: undefined,
      });
      await runPhotoAiAnalysis(dataUrl);
    } catch {
      if (uploadRequestId === aiRequestIdRef.current) {
        setPhotoError('Could not open that photo. Please pick a JPG or PNG.');
        setAnalyzingAi(false);
      }
    } finally {
      e.target.value = '';
    }
  };


  const handleDemoPhoto = async () => {
    setValidationMsg(null);
    setPhotoError(null);
    setAiError(false);
    const requestId = ++aiRequestIdRef.current;
    setAnalyzingAi(true);
    setAiStatusMsg('Loading demo food photo…');
    onUpdateDraft({ photoDataUrl: undefined, aiAnalysis: undefined });

    try {
      const response = await fetch('/images/demo/rice-curry-demo.jpg');
      if (!response.ok) throw new Error('Demo photo unavailable');
      const file = new File([await response.blob()], 'rice-curry-demo.jpg', {
        type: 'image/jpeg',
      });
      const dataUrl = await compressImageToDataUrl(file);
      if (requestId !== aiRequestIdRef.current) return;

      onUpdateDraft({
        photoDataUrl: dataUrl,
        presetId: 'custom_upload',
        aiAnalysis: undefined,
        title: 'Rice and curry',
      });
      await runPhotoAiAnalysis(dataUrl);
    } catch (err) {
      if (requestId !== aiRequestIdRef.current) return;
      console.error('Demo food photo could not be loaded:', err);
      setPhotoError('Could not load the demo food photo. Please try again.');
      setAnalyzingAi(false);
    }
  };

  const isSamplePreset = draft.presetId !== 'custom_upload';
  const showSafetyClock = Boolean(foodDetailsConfirmed && timing && !analyzingAi && (draft.aiAnalysis || isSamplePreset));
  const aiFoodDetailsBlocked = Boolean(
    draft.aiAnalysis &&
      (!draft.aiAnalysis.isFood || draft.aiAnalysis.qualityGrade === 'Unsafe / Blocked')
  );
  const donorPhotoAiPassed = Boolean(
    draft.photoDataUrl &&
      draft.aiAnalysis &&
      !analyzingAi &&
      !aiError &&
      draft.aiAnalysis.isFood &&
      draft.aiAnalysis.qualityGrade !== 'Unsafe / Blocked'
  );

  const handleFormSubmit = () => {
    if (!isSamplePreset && analyzingAi) {
      setValidationMsg('Please wait while AI finishes checking your food photo.');
      return;
    }
    if (!isSamplePreset && !draft.photoDataUrl) {
      screenRef.current?.querySelector<HTMLButtonElement>('.pr-donor-photo-upload')?.focus();
      setValidationMsg('Please add a food photo in Step 1 — AI food check is required before sharing.');
      return;
    }
    if (!isSamplePreset && (!draft.aiAnalysis || aiError || !donorPhotoAiPassed)) {
      screenRef.current?.querySelector<HTMLButtonElement>(aiFoodDetailsBlocked ? '#change-photo' : '#retry-photo')?.focus();
      setValidationMsg(aiFoodDetailsBlocked ? relayGuide[language].newPhoto :
        'Food image check with AI must pass first — tap "Check again" on your photo.');
      return;
    }
    if (draft.foodCategory === 'unselected' || draft.donorSource === 'unselected') {
      setShowMoreDetails(true);
      setValidationMsg('Please select the food type and source in More food details and storage.');
      return;
    }
    if (!(draft.donorName ?? '').trim() || !(draft.title ?? '').trim()) {
      const missing = draft.donorName?.trim() ? '#food-title-input' : '#donor-name-input';
      screenRef.current?.querySelector<HTMLInputElement>(missing)?.focus();
      setValidationMsg('Please type your name and what food you are sharing.');
      return;
    }
    setValidationMsg(null);
    if (portions === null || !timing) {
      setValidateNumbers(true);
      const field = portions === null ? '#portions-input' : '#cooked-mins-input';
      screenRef.current?.querySelector<HTMLInputElement>(field)?.focus();
      return;
    }
    setValidateNumbers(false);
    setExpiredNoticeDismissed(true);
    onSubmitPost();
  };

  const handleStartAnotherFood = () => {
    aiRequestIdRef.current += 1;
    setIsNewPostMode(true);
    setExpiredNoticeDismissed(true);
    setValidationMsg(null);
    setPhotoError(null);
    setAiError(false);
    setAnalyzingAi(false);
    setShowMoreDetails(false);
    setFoodDetailsConfirmed(false);
    setValidateNumbers(false);
    onStartNewPost();
  };

  const isDelivered = Boolean(
    activeDonation &&
      (activeDonation.stage === 'arrived_at_hub' ||
        activeDonation.stage === 'ready_for_neighbour' ||
        activeDonation.stage === 'collected')
  );
  const isExpired = Boolean(
    activeDonation &&
      (activeDonation.stage === 'cancelled_expired' ||
        (!isDelivered && Number.isFinite(activeDonation.safeUntilMs) && Date.now() >= activeDonation.safeUntilMs))
  );
  const showTracker = Boolean(
    !isNewPostMode &&
      activeDonation &&
      !isExpired &&
      activeDonation.stage !== 'blocked_unsafe' &&
      activeDonation.stage !== 'hub_rejected' &&
      !isDelivered
  );
  const hasLiveTrackerMap = Boolean(
    activeDonation?.volunteerAccepted && activeDonation?.liveTracking?.active
  );
  useScreenCardEffects(screenRef, [showTracker, isDelivered]);

  const helperLabel = activeDonation?.volunteerAccepted && assignedVolunteer
    ? assignedVolunteer.name : relayGuide[language].waiting;
  const hubDisplayName = activeDonation?.hubName || 'Nearest Local Community Hub';
  const receiverAlias =
    activeDonation?.platePasses?.[0]?.neighbourAlias || 'Neighbour';

  return (
    <div ref={screenRef} className="pr-role-screen pr-role-screen--donor w-full space-y-3">
      {/* Compact Header */}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl lg:text-[28px] font-medium tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">
            {showTracker
              ? activeDonation?.stage === 'picked_up'
                ? copy.donorExtra.trackingHeading
                : copy.donorExtra.pendingHeading
              : t.donor.heading}
          </h1>
          <p className="text-xs sm:text-sm text-[#5e554a] mt-0.5">
            {showTracker
              ? activeDonation?.stage === 'picked_up'
                ? copy.donorExtra.trackingSubhead
                : copy.donorExtra.pendingSubhead
              : copy.donorExtra.stepsSubhead}
          </p>
        </div>
        {showTracker ? (
          <button
            type="button"
            onClick={handleStartAnotherFood}
            className="pr-btn h-9 inline-flex items-center gap-2 px-3.5 rounded-[10px] border border-[#1f1b16]/15 bg-[#fdfbf7] text-xs sm:text-sm font-medium text-[#1f1b16] hover:bg-[#efe9df]"
          >
            <span>{copy.donorExtra.shareAnotherBtn}</span>
          </button>
        ) : (
          hasLastPost && !isExpired && !isDelivered && !isNewPostMode && (
            <button
              type="button"
              onClick={onRepeatLastPost}
              title={translate(`Fill from ${lastPostedTitle || 'last post'}`)}
              className="pr-btn h-9 inline-flex items-center gap-2 px-3.5 rounded-[10px] border border-[#1f1b16]/10 bg-[#fdfbf7] text-xs sm:text-sm font-medium text-[#1f1b16] hover:bg-[#efe9df]"
            >
              <ArrowsClockwise className="w-4 h-4 text-[#5c5347]" weight="regular" aria-hidden="true" />
              <span>{t.donor.repeatLast}</span>
            </button>
          )
        )}
      </div>

      {!isNewPostMode && activeDonation?.stage === 'hub_rejected' && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-900">{relayGuide[language].rejected}</p>
      )}
      {(isExpired || isDelivered) && activeDonation && !isNewPostMode ? (
        <div className="space-y-4">
          <section
            role={isExpired ? 'alert' : 'status'}
            className={`rounded-3xl border px-6 py-6 sm:px-7 sm:py-7 flex items-start gap-3.5 shadow-sm ${
              isExpired
                ? 'border-red-300 bg-red-50 text-red-800'
                : 'border-[#15693b]/25 bg-[#15693b]/8 text-[#15693b]'
            }`}
          >
            {isExpired ? (
              <WarningOctagon className="w-7 h-7 shrink-0 mt-0.5" weight="fill" aria-hidden="true" />
            ) : (
              <CheckCircle className="w-7 h-7 shrink-0 mt-0.5" weight="fill" aria-hidden="true" />
            )}
            <div className="min-w-0 space-y-1.5">
              <p className="text-lg sm:text-xl font-semibold leading-snug">
                {isExpired ? translate('Food Expired') : translate('Food delivered')}
              </p>
              <p className="text-sm sm:text-base leading-relaxed opacity-95">
                {isExpired
                  ? `${activeDonation.title} expired at ${activeDonation.safeUntilLabel}. ${translate('The delivery has been automatically cancelled.')}`
                  : `${activeDonation.title} ${copy.donorExtra.deliveredPrefix} ${activeDonation.hubName}${copy.donorExtra.deliveredSuffix}`}
              </p>
            </div>
          </section>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={handleStartAnotherFood}
              className="pr-btn h-11 sm:h-12 px-6 rounded-xl bg-[#15693b] text-white text-sm sm:text-base font-semibold hover:bg-[#115430]"
            >
              {copy.donorExtra.shareAnotherBtn}
            </button>
          </div>
        </div>
      ) : (
        <>
          {isExpired && activeDonation && !expiredNoticeDismissed && !isNewPostMode && (
            <section role="alert" className="rounded-2xl border border-red-300 bg-red-50 p-3 space-y-1">
              <p className="text-sm font-semibold text-red-800">{translate('Food Expired')}</p>
              <p className="text-xs text-red-800">
                {activeDonation.title} expired at {activeDonation.safeUntilLabel}. The delivery has been automatically cancelled.
              </p>
            </section>
          )}

{showTracker && activeDonation ? (
  <div className="pr-donor-tracking-grid grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch lg:min-h-[calc(100vh-195px)] [overflow-wrap:anywhere]">
    {/* Left: Full-height Map */}
    <div className="lg:col-span-6 min-w-0 flex flex-col gap-3">
      <div className="min-w-0 flex-1 min-h-[420px] rounded-2xl overflow-hidden flex flex-col">
        {hasLiveTrackerMap ? (
          <LiveTrackerCard
            donation={activeDonation}
            assignedVolunteer={assignedVolunteer}
            viewerRole="donor"
            mapOnly
          />
        ) : (
          <NearbyDispatchMap
            mode={activeDonation.hubAccepted === true ? 'volunteers' : 'hubs'}
            anchor={
              activeDonation.hubAccepted === true
                ? getDonationHubCoordinates(activeDonation)
                : getDonationPickupCoordinates(activeDonation)
            }
            placeLabel={
              activeDonation.hubAccepted === true
                ? activeDonation.hubArea
                : activeDonation.donorArea
            }
            donationTitle={activeDonation.title}
            hasVolunteers={Boolean(assignedVolunteer)}
          />
        )}
      </div>
      {activeDonation.hubAccepted === true && !activeDonation.volunteerAccepted && !assignedVolunteer && (
        <p role="status" className="rounded-xl border border-[#b45309]/25 bg-[#fffbeb] px-4 py-3 text-sm font-medium text-[#78350f] shrink-0">
          {copy.header.noVolunteersNote}
        </p>
      )}
    </div>

    {/* Right: Stretched Status, People Details & Handover Cards */}
    <div className="lg:col-span-6 flex flex-col gap-3.5 min-w-0 h-full">
      {/* Shared Food Summary */}
      <div className="pr-card-reveal rounded-2xl border border-[#15693b]/25 bg-[#fdfbf7] px-5 py-4 flex flex-wrap items-center justify-between gap-2 shrink-0 shadow-[0_1px_3px_rgba(31,27,22,0.04)]">
        <div className="space-y-0.5">
          <p className="text-base font-medium text-[#15693b] flex items-center gap-2">
            <CheckCircle className="w-4 h-4 shrink-0" weight="fill" aria-hidden="true" />
            <span>
              {copy.donorExtra.sharedPrefix} {activeDonation.portionsPosted}{' '}
              {copy.donorExtra.mealsWord} ({activeDonation.title})
            </span>
          </p>
          <p className="text-xs sm:text-sm text-[#5e554a]">
            {copy.donorExtra.fromPrefix} {activeDonation.donorName} ·{' '}
            {t.common.safeUntil} {activeDonation.safeUntilLabel}
          </p>
        </div>
      </div>

      {/* Helper & Receiver Live Details Panel (stretches to fill remaining height) */}
      <div className="pr-donor-tracking-details rounded-2xl border border-[#1f1b16]/12 bg-[#fdfbf7] text-[#1f1b16] p-5 flex-1 flex flex-col justify-between gap-4 shadow-[0_1px_3px_rgba(31,27,22,0.04)]">
        <div className="pr-donor-tracking-people grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
          <div className="rounded-xl bg-[#f7f4ee] border border-[#1f1b16]/10 p-4 flex flex-col justify-center gap-1.5">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#5e554a] flex items-center gap-1.5">
              <NavigationArrow className="w-3.5 h-3.5 text-[#15693b] shrink-0" weight="regular" aria-hidden="true" />
              <span>{translate('Helper delivering food')}</span>
            </p>
            <p className="text-base font-semibold text-[#1f1b16] truncate">{helperLabel}</p>
            {hasLiveTrackerMap && (
              <p className="text-xs text-[#5e554a]">
                {activeDonation.liveTracking?.usingRealGps && activeDonation.liveTracking.locationLabel?.startsWith('Live GPS')
                  ? translate('Live GPS location shared') : translate('Route estimate only')}
              </p>
            )}
          </div>

          <div className="rounded-xl bg-[#f7f4ee] border border-[#1f1b16]/10 p-4 flex flex-col justify-center gap-1.5">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#5e554a] flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#15693b] shrink-0" weight="regular" aria-hidden="true" />
              <span>{translate('Person receiving meal')}</span>
            </p>
            <p className="text-base font-semibold text-[#1f1b16] truncate">
              {activeDonation?.acceptedReceiverUserId || activeDonation?.receiverDecision?.startsWith('accepted')
                ? receiverAlias
                : translate('Pending')}
            </p>
          </div>
        </div>

        <div className="pt-3 border-t border-[#1f1b16]/10 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="text-[#5e554a]">{translate('Delivery destination')}</span>
          <span className="font-medium text-[#15693b] flex items-center gap-1.5">
            <MapPin className="w-4 h-4 shrink-0" weight="regular" aria-hidden="true" />
            <span>{hubDisplayName}</span>
          </span>
        </div>
      </div>

      {/* Food Handover Card */}
      <div className="pr-donor-handover-card rounded-2xl border border-[#15693b]/20 bg-[#fdfbf7] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 shadow-[0_1px_3px_rgba(31,27,22,0.04)]">
        <div className="min-w-0 space-y-0.5">
          <p className="text-base font-semibold text-[#1f1b16]">{translate('Food handover')}</p>
          <p className="text-xs sm:text-sm text-[#5e554a]">
            {translate('Confirm when you have physically given the food to the volunteer.')}
          </p>
        </div>
        <button
          type="button"
          onClick={onConfirmHandedOver}
          disabled={
            Boolean(activeDonation.donorHandedOver) ||
            !activeDonation.volunteerAccepted
          }
          className="pr-btn w-full sm:w-auto min-w-[170px] h-12 px-6 rounded-xl bg-[#15693b] hover:bg-[#115430] text-white text-sm sm:text-base font-semibold disabled:opacity-50 disabled:cursor-not-allowed shrink-0 transition-colors"
        >
          {activeDonation.donorHandedOver ? translate('Handed over ✓') : translate('Handed over')}
        </button>
      </div>
    </div>
  </div>
) : (
            <>
              {!isNewPostMode && isDelivered && activeDonation && (
                <div className="space-y-4">
                  <div
                    role="status"
                    className="pr-card-reveal rounded-3xl border border-[#15693b]/25 bg-[#15693b]/8 px-6 py-6 flex items-start gap-3.5 text-[#15693b]"
                  >
                    <CheckCircle className="w-7 h-7 shrink-0 mt-0.5" weight="fill" aria-hidden="true" />
                    <div className="min-w-0 space-y-1">
                      <p className="text-lg sm:text-xl font-semibold">{translate('Food delivered')}</p>
                      <p className="text-sm sm:text-base leading-relaxed">
                        <span className="font-medium">{activeDonation.title}</span> {copy.donorExtra.deliveredPrefix}{' '}
                        {activeDonation.hubName}
                        {copy.donorExtra.deliveredSuffix}
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={handleStartAnotherFood}
                      className="pr-btn h-11 px-6 rounded-xl bg-[#15693b] text-white text-sm sm:text-base font-semibold hover:bg-[#115430]"
                    >
                      {copy.donorExtra.shareAnotherBtn}
                    </button>
                  </div>
                </div>
              )}

            {/* Two-column grid for Step 1 & Step 2 */}
<div className="pr-donor-steps-grid grid grid-cols-1 lg:grid-cols-2 gap-3 items-stretch">
 {/* STEP 1: Photo + AI Auto-Fill */}
<section className="pr-donor-step1 rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-3.5 sm:p-4 min-w-0 flex flex-col justify-between gap-3">
  <div className="space-y-2.5 flex-1 flex flex-col">
    <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-[#1f1b16]/10">
      <h2 className="text-base sm:text-lg font-medium text-[#1f1b16] flex items-center gap-2 min-w-0">
        <span className="w-6 h-6 shrink-0 rounded-full bg-[#15693b] text-[#fdfbf7] text-xs font-mono font-semibold inline-flex items-center justify-center shrink-0">
          1
        </span>
        <span className="break-words">{copy.donorExtra.step1Title}</span>
      </h2>
      {!isSamplePreset && !donorPhotoAiPassed && (
        <span className="px-2.5 py-0.5 rounded-full bg-[#b45309]/15 text-[#78350f] text-xs font-medium shrink-0">
          {copy.donorExtra.aiRequiredBadge}
        </span>
      )}
    </div>

    <input
      ref={fileInputRef}
      type="file"
      accept="image/*"
      aria-label={translate('Upload or take a food photo')}
      onChange={(e) => void handlePhotoUpload(e)}
      className="hidden"
    />

    {draft.photoDataUrl ? (
      <div className="rounded-xl overflow-hidden border border-[#1f1b16]/10 bg-[#f7f4ee]">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-2.5 bg-[#efe9df]/60">
          <img
            src={draft.photoDataUrl}
            alt={translate('Your food photo')}
            className="w-full sm:w-44 h-28 sm:h-28 object-cover rounded-lg block shrink-0"
          />
          <div className="min-w-0 flex-1 flex flex-col justify-between gap-2.5">
            <span className="text-sm font-medium text-[#15693b]">
              {analyzingAi ? copy.donorExtra.checkingPhoto : translate('Photo ready')}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                id="retry-photo"
                disabled={analyzingAi}
                onClick={() => draft.photoDataUrl && void runPhotoAiAnalysis(draft.photoDataUrl)}
                className="h-8 px-3 rounded-lg border border-[#15693b]/25 bg-[#15693b]/10 text-xs sm:text-sm font-medium text-[#15693b] hover:bg-[#15693b]/15 disabled:opacity-50"
              >
                {translate('Check again')}
              </button>
              <button
                type="button"
                id="change-photo"
                onClick={() => fileInputRef.current?.click()}
                className="h-8 px-3 rounded-lg border border-[#1f1b16]/10 bg-[#fdfbf7] text-xs sm:text-sm font-medium text-[#1f1b16] hover:bg-[#efe9df]"
              >
                {translate('Change photo')}
              </button>
              <button
                type="button"
                onClick={() => {
                  aiRequestIdRef.current += 1;
                  setAnalyzingAi(false);
                  setAiError(false);
                  setPhotoError(null);
                  onUpdateDraft({ photoDataUrl: undefined, aiAnalysis: undefined });
                }}
                aria-label={translate('Remove photo')}
                className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#1f1b16]/10 bg-[#fdfbf7] text-[#5c5347] hover:text-[#dc2626]"
              >
                <Trash className="w-4 h-4" weight="regular" />
              </button>
            </div>
          </div>
        </div>
      </div>
    ) : (
      !draft.aiAnalysis && (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="pr-donor-photo-upload w-full min-h-[112px] flex-1 rounded-xl border-2 border-dashed border-[#15693b]/35 bg-[#f7f4ee] hover:bg-[#efe9df]/70 transition-colors flex flex-col items-center justify-center gap-2 p-4 text-center"
        >
          <span className="w-10 h-10 rounded-full bg-[#fdfbf7] border border-[#1f1b16]/10 flex items-center justify-center">
            <UploadSimple className="w-5 h-5 text-[#15693b]" weight="regular" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm sm:text-base font-medium text-[#1f1b16]">
              {copy.donorExtra.takePhotoBtn}
            </p>
            <p className="text-xs sm:text-sm text-[#5e554a]">
              {copy.donorExtra.photoHint}
            </p>
          </div>
        </button>
      )
    )}


    {!draft.photoDataUrl && !draft.aiAnalysis && (
      <button
        type="button"
        disabled={analyzingAi}
        onClick={() => void handleDemoPhoto()}
        className="w-full min-h-10 inline-flex items-center justify-center gap-2 rounded-xl border border-[#15693b]/25 bg-[#15693b]/8 px-3 py-2 text-sm font-medium text-[#15693b] hover:bg-[#15693b]/12 disabled:opacity-50 transition-colors"
      >
        <Sparkle className="w-4 h-4" weight="fill" aria-hidden="true" />
        <span>{translate('Try demo rice and curry photo')}</span>
      </button>
    )}

    {photoError && <p role="alert" className="text-xs sm:text-sm text-[#dc2626]">{translate(photoError)}</p>}
    {aiError && (
      <div
        role="alert"
        className="rounded-xl border border-[#b45309]/25 bg-[#fffbeb] px-3 py-2 text-xs sm:text-sm text-[#78350f] flex flex-wrap items-center justify-between gap-2"
      >
        <span>{relayGuide[language].photoError}</span>
      </div>
    )}

    {analyzingAi && (
      <div
        role="status"
        aria-live="polite"
        className="pr-donor-ai-status rounded-xl border border-[#15693b]/20 bg-[#15693b]/5 px-3 py-2 flex items-center gap-2 text-xs sm:text-sm text-[#15693b]"
      >
        <CircleNotch className="w-4 h-4 animate-spin shrink-0" weight="regular" aria-hidden="true" />
        <span>{translate(aiStatusMsg)}</span>
      </div>
    )}

    {!aiError && !analyzingAi && draft.aiAnalysis && (
      <div
        role="status"
        aria-live="polite"
        className={`rounded-xl border p-3.5 self-start w-full min-w-0 flex flex-col gap-2 text-xs sm:text-sm ${
          draft.aiAnalysis.qualityGrade === 'Unsafe / Blocked'
            ? 'bg-[#fef2f2] border-[#dc2626]/25 text-[#7f1d1d]'
            : draft.aiAnalysis.qualityGrade === 'Needs Check'
            ? 'bg-[#eff6ff] border-[#3b82f6]/35 text-[#1e40af]'
            : 'bg-[#fffbeb]/80 border-[#d97706]/30 text-[#1f1b16]'
        }`}
      >
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-sm sm:text-base inline-flex items-center gap-1.5">
              <Sparkle className={`w-4 h-4 shrink-0 ${draft.aiAnalysis.qualityGrade === 'Needs Check' ? 'text-[#2563eb]' : 'text-[#15693b]'}`} weight="fill" aria-hidden="true" />
              <span>
                {draft.aiAnalysis.qualityGrade === 'Unsafe / Blocked'
                  ? copy.donorExtra.aiResultBlocked
                  : draft.aiAnalysis.qualityGrade === 'Needs Check'
                  ? copy.donorExtra.aiResultNeedsCheck
                  : copy.donorExtra.aiResultOk}
              </span>
            </span>
          </div>
          <p className={`leading-relaxed ${draft.aiAnalysis.qualityGrade === 'Needs Check' ? 'text-[#1e40af]' : 'text-[#4b5563]'}`}>{draft.aiAnalysis.summary}</p>
          <p className={`text-xs sm:text-sm leading-snug font-medium ${draft.aiAnalysis.qualityGrade === 'Needs Check' ? 'text-[#1d4ed8]' : 'text-[#78350f]'}`}>
            {copy.donorExtra.aiSafetyDisclaimer}
          </p>
        </div>

        {draft.aiAnalysis.isFood && suggestedDietaryTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {suggestedDietaryTags.map((tag) => (
              <span
                key={translate(tag)}
                className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                  tag === 'Non-Veg'
                    ? 'bg-[#b45309]/10 text-[#78350f] border-[#b45309]/25'
                    : 'bg-[#15693b]/10 text-[#15693b] border-[#15693b]/25'
                }`}
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    )}
  </div>
</section>
  {/* STEP 2: Essential Details */}
  <section className="pr-donor-step2 rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-3.5 sm:p-4 space-y-2.5 min-w-0 flex flex-col justify-between">
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#1f1b16]/10">
        <h2 className="text-base sm:text-lg font-medium text-[#1f1b16] flex items-center gap-2">
          <span className="w-6 h-6 shrink-0 rounded-full bg-[#15693b] text-[#fdfbf7] text-xs font-mono font-semibold inline-flex items-center justify-center shrink-0">
            2
          </span>
          <span>{copy.donorExtra.step2Title}</span>
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-start">
        <div className="min-w-0">
          <label htmlFor="donor-name-input" className="block text-xs sm:text-sm font-medium text-[#5e554a] mb-1">
            {copy.donorExtra.kitchenLabel}
          </label>
          <input
            id="donor-name-input"
            type="text"
            value={draft.donorName ?? ''}
            onChange={(e) => {
              setValidationMsg(null);
              onUpdateDraft({ donorName: e.target.value });
            }}
            placeholder={translate('e.g. Cinnamon Café')}
            className="w-full h-10 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-sm text-[#1f1b16] placeholder:text-[#5c5347]"
          />
        </div>

        {!aiFoodDetailsBlocked && (
          <div className="min-w-0">
            <label htmlFor="food-title-input" className="block text-xs sm:text-sm font-medium text-[#5e554a] mb-1">
              {copy.donorExtra.dishTitleLabel}
            </label>
            <input
              id="food-title-input"
              type="text"
              value={draft.title ?? ''}
              onChange={(e) => {
                setValidationMsg(null);
                onUpdateDraft({ title: e.target.value, presetId: 'custom_upload' });
              }}
              placeholder={copy.donorExtra.dishPlaceholder}
              className="w-full h-10 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-sm text-[#1f1b16] placeholder:text-[#5c5347]"
            />
          </div>
        )}
      </div>

      {!aiFoodDetailsBlocked && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_1.4fr] sm:items-end">
            <div className="min-w-0">
              <label htmlFor="portions-input" className="block text-xs sm:text-sm font-medium text-[#5e554a] mb-1">
                {copy.donorExtra.howManyMeals} (1–{MAX_MEALS})
              </label>
              <input
                id="portions-input"
                type="number"
                min={1}
                max={MAX_MEALS}
                placeholder="e.g. 5"
                inputMode="numeric"
                required
                aria-invalid={showPortionError}
                aria-describedby={showPortionError ? 'portions-error' : undefined}
                value={portionsInput}
                onChange={(e) => onUpdateDraft({ portions: e.target.value })}
                className="w-full min-h-11 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-base font-mono text-[#1f1b16]"
              />
            </div>
            <div className="min-w-0">
              <label htmlFor="cooked-mins-input" className="block text-xs sm:text-sm font-medium text-[#5e554a] mb-1">
                {timeLabel}
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="cooked-mins-input"
                  type="number"
                  min={0}
                  placeholder="e.g. 30"
                  inputMode="numeric"
                  required
                  aria-invalid={showTimeError}
                  aria-describedby={showTimeError ? 'time-unit time-error' : 'time-unit'}
                  value={draft.elapsedMinutesInput}
                  onChange={(e) => updateMinutes(e.target.value)}
                  className="w-20 flex-1 min-w-16 min-h-11 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-base font-mono text-[#1f1b16]"
                />
                <span id="time-unit" className="text-sm text-[#5e554a]">{copy.donorExtra.minutesAgo}</span>
              </div>
            </div>
          </div>
          <div role="group" aria-label={timeLabel} className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {[0, 15, 30, 60].map((minutes) => (
              <button
                key={minutes}
                type="button"
                aria-pressed={timing?.elapsed === minutes}
                onClick={() => updateMinutes(String(minutes))}
                className={`min-h-11 px-1 py-1 rounded-xl border border-[#15693b]/30 text-sm font-medium ${
                  timing?.elapsed === minutes
                    ? 'bg-[#15693b] text-white'
                    : 'text-[#15693b] hover:bg-[#15693b]/10'
                }`}
              >
                {minutes === 0 ? translate('Just now') : minutes === 60 ? copy.donorExtra.oneHour : `${minutes} ${translate('min')}`}
              </button>
            ))}
          </div>
          {showPortionError && <NumberRangeError id="portions-error" min={1} max={MAX_MEALS} />}
          {showTimeError && (
            <p id="time-error" role="alert" className="text-sm text-[#b91c1c] dark:text-red-300">
              {copy.donorExtra.elapsedError}
            </p>
          )}
        </div>
      )}

      {showSafetyClock && (
        <ClockBanner
          clockState={safety.clockState}
          minutesRemaining={safety.minutesRemaining}
          safeUntilLabel={safeUntilLabel}
          okLabel={t.donor.okToShareUntil}
        />
      )}

      {safetyReasons.length > 0 && (
        <div
          role={safety.isBlocked ? 'alert' : 'status'}
          className={`rounded-xl border px-3 py-2 text-xs sm:text-sm space-y-0.5 ${
            safety.isBlocked
              ? 'border-red-300 bg-red-50 text-red-800'
              : 'border-amber-300 bg-amber-50 text-amber-900'
          }`}
        >
          <p className="font-semibold flex items-center gap-1.5">
            {safety.isBlocked ? (
              <WarningOctagon className="w-4 h-4 shrink-0" weight="fill" aria-hidden="true" />
            ) : (
              <Warning className="w-4 h-4 shrink-0" weight="fill" aria-hidden="true" />
            )}
            <span>
              {safety.isBlocked
                ? translate('Safety check blocked')
                : translate('Safety check notes')}
            </span>
          </p>
          {safetyReasons.map((reason) => (
            <p key={reason} className="leading-snug">
              {translate(reason)}
            </p>
          ))}
        </div>
      )}

      <button
        id="more-food-details-toggle"
        type="button"
        aria-haspopup="dialog"
        aria-expanded={showMoreDetails}
        onClick={() => setShowMoreDetails(true)}
        className="w-full min-h-11 py-2 px-3 rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] hover:bg-[#efe9df] text-xs sm:text-sm font-medium text-[#1f1b16] flex items-center justify-between transition-colors"
      >
        <span>{copy.donorExtra.moreDetailsBtn}</span>
        <CaretDown className="w-4 h-4 text-[#5c5347]" />
      </button>

      {showMoreDetails && createPortal(
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#171b17]/65 p-3 sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              if (draft.containerSealedConfirmed) setShowMoreDetails(false);
              else setContainerSealError(true);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="more-food-details-title"
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                if (draft.containerSealedConfirmed) setShowMoreDetails(false);
                else setContainerSealError(true);
              }
            }}
            className="w-full max-w-xl max-h-[min(88dvh,720px)] overflow-y-auto rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-4 sm:p-5 shadow-2xl space-y-4"
          >
            <div className="sticky top-0 z-10 -mx-1 flex items-center justify-between gap-3 bg-[#fdfbf7] px-1 pb-2">
              <div>
                <h2 id="more-food-details-title" className="text-base sm:text-lg font-bold text-[#1f1b16]">
                  {copy.donorExtra.moreDetailsBtn}
                </h2>
                <p className="text-xs text-[#6b6257] mt-0.5">
                  {translate('AI automatically suggests food-type labels. Please verify ingredient and dietary claims.')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!draft.containerSealedConfirmed) {
                    setContainerSealError(true);
                    return;
                  }
                  setShowMoreDetails(false);
                }}
                aria-label={translate('Close food details')}
                className="shrink-0 grid place-items-center w-10 h-10 rounded-full border border-[#1f1b16]/10 bg-white text-[#1f1b16] hover:bg-[#efe9df]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <p className="font-medium text-[#5e554a] mb-2">{t.donor.foodType}</p>
              <div className="flex flex-wrap gap-1.5">
                {ALL_CATEGORIES.map((cat) => {
                  const selected = draft.foodCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => { setFoodDetailsConfirmed(false); onUpdateDraft({ foodCategory: cat.id }); }}
                      aria-pressed={selected}
                      className={`min-h-9 px-2.5 rounded-lg border font-medium transition-colors ${
                        selected
                          ? 'bg-[#15693b] text-[#fdfbf7] border-[#15693b]'
                          : 'bg-[#fdfbf7] text-[#1f1b16] border-[#1f1b16]/15 hover:bg-[#efe9df]'
                      }`}
                    >
                      {translate(cat.label)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="font-medium text-[#5e554a] mb-2">{t.donor.sourceType}</p>
              <div className="flex flex-wrap gap-1.5">
                {ALL_SOURCES.map((src) => {
                  const selected = draft.donorSource === src.id;
                  return (
                    <button
                      key={src.id}
                      type="button"
                      onClick={() => { setFoodDetailsConfirmed(false); onUpdateDraft({ donorSource: src.id }); }}
                      aria-pressed={selected}
                      className={`min-h-9 px-2.5 rounded-lg border font-medium transition-colors ${
                        selected
                          ? 'bg-[#15693b] text-[#fdfbf7] border-[#15693b]'
                          : 'bg-[#fdfbf7] text-[#1f1b16] border-[#1f1b16]/15 hover:bg-[#efe9df]'
                      }`}
                    >
                      {translate(src.label)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="font-medium text-[#5e554a] mb-1">{copy.donorExtra.foodLabels}</p>
              <div className="flex flex-wrap gap-1.5">
                {ALL_DIETARY.map((tag) => {
                  const active = safeDietaryTags.includes(tag);
                  const aiSuggested = suggestedDietaryTags.includes(tag) && (tag === 'Veg' || tag === 'Non-Veg');
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => { setFoodDetailsConfirmed(false); onToggleDietaryTag(tag); }}
                      aria-pressed={active}
                      className={`min-h-9 px-2 rounded-lg border font-medium transition-colors ${
                        active
                          ? 'bg-[#1f1b16] text-[#fdfbf7] border-[#1f1b16]'
                          : 'bg-[#fdfbf7] text-[#5e554a] border-[#1f1b16]/15 hover:bg-[#efe9df]'
                      }`}
                    >
                      {translate(tag)}{aiSuggested ? ' · AI' : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-[#1f1b16]/10">
              <p className="font-medium text-[#5e554a]">{translate('Safety checks')}</p>
              <button
                type="button"
                aria-pressed={draft.containerSealedConfirmed}
                onClick={() => {
                  const nextValue = !draft.containerSealedConfirmed;
                  onUpdateDraft({ containerSealedConfirmed: nextValue });
                  if (nextValue) setContainerSealError(false);
                }}
                aria-invalid={containerSealError && !draft.containerSealedConfirmed}
                className={`w-full min-h-10 flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm font-medium text-[#1f1b16] transition-colors ${
                  containerSealError && !draft.containerSealedConfirmed
                    ? 'border-red-500 bg-red-50 ring-1 ring-red-400 hover:bg-red-100'
                    : 'border-[#15693b]/20 bg-[#15693b]/5 hover:bg-[#15693b]/10'
                }`} 
              >
                {draft.containerSealedConfirmed ? (
                  <CheckSquare className="w-4 h-4 text-[#15693b] shrink-0" weight="fill" />
                ) : (
                  <Square className="w-4 h-4 text-[#5c5347] shrink-0" />
                )}
                <span>
                  {draft.containerSealedConfirmed
                    ? translate('Container marked sealed')
                    : translate('Seal container before pickup')}
                </span>
              </button>
              <button
                type="button"
                aria-pressed={draft.keptTempControlled}
                onClick={() => { setFoodDetailsConfirmed(false); onUpdateDraft({ keptTempControlled: !draft.keptTempControlled }); }}
                className="w-full flex items-center gap-2 text-left text-[#1f1b16]"
              >
                {draft.keptTempControlled ? (
                  <CheckSquare className="w-4 h-4 text-[#15693b] shrink-0" weight="fill" />
                ) : (
                  <Square className="w-4 h-4 text-[#5c5347] shrink-0" />
                )}
                <span className="inline-flex items-center gap-1.5">
                  <ThermometerHot className="w-4 h-4 text-[#b45309] shrink-0" />
                  <span>{translate('Kept temperature-controlled (hot or chilled)')}</span>
                </span>
              </button>
              <p className="text-[11px] leading-relaxed text-[#756b5f]">
                {translate('AI may suggest food labels, but it cannot verify ingredients, food source, or storage. Check these details yourself before sharing.')}
              </p>
            </div>

            {containerSealError && !draft.containerSealedConfirmed && (
              <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                {translate('Please confirm that the food container is sealed before closing this window.')}
              </p>
            )}

            <button
              type="button"
              onClick={() => {
                if (!draft.containerSealedConfirmed) {
                  setContainerSealError(true);
                  setValidationMsg('Please confirm that the food container is sealed before continuing.');
                  return;
                }
                if (draft.foodCategory === 'unselected' || draft.donorSource === 'unselected') {
                  setValidationMsg('Please confirm the food type and source before continuing.');
                  return;
                }
                setFoodDetailsConfirmed(true);
                setContainerSealError(false);
                setShowMoreDetails(false);
                setValidationMsg(null);
              }}
              className="w-full min-h-11 rounded-xl bg-[#15693b] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#115430] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15693b]"
            >
              {translate('Everything looks correct')}
            </button>
          </section>
        </div>,
        document.body
      )}
    </div>

    <div className="space-y-2 pt-1">
      {validationMsg && (
        <p role="alert" className="text-xs sm:text-sm font-medium text-[#dc2626]">
          {translate(validationMsg)}
        </p>
      )}

      <button
        type="button"
        onClick={handleFormSubmit}
        aria-label={t.donor.postBtn || translate('Share food now')}
        className="pr-btn w-full h-11 rounded-xl bg-[#15693b] hover:bg-[#115430] text-[#fdfbf7] text-sm sm:text-base font-semibold leading-none text-center inline-flex items-center justify-center transition-colors"
      >
        <span className="block text-[#fdfbf7]">
          {t.donor.postBtn || translate('Share food now')}
        </span>
      </button>
    </div>
  </section>
</div>          </>
          )}
        </>
      )}
    </div>
  );
};