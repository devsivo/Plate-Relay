import React, { useEffect, useRef, useState } from 'react';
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
  CaretUp,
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
import { ClockBanner } from './ClockBanner';
import { LiveTrackerCard } from './LiveTrackerCard';
import { NearbyDispatchMap } from './NearbyDispatchMap';
import { getHubCoordinates, getPickupCoordinates } from '../logic/location';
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
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [validationMsg, setValidationMsg] = useState<string | null>(null);
  const [analyzingAi, setAnalyzingAi] = useState(false);
  const [aiStatusMsg, setAiStatusMsg] = useState<string>('Checking your photo with AI…');
  const [aiError, setAiError] = useState<string | null>(null);
  const [showMoreDetails, setShowMoreDetails] = useState(false);
  const [expiredNoticeDismissed, setExpiredNoticeDismissed] = useState(false);
  const [isNewPostMode, setIsNewPostMode] = useState(false);
  const [portionsInput, setPortionsInput] = useState<string>(String(draft.portions ?? 1));

  useEffect(() => {
    setPortionsInput(String(draft.portions ?? 1));
  }, [draft.portions]);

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
    minutesSinceCooked: draft.minutesSinceCooked ?? 0,
    keptTempControlled: Boolean(draft.keptTempControlled),
    aiFlags: mergedFlags,
  });

  const safetyReasons = [
    ...(safety.blockReason ? [safety.blockReason] : []),
    ...safety.detectedFlags.map((flag) => flag.message),
  ].filter((reason, index, all) => all.indexOf(reason) === index);
  const suggestedDietaryTags = Array.isArray(draft.aiAnalysis?.suggestedDietaryTags)
    ? draft.aiAnalysis.suggestedDietaryTags
    : [];

  const safeUntilLabel = formatTimeOffsetFromNow(safety.minutesRemaining);
  const aiSummary = draft.aiAnalysis?.summary.replace(
    /\b\d+\s*minutes?\b/gi,
    `${safety.minutesRemaining} minutes`
  );

  const runPhotoAiAnalysis = async (photoDataUrl: string) => {
    const requestId = ++aiRequestIdRef.current;
    setAnalyzingAi(true);
    setAiStatusMsg('Looking at your food photo…');
    setAiError(null);
    try {
      const analysis = await analyzeFoodPhotoQuality({
        photoDataUrl,
        donorSource: draft.donorSource,
        minutesSinceCooked: draft.minutesSinceCooked ?? 0,
        keptTempControlled: Boolean(draft.keptTempControlled),
        containerSealedConfirmed: Boolean(draft.containerSealedConfirmed),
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
              portions: analysis.estimatedPortions,
              minutesSinceCooked: analysis.estimatedMinutesSinceCooked,
              keptTempControlled: analysis.estimatedTempControlled,
              dietaryTags: Array.isArray(analysis.suggestedDietaryTags)
                ? analysis.suggestedDietaryTags
                : [],
              containerSealedConfirmed: analysis.containerSealedLikely,
            }
          : {}),
      });
    } catch (err) {
      if (requestId !== aiRequestIdRef.current) return;
      console.error('Vision AI analysis failed:', err);
      const detail = err instanceof Error ? err.message : 'Unknown error';
      setAiError(`AI check could not run (${detail})`);
    } finally {
      if (requestId === aiRequestIdRef.current) setAnalyzingAi(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const uploadRequestId = ++aiRequestIdRef.current;
    setAnalyzingAi(true);
    setAiStatusMsg('Preparing your photo…');
    setPhotoError(null);
    setAiError(null);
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

  const isSamplePreset = draft.presetId !== 'custom_upload';
  const showSafetyClock = !analyzingAi && Boolean(draft.aiAnalysis || isSamplePreset);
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
      setValidationMsg('Please add a food photo in Step 1 — AI food check is required before sharing.');
      return;
    }
    if (!isSamplePreset && (!draft.aiAnalysis || aiError || !donorPhotoAiPassed)) {
      setValidationMsg('Food image check with AI must pass first — tap "Check again" on your photo.');
      return;
    }
    if (!(draft.donorName ?? '').trim() || !(draft.title ?? '').trim()) {
      setValidationMsg('Please type your name and what food you are sharing.');
      return;
    }
    setValidationMsg(null);
    setExpiredNoticeDismissed(true);
    onSubmitPost();
  };

  const handleStartAnotherFood = () => {
    aiRequestIdRef.current += 1;
    setIsNewPostMode(true);
    setExpiredNoticeDismissed(true);
    setValidationMsg(null);
    setPhotoError(null);
    setAiError(null);
    setAnalyzingAi(false);
    setShowMoreDetails(false);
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
      !isDelivered
  );
  const hasLiveTrackerMap = Boolean(
    activeDonation?.volunteerAccepted && activeDonation?.liveTracking?.active
  );
  useScreenCardEffects(screenRef, [showTracker, isDelivered]);

  const helperLabel = assignedVolunteer?.name || 'Volunteer pending';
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
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch lg:h-[calc(100vh-176px)] lg:min-h-[430px]">
              <div className="lg:col-span-6 min-w-0 min-h-[320px] lg:h-full rounded-2xl [&>*]:h-full [&>*]:max-h-full">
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
                        ? getHubCoordinates(activeDonation.hubName)
                        : getPickupCoordinates(activeDonation.donorName, activeDonation.hubName)
                    }
                    placeLabel={
                      activeDonation.hubAccepted === true
                        ? activeDonation.hubArea
                        : activeDonation.donorArea
                    }
                    donationTitle={activeDonation.title}
                  />
                )}
              </div>

              <div className="lg:col-span-6 flex flex-col gap-2.5 min-w-0 lg:h-full justify-between">
                {/* Shared Food Summary */}
                <div className="pr-card-reveal rounded-2xl border border-[#15693b]/25 bg-[#fdfbf7] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div>
                    <p className="text-sm sm:text-base font-medium text-[#15693b] flex items-center gap-2">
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

                {/* Helper & Receiver Live Details Panel */}
                <div className="pr-donor-tracking-details rounded-2xl border border-[#1f1b16]/15 bg-[#1c1a18] text-[#efe9de] p-3.5 space-y-2 flex-1 flex flex-col justify-between min-h-0">
                  <div className="pr-donor-tracking-people grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="rounded-xl bg-[#262421] border border-[#efe9de]/10 p-3 space-y-0.5">
                      <p className="text-xs font-mono uppercase tracking-wider text-[#aaa398] flex items-center gap-1.5">
                        <NavigationArrow className="w-3.5 h-3.5 text-[#4cc38a] shrink-0" weight="regular" aria-hidden="true" />
                        <span>{translate('Helper delivering food')}</span>
                      </p>
                      <p className="text-sm sm:text-base font-semibold text-[#efe9de] truncate">{helperLabel}</p>
                      <p className="text-xs sm:text-sm text-[#d6d0c4]">{translate('Live GPS location shared')}</p>
                    </div>

                    <div className="rounded-xl bg-[#262421] border border-[#efe9de]/10 p-3 space-y-0.5">
                      <p className="text-xs font-mono uppercase tracking-wider text-[#aaa398] flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-[#4cc38a] shrink-0" weight="regular" aria-hidden="true" />
                        <span>{translate('Person receiving meal')}</span>
                      </p>
                      <p className="text-sm sm:text-base font-semibold text-[#efe9de] truncate">{receiverAlias}</p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#efe9de]/10 flex items-center justify-between gap-3 text-xs sm:text-sm">
                    <span className="text-[#aaa398]">{translate('Delivery destination')}</span>
                    <span className="font-medium text-[#4cc38a] truncate flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 shrink-0" weight="regular" aria-hidden="true" />
                      <span>{hubDisplayName}</span>
                    </span>
                  </div>
                </div>

                {/* Food Handover Card */}
                <div className="pr-donor-handover-card rounded-2xl border border-[#15693b]/20 bg-[#fdfbf7] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
                  <div className="min-w-0">
                    <p className="text-sm sm:text-base font-semibold text-[#1f1b16]">{translate('Food handover')}</p>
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
                    className="pr-btn h-9 px-4 rounded-xl bg-[#15693b] text-white text-xs sm:text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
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
              <div className="pr-donor-steps-grid grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                {/* STEP 1: Photo + AI Auto-Fill */}
                <section className="pr-donor-step1 rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-4 sm:p-5 space-y-4 min-w-0 flex flex-col">
                  <div className="flex items-center justify-between gap-2 pb-1 border-b border-[#1f1b16]/10">
                    <h2 className="text-base sm:text-lg font-medium text-[#1f1b16] flex items-center gap-2.5 min-w-0">
                      <span className="w-7 h-7 rounded-full bg-[#15693b] text-[#fdfbf7] text-xs font-mono font-semibold inline-flex items-center justify-center shrink-0">
                        1
                      </span>
                      <span className="truncate">{copy.donorExtra.step1Title}</span>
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
                    <div className="rounded-xl overflow-hidden border border-[#1f1b16]/10 bg-[#efe9df]">
                      <img
                        src={draft.photoDataUrl}
                        alt={translate('Your food photo')}
                        className="w-full h-40 sm:h-44 object-cover block"
                      />
                      <div className="p-3 bg-[#fdfbf7] border-t border-[#1f1b16]/10 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-medium text-[#15693b]">
                          {analyzingAi ? 'AI is checking your photo…' : 'Photo ready'}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={analyzingAi}
                            onClick={() => draft.photoDataUrl && void runPhotoAiAnalysis(draft.photoDataUrl)}
                            className="h-9 px-3 rounded-lg border border-[#15693b]/25 bg-[#15693b]/10 text-xs sm:text-sm font-medium text-[#15693b] hover:bg-[#15693b]/15 disabled:opacity-50"
                          >
                            {translate('Check again')}
                          </button>
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="h-9 px-3 rounded-lg border border-[#1f1b16]/10 bg-[#f7f4ee] text-xs sm:text-sm font-medium text-[#1f1b16] hover:bg-[#efe9df]"
                          >
                            {translate('Change photo')}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              aiRequestIdRef.current += 1;
                              setAnalyzingAi(false);
                              setAiError(null);
                              setPhotoError(null);
                              onUpdateDraft({ photoDataUrl: undefined, aiAnalysis: undefined });
                            }}
                            aria-label={translate('Remove photo')}
                            className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#1f1b16]/10 bg-[#f7f4ee] text-[#5c5347] hover:text-[#dc2626]"
                          >
                            <Trash className="w-4 h-4" weight="regular" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    !draft.aiAnalysis && (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="pr-donor-photo-upload w-full min-h-[112px] rounded-xl border-2 border-dashed border-[#15693b]/35 bg-[#f7f4ee] hover:bg-[#efe9df]/70 transition-colors flex flex-col items-center justify-center gap-2.5 p-5 text-center"
                      >
                        <span className="w-12 h-12 rounded-full bg-[#fdfbf7] border border-[#1f1b16]/10 flex items-center justify-center">
                          <UploadSimple className="w-6 h-6 text-[#15693b]" weight="regular" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="text-base sm:text-lg font-medium text-[#1f1b16]">
                            {copy.donorExtra.takePhotoBtn}
                          </p>
                          <p className="text-xs sm:text-sm text-[#5e554a] mt-0.5">
                            {copy.donorExtra.checkingPhoto}
                          </p>
                        </div>
                      </button>
                    )
                  )}

                  {photoError && <p role="alert" className="text-xs sm:text-sm text-[#dc2626]">{translate(photoError)}</p>}
                  {aiError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-[#b45309]/25 bg-[#fffbeb] p-3 text-xs sm:text-sm text-[#78350f] flex flex-wrap items-center justify-between gap-2"
                    >
                      <span>{translate(aiError)}</span>
                    </div>
                  )}

                  {analyzingAi && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="pr-donor-ai-status rounded-xl border border-[#15693b]/20 bg-[#15693b]/5 p-3.5 flex items-center gap-2.5 text-sm text-[#15693b]"
                    >
                      <CircleNotch className="w-4 h-4 animate-spin shrink-0" weight="regular" aria-hidden="true" />
                      <span>{translate(aiStatusMsg)}</span>
                    </div>
                  )}

                  {!analyzingAi && draft.aiAnalysis && (
                    <div
                      role="status"
                      aria-live="polite"
                      className={`rounded-xl border p-4 space-y-2 text-xs sm:text-sm ${
                        draft.aiAnalysis.qualityGrade === 'Unsafe / Blocked'
                          ? 'bg-[#fef2f2] border-[#dc2626]/25 text-[#7f1d1d]'
                          : draft.aiAnalysis.qualityGrade === 'Needs Check'
                          ? 'bg-[#fffbeb] border-[#b45309]/25 text-[#78350f]'
                          : 'bg-[#fffbeb]/80 border-[#d97706]/30 text-[#1f1b16]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm sm:text-base inline-flex items-center gap-1.5">
                          <Sparkle className="w-4 h-4 text-[#15693b] shrink-0" weight="fill" aria-hidden="true" />
                          <span>
                            {draft.aiAnalysis.qualityGrade === 'Unsafe / Blocked'
                              ? copy.donorExtra.aiResultBlocked
                              : draft.aiAnalysis.qualityGrade === 'Needs Check'
                              ? copy.donorExtra.aiResultNeedsCheck
                              : copy.donorExtra.aiResultOk}
                          </span>
                        </span>
                        <span className="font-mono tabular-nums font-semibold shrink-0">
                          {draft.aiAnalysis.isFood
                            ? `Rule estimate ${safety.minutesRemaining}m`
                            : 'Not food'}
                        </span>
                      </div>
                      <p className="leading-relaxed text-[#4b5563]">{aiSummary}</p>
                      <p className="text-xs leading-relaxed font-medium text-[#78350f]">{copy.donorExtra.aiSafetyDisclaimer}</p>
                      {draft.aiAnalysis.isFood && suggestedDietaryTags.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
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
                      {draft.aiAnalysis.isFood && (
                        <p className="text-xs font-semibold text-[#15693b] pt-0.5">
                          {translate('Filled in food name, dietary suggestions, meal count & a prototype time estimate below — please verify every detail.')}
                        </p>
                      )}
                    </div>
                  )}
                </section>

                {/* STEP 2: Essential Details */}
                <section className="pr-donor-step2 rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-4 sm:p-5 space-y-4 min-w-0">
                  <div className="flex items-center justify-between gap-2 pb-1 border-b border-[#1f1b16]/10">
                    <h2 className="text-base sm:text-lg font-medium text-[#1f1b16] flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-full bg-[#15693b] text-[#fdfbf7] text-xs font-mono font-semibold inline-flex items-center justify-center shrink-0">
                        2
                      </span>
                      <span>{copy.donorExtra.step2Title}</span>
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                    <div className="min-w-0">
                      <label htmlFor="donor-name-input" className="block text-xs sm:text-sm font-medium text-[#5e554a] mb-1.5">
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
                        className="w-full h-11 px-3.5 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-sm sm:text-base text-[#1f1b16] placeholder:text-[#5c5347]"
                      />
                    </div>

                    {!aiFoodDetailsBlocked && (
                      <div className="min-w-0">
                        <label htmlFor="food-title-input" className="block text-xs sm:text-sm font-medium text-[#5e554a] mb-1.5">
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
                          className="w-full h-11 px-3.5 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-sm sm:text-base text-[#1f1b16] placeholder:text-[#5c5347]"
                        />
                      </div>
                    )}
                  </div>

                  {!aiFoodDetailsBlocked && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                      <div className="min-w-0">
                        <label htmlFor="portions-input" className="block text-xs sm:text-sm font-medium text-[#5e554a] mb-1.5">
                          {copy.donorExtra.portionsLabel}
                        </label>
                        <input
                          id="portions-input"
                          type="number"
                          min={1}
                          value={portionsInput}
                          onChange={(e) => {
                            setPortionsInput(e.target.value);
                            const parsed = parseInt(e.target.value, 10);
                            if (Number.isFinite(parsed) && parsed >= 1) {
                              onUpdateDraft({ portions: parsed });
                            }
                          }}
                          onBlur={() => {
                            const parsed = parseInt(portionsInput, 10);
                            const safeVal = Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
                            setPortionsInput(String(safeVal));
                            onUpdateDraft({ portions: safeVal });
                          }}
                          className="w-full h-11 px-3.5 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-sm sm:text-base font-mono text-[#1f1b16]"
                        />
                      </div>

                      <div className="min-w-0">
                        <label htmlFor="cooked-mins-input" className="block text-xs sm:text-sm font-medium text-[#5e554a] mb-1.5">
                          {copy.donorExtra.cookedMinsLabel}
                        </label>
                        <input
                          id="cooked-mins-input"
                          type="number"
                          min={0}
                          value={draft.minutesSinceCooked ?? 0}
                          onChange={(e) => {
                            const parsed = Math.max(0, parseInt(e.target.value, 10) || 0);
                            onUpdateDraft({ minutesSinceCooked: parsed });
                          }}
                          className="w-full h-11 px-3.5 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-sm sm:text-base font-mono text-[#1f1b16]"
                        />
                      </div>
                    </div>
                  )}

                  {showSafetyClock && (
                    <ClockBanner
                      safety={safety}
                      safeUntilLabel={safeUntilLabel}
                      safeUntilLabelPrefix={t.common.safeUntil}
                      minutesLeftLabel={t.common.minutesLeft}
                    />
                  )}

                  {safetyReasons.length > 0 && (
                    <div
                      role={safety.status === 'blocked' ? 'alert' : 'status'}
                      className={`rounded-xl border p-3.5 text-xs sm:text-sm space-y-1 ${
                        safety.status === 'blocked'
                          ? 'border-red-300 bg-red-50 text-red-800'
                          : 'border-amber-300 bg-amber-50 text-amber-900'
                      }`}
                    >
                      <p className="font-semibold flex items-center gap-1.5">
                        {safety.status === 'blocked' ? (
                          <WarningOctagon className="w-4 h-4 shrink-0" weight="fill" aria-hidden="true" />
                        ) : (
                          <Warning className="w-4 h-4 shrink-0" weight="fill" aria-hidden="true" />
                        )}
                        <span>
                          {safety.status === 'blocked'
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
                    type="button"
                    aria-expanded={showMoreDetails}
                    onClick={() => setShowMoreDetails((prev) => !prev)}
                    className="w-full h-10 px-3.5 rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] hover:bg-[#efe9df] text-xs sm:text-sm font-medium text-[#1f1b16] flex items-center justify-between transition-colors"
                  >
                    <span>{translate('More food details (category, source, dietary & container)')}</span>
                    {showMoreDetails ? (
                      <CaretUp className="w-4 h-4 text-[#5c5347]" />
                    ) : (
                      <CaretDown className="w-4 h-4 text-[#5c5347]" />
                    )}
                  </button>

                  {showMoreDetails && (
                    <div className="rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee]/70 p-3.5 space-y-3.5 text-xs sm:text-sm">
                      <div>
                        <p className="font-medium text-[#5e554a] mb-1.5">{translate('Food category')}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {ALL_CATEGORIES.map((cat) => {
                            const selected = draft.foodCategory === cat.id;
                            return (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => onUpdateDraft({ foodCategory: cat.id })}
                                className={`h-8 px-3 rounded-lg border font-medium transition-colors ${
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
                        <p className="font-medium text-[#5e554a] mb-1.5">{translate('Kitchen source')}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {ALL_SOURCES.map((src) => {
                            const selected = draft.donorSource === src.id;
                            return (
                              <button
                                key={src.id}
                                type="button"
                                onClick={() => onUpdateDraft({ donorSource: src.id })}
                                className={`h-8 px-3 rounded-lg border font-medium transition-colors ${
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
                        <p className="font-medium text-[#5e554a] mb-1.5">{translate('Dietary tags')}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {ALL_DIETARY.map((tag) => {
                            const active = safeDietaryTags.includes(tag);
                            return (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => onToggleDietaryTag(tag)}
                                className={`h-8 px-2.5 rounded-lg border font-medium transition-colors ${
                                  active
                                    ? 'bg-[#1f1b16] text-[#fdfbf7] border-[#1f1b16]'
                                    : 'bg-[#fdfbf7] text-[#5e554a] border-[#1f1b16]/15 hover:bg-[#efe9df]'
                                }`}
                              >
                                {translate(tag)}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-2 pt-1 border-t border-[#1f1b16]/10">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateDraft({ keptTempControlled: !draft.keptTempControlled })
                          }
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

                        <button
                          type="button"
                          onClick={() =>
                            onUpdateDraft({
                              containerSealedConfirmed: !draft.containerSealedConfirmed,
                            })
                          }
                          className="w-full flex items-center gap-2 text-left text-[#1f1b16]"
                        >
                          {draft.containerSealedConfirmed ? (
                            <CheckSquare className="w-4 h-4 text-[#15693b] shrink-0" weight="fill" />
                          ) : (
                            <Square className="w-4 h-4 text-[#5c5347] shrink-0" />
                          )}
                          <span>{translate('Container sealed or packed cleanly')}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {validationMsg && (
                    <p role="alert" className="text-xs sm:text-sm font-medium text-[#dc2626]">
                      {translate(validationMsg)}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={handleFormSubmit}
                    aria-label={t.donor.postBtn || translate('Share food now')}
                    className="pr-btn w-full h-11 sm:h-12 rounded-xl bg-[#15693b] hover:bg-[#115430] text-[#fdfbf7] text-sm sm:text-base font-semibold leading-none text-center inline-flex items-center justify-center transition-colors"
                  >
                    <span className="block text-[#fdfbf7]">
                      {t.donor.postBtn || translate('Share food now')}
                    </span>
                  </button>
                </section>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
};