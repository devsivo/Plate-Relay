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
  SlidersHorizontal,
  CaretDown,
  CaretUp,
  Clock,
} from '@phosphor-icons/react';
import type {
  DietaryTag,
  DonorDraft,
  DonorSource,
  FoodCategory,
  PhotoPreset,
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
  getSavedAiConfig,
  saveAiConfig,
  type CloudAiProvider,
} from '../logic/foodQualityAi';
import { ClockBanner } from './ClockBanner';
import { LiveTrackerCard } from './LiveTrackerCard';
import { useScreenCardEffects } from '../logic/useScreenCardEffects';
import { useLanguageCopy } from '../logic/languageContext';

interface DonorScreenProps {
  t: TranslationPack;
  demoMode: boolean;
  draft: DonorDraft;
  activeDonation: RelayDonation | null;
  assignedVolunteer: VolunteerCandidate | null;
  hasLastPost: boolean;
  hasPostedCurrent: boolean;
  lastPostedTitle?: string;
  onUpdateDraft: (patch: Partial<DonorDraft>) => void;
  onSelectPreset: (preset: PhotoPreset) => void;
  onToggleDietaryTag: (tag: DietaryTag) => void;
  onRepeatLastPost: () => void;
  onSubmitPost: () => void;
  onStartNewPost: () => void;
  onGoToVolunteer: () => void;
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
  demoMode,
  draft,
  activeDonation,
  assignedVolunteer,
  hasLastPost,
  hasPostedCurrent,
  lastPostedTitle,
  onUpdateDraft,
  onSelectPreset,
  onToggleDietaryTag,
  onRepeatLastPost,
  onSubmitPost,
  onStartNewPost,
  onGoToVolunteer,
}) => {
  const { copy } = useLanguageCopy();
  const screenRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [validationMsg, setValidationMsg] = useState<string | null>(null);
  const [analyzingAi, setAnalyzingAi] = useState(false);
  const [aiStatusMsg, setAiStatusMsg] = useState<string>('Checking your photo with AI…');
  const [aiError, setAiError] = useState<string | null>(null);
  const [showAiSettings, setShowAiSettings] = useState(false);
  const [showMoreDetails, setShowMoreDetails] = useState(false);
  const [portionsInput, setPortionsInput] = useState<string>(String(draft.portions));

  useEffect(() => {
    setPortionsInput(String(draft.portions));
  }, [draft.portions]);

  const savedAi = getSavedAiConfig();
  const [aiProvider, setAiProvider] = useState<CloudAiProvider>(savedAi.provider);
  const [aiKeyInput, setAiKeyInput] = useState<string>(savedAi.apiKey);
  const [aiSavedNote, setAiSavedNote] = useState(false);

  const activePreset =
    draft.presetId !== 'custom_upload'
      ? PHOTO_PRESETS.find(
          (p) => p.id === (draft.presetId as Exclude<PhotoPresetId, 'custom_upload'>)
        )
      : undefined;

  const baseFlags = deriveSafetyFlags({
    title: draft.title,
    containerSealedConfirmed: draft.containerSealedConfirmed,
    presetFlags: activePreset?.aiFlags,
  });

  const mergedFlags = draft.aiAnalysis
    ? [...draft.aiAnalysis.flags.filter((f) => f.code !== 'open_lid'), ...baseFlags]
    : baseFlags;

  const safety = evaluateSafetyRules({
    foodCategory: draft.foodCategory,
    donorSource: draft.donorSource,
    minutesSinceCooked: draft.minutesSinceCooked,
    keptTempControlled: draft.keptTempControlled,
    aiFlags: mergedFlags,
    aiSafeMinutesCap: draft.aiAnalysis?.aiSafeMinutes,
  });

  const safeUntilLabel = formatTimeOffsetFromNow(safety.minutesRemaining);

  const runPhotoAiAnalysis = async (photoDataUrl: string) => {
    setAnalyzingAi(true);
    setAiStatusMsg('Looking at your food photo…');
    setAiError(null);
    try {
      const analysis = await analyzeFoodPhotoQuality({
        photoDataUrl,
        donorSource: draft.donorSource,
        minutesSinceCooked: draft.minutesSinceCooked,
        keptTempControlled: draft.keptTempControlled,
        containerSealedConfirmed: draft.containerSealedConfirmed,
        onStatus: (msg) => setAiStatusMsg(msg),
      });

      onUpdateDraft({
        photoDataUrl,
        presetId: 'custom_upload',
        aiAnalysis: analysis,
        // Auto-fill all food/batch details except provider details (donorName, donorSource)
        ...(analysis.isFood
          ? {
              title: analysis.detectedFoodTitle,
              foodCategory: analysis.detectedCategory,
              portions: analysis.estimatedPortions,
              minutesSinceCooked: analysis.estimatedMinutesSinceCooked,
              keptTempControlled: analysis.estimatedTempControlled,
              dietaryTags: analysis.suggestedDietaryTags,
              containerSealedConfirmed: analysis.containerSealedLikely,
            }
          : {}),
      });
    } catch (err) {
      console.error('Vision AI analysis failed:', err);
      const detail = err instanceof Error ? err.message : 'Unknown error';
      setAiError(`AI check could not run (${detail})`);
    } finally {
      setAnalyzingAi(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      onUpdateDraft({
        photoDataUrl: dataUrl,
        presetId: 'custom_upload',
        aiAnalysis: undefined,
      });
      await runPhotoAiAnalysis(dataUrl);
    } catch {
      setPhotoError('Could not open that photo. Please pick a JPG or PNG.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveAiConfig = (e: React.FormEvent) => {
    e.preventDefault();
    saveAiConfig(aiProvider, aiKeyInput);
    setAiSavedNote(true);
    window.setTimeout(() => setAiSavedNote(false), 2000);
    if (draft.photoDataUrl) {
      void runPhotoAiAnalysis(draft.photoDataUrl);
    }
  };

  const isSamplePreset = draft.presetId !== 'custom_upload';
  const showSafetyClock = !analyzingAi && Boolean(draft.aiAnalysis || isSamplePreset);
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
    if (!draft.donorName.trim() || !draft.title.trim()) {
      setValidationMsg('Please type your name and what food you are sharing.');
      return;
    }
    setValidationMsg(null);
    onSubmitPost();
  };

  const isDelivered = Boolean(
    activeDonation &&
      (activeDonation.stage === 'arrived_at_hub' ||
        activeDonation.stage === 'ready_for_neighbour' ||
        activeDonation.stage === 'collected')
  );
  const showTracker = Boolean(
    hasPostedCurrent && activeDonation && activeDonation.stage !== 'blocked_unsafe' && !isDelivered
  );
  useScreenCardEffects(screenRef, [showTracker, isDelivered]);

  return (
    <div ref={screenRef} className="max-w-3xl mx-auto space-y-6">
      {/* Friendly Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-medium tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">
            {showTracker
              ? activeDonation?.stage === 'picked_up'
                ? copy.donorExtra.trackingHeading
                : copy.donorExtra.pendingHeading
              : t.donor.heading}
          </h1>
          <p className="text-sm text-[#5e554a] mt-1.5">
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
            onClick={onStartNewPost}
            className="pr-btn h-11 inline-flex items-center gap-2 px-4 rounded-[10px] border border-[#1f1b16]/15 bg-[#fdfbf7] text-sm font-medium text-[#1f1b16] hover:bg-[#efe9df]"
          >
            <span>{copy.donorExtra.shareAnotherBtn}</span>
          </button>
        ) : (
          hasLastPost && (
            <button
              type="button"
              onClick={onRepeatLastPost}
              title={`Fill from ${lastPostedTitle || 'last post'}`}
              className="pr-btn h-11 inline-flex items-center gap-2 px-4 rounded-[10px] border border-[#1f1b16]/10 bg-[#fdfbf7] text-sm font-medium text-[#1f1b16] hover:bg-[#efe9df]"
            >
              <ArrowsClockwise className="w-4 h-4 text-[#5c5347]" weight="regular" aria-hidden="true" />
              <span>{t.donor.repeatLast}</span>
            </button>
          )
        )}
      </div>

      {/* Live Delivery Tracker ONLY shown after food checkout until delivered */}
      {showTracker && activeDonation ? (
        <div className="space-y-4">
          <div className="pr-card-reveal rounded-2xl border border-[#15693b]/25 bg-[#fdfbf7] p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[#15693b] flex items-center gap-2">
                <CheckCircle className="w-4 h-4" weight="fill" aria-hidden="true" />
                <span>
                  {copy.donorExtra.sharedPrefix} {activeDonation.portionsPosted} {copy.donorExtra.mealsWord} ({activeDonation.title})
                </span>
              </p>
              <p className="text-xs text-[#5e554a] mt-1">
                {copy.donorExtra.fromPrefix} {activeDonation.donorName} · {t.common.safeUntil} {activeDonation.safeUntilLabel}
              </p>
            </div>
            {demoMode && (
              <button
                type="button"
                onClick={onGoToVolunteer}
                className="pr-btn h-10 px-4 rounded-[10px] border border-[#15693b]/25 bg-[#15693b]/10 text-[#15693b] font-medium text-xs hover:bg-[#15693b]/15"
              >
                {copy.donorExtra.nextVolunteerBtn}
              </button>
            )}
          </div>

          <LiveTrackerCard
            donation={activeDonation}
            assignedVolunteer={assignedVolunteer}
            viewerRole="donor"
          />
        </div>
      ) : (
        <>
          {isDelivered && activeDonation && (
            <div
              role="status"
              className="pr-card-reveal rounded-2xl border border-[#15693b]/25 bg-[#15693b]/8 px-5 py-3.5 flex items-center gap-3 text-sm text-[#15693b]"
            >
              <CheckCircle className="w-5 h-5 shrink-0" weight="fill" aria-hidden="true" />
              <span>
                <span className="font-medium">{activeDonation.title}</span> {copy.donorExtra.deliveredPrefix}{' '}
                {activeDonation.hubName}{copy.donorExtra.deliveredSuffix}
              </span>
            </div>
          )}

      {/* STEP 1: Photo + AI Auto-Fill */}
      <section className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-medium text-[#1f1b16] flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-full bg-[#15693b] text-[#fdfbf7] text-xs font-mono font-semibold inline-flex items-center justify-center shrink-0">
              1
            </span>
            <span>{copy.donorExtra.step1Title}</span>
            {!isSamplePreset && !donorPhotoAiPassed && (
              <span className="px-2 py-0.5 rounded-full bg-[#b45309]/15 text-[#78350f] text-[10px] font-medium">
                {copy.donorExtra.aiRequiredBadge}
              </span>
            )}
          </h2>
          <button
            type="button"
            aria-expanded={showAiSettings}
            onClick={() => setShowAiSettings((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-mono text-[#5e554a] hover:text-[#15693b]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" weight="regular" aria-hidden="true" />
            <span>AI settings</span>
          </button>
        </div>

        {showAiSettings && (
          <form
            onSubmit={handleSaveAiConfig}
            className="rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-3.5 space-y-2.5 text-xs"
          >
            <p className="font-medium text-[#1f1b16]">Choose AI Vision Helper</p>
            <select
              value={aiProvider}
              onChange={(e) => {
                const next = e.target.value as CloudAiProvider;
                setAiProvider(next);
                saveAiConfig(next);
                const reloaded = getSavedAiConfig();
                setAiKeyInput(reloaded.apiKey);
                if (
                  draft.photoDataUrl &&
                  (next === 'cloud-proxy' || next === 'local-siglip' || Boolean(reloaded.apiKey))
                ) {
                  void runPhotoAiAnalysis(draft.photoDataUrl);
                }
              }}
              aria-label="Choose AI Vision Helper"
              className="w-full h-10 px-2.5 rounded-lg border border-[#1f1b16]/15 bg-[#fdfbf7] text-xs text-[#1f1b16]"
            >
              <option value="cloud-proxy">
                Instant Cloud AI Proxy (0 MB Download · No Key Prompt)
              </option>
              <option value="gemini">Google Gemini 2.5 Flash (Free API Key · 0 MB)</option>
              <option value="groq">Groq Llama 4 Vision (Free API Key · 0 MB)</option>
              <option value="openrouter">OpenRouter Gemma 3 Vision (Free API Key · 0 MB)</option>
              <option value="local-siglip">
                Built-in Offline AI (Google SigLIP · Downloads Once)
              </option>
            </select>
            {aiProvider === 'cloud-proxy' && (
              <p className="text-[11px] text-[#5e554a] leading-relaxed">
                Sends compressed photo to <code className="font-mono">/api/analyze-food</code> with
                0 MB browser download — uses your Cloud API key (<code className="font-mono">.env.local</code>)
                if configured, or built-in server AI automatically with no key needed.
              </p>
            )}
            {(aiProvider === 'gemini' || aiProvider === 'groq' || aiProvider === 'openrouter') && (
              <div className="flex gap-2">
                <input
                  type="password"
                  value={aiKeyInput}
                  onChange={(e) => setAiKeyInput(e.target.value)}
                  placeholder={`Paste free ${aiProvider} API key`}
                  aria-label="API Key"
                  className="flex-1 h-9 px-2.5 rounded-lg border border-[#1f1b16]/15 bg-[#fdfbf7] text-xs font-mono"
                />
                <button
                  type="submit"
                  className="h-9 px-3 rounded-lg bg-[#15693b] text-[#fdfbf7] text-xs font-medium"
                >
                  {aiSavedNote ? 'Saved ✓' : 'Save'}
                </button>
              </div>
            )}
          </form>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          aria-label="Upload or take a food photo"
          onChange={(e) => void handlePhotoUpload(e)}
          className="hidden"
        />

        {draft.photoDataUrl ? (
          <div className="rounded-xl overflow-hidden border border-[#1f1b16]/10 bg-[#efe9df]">
            <img
              src={draft.photoDataUrl}
              alt="Your food photo"
              className="w-full h-48 object-cover"
            />
            <div className="p-3 bg-[#fdfbf7] border-t border-[#1f1b16]/10 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#15693b]">
                {analyzingAi ? 'AI is checking your photo…' : 'Photo ready'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={analyzingAi}
                  onClick={() => draft.photoDataUrl && void runPhotoAiAnalysis(draft.photoDataUrl)}
                  className="h-9 px-3 rounded-lg border border-[#15693b]/25 bg-[#15693b]/10 text-xs font-medium text-[#15693b] hover:bg-[#15693b]/15 disabled:opacity-50"
                >
                  Check again
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-9 px-3 rounded-lg border border-[#1f1b16]/10 bg-[#f7f4ee] text-xs font-medium text-[#1f1b16] hover:bg-[#efe9df]"
                >
                  Change photo
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateDraft({ photoDataUrl: undefined, aiAnalysis: undefined })}
                  aria-label="Remove photo"
                  className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#1f1b16]/10 bg-[#f7f4ee] text-[#5c5347] hover:text-[#dc2626]"
                >
                  <Trash className="w-4 h-4" weight="regular" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full min-h-[132px] rounded-xl border-2 border-dashed border-[#15693b]/35 bg-[#f7f4ee] hover:bg-[#efe9df]/70 transition-colors flex flex-col items-center justify-center gap-2.5 p-5 text-center"
          >
            <span className="w-12 h-12 rounded-full bg-[#fdfbf7] border border-[#1f1b16]/10 flex items-center justify-center">
              <UploadSimple className="w-6 h-6 text-[#15693b]" weight="regular" aria-hidden="true" />
            </span>
            <div>
              <p className="text-base font-medium text-[#1f1b16]">
                {copy.donorExtra.takePhotoBtn}
              </p>
              <p className="text-xs text-[#5e554a] mt-0.5">
                {copy.donorExtra.checkingPhoto}
              </p>
            </div>
          </button>
        )}

        {photoError && <p role="alert" className="text-xs text-[#dc2626]">{photoError}</p>}
        {aiError && (
          <div
            role="alert"
            className="rounded-xl border border-[#b45309]/25 bg-[#fffbeb] p-3 text-xs text-[#78350f] flex flex-wrap items-center justify-between gap-2"
          >
            <span>{aiError}</span>
            <button
              type="button"
              onClick={() => setShowAiSettings(true)}
              className="h-8 px-2.5 rounded-lg border border-[#b45309]/30 bg-[#fdfbf7] text-[11px] font-medium text-[#78350f] hover:bg-[#efe9df] shrink-0"
            >
              Open AI settings
            </button>
          </div>
        )}

        {analyzingAi && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-[#15693b]/20 bg-[#15693b]/5 p-3.5 flex items-center gap-2.5 text-sm text-[#15693b]"
          >
            <CircleNotch className="w-4 h-4 animate-spin shrink-0" weight="regular" aria-hidden="true" />
            <span>{aiStatusMsg}</span>
          </div>
        )}

        {!analyzingAi && draft.aiAnalysis && (
          <div
            role="status"
            aria-live="polite"
            className={`rounded-xl border p-4 space-y-1.5 text-xs ${
              draft.aiAnalysis.qualityGrade === 'Unsafe / Blocked'
                ? 'bg-[#fef2f2] border-[#dc2626]/25 text-[#7f1d1d]'
                : draft.aiAnalysis.qualityGrade === 'Needs Check'
                ? 'bg-[#fffbeb] border-[#b45309]/25 text-[#78350f]'
                : 'bg-[#f7f4ee] border-[#15693b]/25 text-[#1f1b16]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-sm inline-flex items-center gap-1.5">
                <Sparkle className="w-4 h-4 text-[#15693b]" weight="fill" aria-hidden="true" />
                <span>
                  {draft.aiAnalysis.qualityGrade === 'Fresh / Safe'
                    ? copy.donorExtra.aiResultOk
                    : draft.aiAnalysis.qualityGrade === 'Needs Check'
                    ? copy.donorExtra.aiResultOk
                    : copy.donorExtra.aiResultBlocked}
                </span>
              </span>
              <span className="font-mono tabular-nums font-medium">
                {draft.aiAnalysis.isFood
                  ? `Safe ${safety.minutesRemaining}m`
                  : 'Not food'}
              </span>
            </div>
            <p className="leading-relaxed opacity-90">{draft.aiAnalysis.summary}</p>
            {draft.aiAnalysis.isFood && draft.aiAnalysis.suggestedDietaryTags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {draft.aiAnalysis.suggestedDietaryTags.map((tag) => (
                  <span
                    key={tag}
                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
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
              <p className="text-[11px] font-medium text-[#15693b]">
                Filled in food name, Veg/Non-Veg labels, meal count &amp; safe time below — just add your name!
              </p>
            )}
          </div>
        )}

        {demoMode && (
          <div className="pt-2 border-t border-[#1f1b16]/10 space-y-2">
            <span className="block text-xs text-[#5c5347]">Demo sample buttons</span>
            <div className="flex flex-wrap gap-1.5">
              {PHOTO_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setValidationMsg(null);
                    onSelectPreset(preset);
                  }}
                  className={`h-8 px-2.5 rounded-lg border text-xs transition-colors ${
                    draft.presetId === preset.id
                      ? 'border-[#15693b] bg-[#15693b]/10 text-[#15693b] font-medium'
                      : 'border-[#1f1b16]/10 bg-[#f7f4ee] text-[#5e554a] hover:text-[#1f1b16]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* STEP 2: Essential Details */}
      <section className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-5">
        <h2 className="text-base font-medium text-[#1f1b16] flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-full bg-[#15693b] text-[#fdfbf7] text-xs font-mono font-semibold inline-flex items-center justify-center shrink-0">
            2
          </span>
          <span>{copy.donorExtra.step2Title}</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="donor-name-input" className="block text-xs font-medium text-[#5e554a] mb-1.5">
              {copy.donorExtra.kitchenLabel}
            </label>
            <input
              id="donor-name-input"
              type="text"
              value={draft.donorName}
              onChange={(e) => {
                setValidationMsg(null);
                onUpdateDraft({ donorName: e.target.value });
              }}
              placeholder="Cinnamon Café"
              className="w-full h-12 px-3.5 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-sm text-[#1f1b16] placeholder:text-[#5c5347]"
            />
          </div>

          <div>
            <label htmlFor="food-title-input" className="block text-xs font-medium text-[#5e554a] mb-1.5">
              {copy.donorExtra.dishTitleLabel}
            </label>
            <input
              id="food-title-input"
              type="text"
              value={draft.title}
              onChange={(e) => {
                setValidationMsg(null);
                onUpdateDraft({ title: e.target.value, presetId: 'custom_upload' });
              }}
              placeholder={copy.donorExtra.dishPlaceholder}
              className="w-full h-12 px-3.5 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-sm text-[#1f1b16] placeholder:text-[#5c5347]"
            />
          </div>
        </div>

        {/* Big Friendly Meal Counter + Seal Check */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div>
            <label htmlFor="donor-portions-input" className="block text-xs font-medium text-[#5e554a] mb-1.5">
              {copy.donorExtra.howManyMeals}
            </label>
            <div
              className="flex items-center border border-[#1f1b16]/10 rounded-[10px] bg-[#efe9df] overflow-hidden h-12"
              role="group"
              aria-label="Number of meals"
            >
              <button
                type="button"
                aria-label="Decrease meals"
                onClick={() => onUpdateDraft({ portions: Math.max(1, draft.portions - 1) })}
                className="w-12 h-12 text-lg font-medium text-[#1f1b16] hover:bg-[#1f1b16]/5 shrink-0"
              >
                −
              </button>
              <div className="flex-1 flex items-center justify-center gap-1.5 px-2 min-w-0">
                <input
                  id="donor-portions-input"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={portionsInput}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '');
                    setPortionsInput(digits);
                    if (digits !== '') {
                      const clamped = Math.max(1, Math.min(500, Number(digits)));
                      onUpdateDraft({ portions: clamped });
                    }
                  }}
                  onBlur={() => {
                    if (portionsInput === '' || Number(portionsInput) < 1) {
                      onUpdateDraft({ portions: 1 });
                      setPortionsInput('1');
                    } else {
                      const clamped = Math.max(1, Math.min(500, Number(portionsInput)));
                      onUpdateDraft({ portions: clamped });
                      setPortionsInput(String(clamped));
                    }
                  }}
                  className="w-16 h-9 rounded-md bg-[#fdfbf7]/80 border border-[#1f1b16]/15 text-center font-mono tabular-nums text-base font-medium text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#15693b]/40"
                />
                <span className="text-sm font-medium text-[#5e554a] select-none">{copy.donorExtra.mealsWord}</span>
              </div>
              <button
                type="button"
                aria-label="Increase meals"
                onClick={() => onUpdateDraft({ portions: Math.min(500, draft.portions + 1) })}
                className="w-12 h-12 text-lg font-medium text-[#1f1b16] hover:bg-[#1f1b16]/5 shrink-0"
              >
                +
              </button>
            </div>
          </div>

          <button
            type="button"
            role="checkbox"
            aria-checked={draft.containerSealedConfirmed}
            onClick={() =>
              onUpdateDraft({
                containerSealedConfirmed: !draft.containerSealedConfirmed,
                presetId: 'custom_upload',
              })
            }
            className={`h-12 w-full flex items-center gap-3 px-4 rounded-[10px] border text-left text-sm transition-colors ${
              draft.containerSealedConfirmed
                ? 'border-[#15693b]/35 bg-[#15693b]/5 text-[#1f1b16]'
                : 'border-[#b45309]/30 bg-[#fffbeb] text-[#78350f]'
            }`}
          >
            {draft.containerSealedConfirmed ? (
              <CheckSquare className="w-5 h-5 text-[#15693b] shrink-0" weight="regular" aria-hidden="true" />
            ) : (
              <Square className="w-5 h-5 text-[#b45309] shrink-0" weight="regular" aria-hidden="true" />
            )}
            <span>{t.volunteer.checkSealed}</span>
          </button>
        </div>

        <div>
          <span id="donor-dietary-label" className="block text-xs font-medium text-[#5e554a] mb-2">
            {copy.donorExtra.foodLabels}
          </span>
          <div className="flex flex-wrap gap-2" role="group" aria-labelledby="donor-dietary-label">
            {ALL_DIETARY.map((tag) => {
              const active = draft.dietaryTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggleDietaryTag(tag)}
                  className={`min-h-[38px] px-3 rounded-md text-xs font-medium border transition-colors ${
                    active
                      ? tag === 'Non-Veg'
                        ? 'bg-[#b45309]/10 text-[#78350f] border-[#b45309]/30'
                        : 'bg-[#15693b]/10 text-[#15693b] border-[#15693b]/30'
                      : 'bg-[#fdfbf7] text-[#5e554a] border-[#1f1b16]/10'
                  }`}
                >
                  {active ? '✓ ' : ''}
                  {copy.donorExtra.dietary[tag]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Collapsible Extra Details so screen stays clean */}
        <div className="pt-1">
          <button
            type="button"
            aria-expanded={showMoreDetails}
            onClick={() => setShowMoreDetails((v) => !v)}
            className="text-xs font-medium text-[#5e554a] hover:text-[#1f1b16] inline-flex items-center gap-1.5 min-h-[36px]"
          >
            <span>{showMoreDetails ? copy.donorExtra.lessDetailsBtn : copy.donorExtra.moreDetailsBtn}</span>
            {showMoreDetails ? (
              <CaretUp className="w-4 h-4" weight="regular" aria-hidden="true" />
            ) : (
              <CaretDown className="w-4 h-4" weight="regular" aria-hidden="true" />
            )}
          </button>

          {showMoreDetails && (
            <div className="mt-4 pt-4 border-t border-[#1f1b16]/10 space-y-4">
              <div>
                <span id="donor-category-label" className="block text-xs font-medium text-[#5e554a] mb-2">
                  {t.donor.foodType}
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="radiogroup" aria-labelledby="donor-category-label">
                  {ALL_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      role="radio"
                      aria-checked={draft.foodCategory === cat.id}
                      onClick={() => onUpdateDraft({ foodCategory: cat.id })}
                      className={`pr-btn h-11 px-3 rounded-[10px] text-xs font-medium border ${
                        draft.foodCategory === cat.id
                          ? 'bg-[#1f1b16] text-[#fdfbf7] border-[#1f1b16]'
                          : 'bg-[#efe9df] text-[#1f1b16] border-transparent'
                      }`}
                    >
                      {copy.donorExtra.categories[cat.id]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span id="donor-source-label" className="block text-xs font-medium text-[#5e554a] mb-2">
                  {t.donor.sourceType}
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="radiogroup" aria-labelledby="donor-source-label">
                  {ALL_SOURCES.map((src) => (
                    <button
                      key={src.id}
                      type="button"
                      role="radio"
                      aria-checked={draft.donorSource === src.id}
                      onClick={() => onUpdateDraft({ donorSource: src.id })}
                      className={`pr-btn h-11 px-3 rounded-[10px] text-xs font-medium border ${
                        draft.donorSource === src.id
                          ? 'bg-[#1f1b16] text-[#fdfbf7] border-[#1f1b16]'
                          : 'bg-[#efe9df] text-[#1f1b16] border-transparent'
                      }`}
                    >
                      {src.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div>
                  <span id="donor-cooked-label" className="block text-xs font-medium text-[#5e554a] mb-1.5">
                    {copy.donorExtra.cookedWhenLabel}
                  </span>
                  <div className="flex items-center border border-[#1f1b16]/10 rounded-[10px] bg-[#efe9df] overflow-hidden h-11" role="group" aria-labelledby="donor-cooked-label">
                    <button
                      type="button"
                      aria-label="Decrease minutes since cooked"
                      onClick={() =>
                        onUpdateDraft({ minutesSinceCooked: Math.max(0, draft.minutesSinceCooked - 15) })
                      }
                      className="w-11 h-11 text-base font-medium text-[#1f1b16]"
                    >
                      −
                    </button>
                    <span className="flex-1 text-center font-mono tabular-nums text-sm font-medium text-[#1f1b16]" aria-live="polite">
                      {draft.minutesSinceCooked} min ago
                    </span>
                    <button
                      type="button"
                      aria-label="Increase minutes since cooked"
                      onClick={() =>
                        onUpdateDraft({ minutesSinceCooked: Math.min(360, draft.minutesSinceCooked + 15) })
                      }
                      className="w-11 h-11 text-base font-medium text-[#1f1b16]"
                    >
                      +
                    </button>
                  </div>
                </div>

                <label className="h-11 mt-5 flex items-center justify-between gap-3 px-4 rounded-[10px] border border-[#1f1b16]/10 bg-[#f7f4ee] cursor-pointer">
                  <span className="flex items-center gap-2 text-xs font-normal text-[#1f1b16]">
                    <ThermometerHot className="w-4 h-4 text-[#5c5347]" weight="regular" aria-hidden="true" />
                    {t.donor.keptHotOrChilled}
                  </span>
                  <input
                    type="checkbox"
                    checked={draft.keptTempControlled}
                    onChange={() => onUpdateDraft({ keptTempControlled: !draft.keptTempControlled })}
                    className="w-4 h-4 accent-[#15693b]"
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* STEP 3: Clock & Share Button */}
      <section className="space-y-3">
        {showSafetyClock ? (
          <ClockBanner
            clockState={safety.clockState}
            minutesRemaining={safety.minutesRemaining}
            safeUntilLabel={safeUntilLabel}
            okLabel={draft.aiAnalysis ? 'AI safe until' : t.donor.okToShareUntil}
          />
        ) : (
          <div className="rounded-2xl border border-dashed border-[#1f1b16]/15 bg-[#f7f4ee] px-5 py-3.5 text-xs text-[#5e554a] flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-[#5c5347] shrink-0" weight="regular" aria-hidden="true" />
            <span>
              {analyzingAi ? copy.donorExtra.checkingPhoto : copy.donorExtra.blockedReasonNote}
            </span>
          </div>
        )}

        {validationMsg && (
          <div role="alert" className="rounded-lg border border-[#b45309]/25 bg-[#fffbeb] p-3 text-xs font-medium text-[#78350f]">
            {validationMsg}
          </div>
        )}

        {showSafetyClock && safety.isBlocked && safety.blockReason && (
          <div role="alert" className="rounded-xl border border-[#dc2626]/20 bg-[#fef2f2] p-4 flex items-start gap-2.5 text-[#7f1d1d]">
            <WarningOctagon className="w-4 h-4 shrink-0 text-[#dc2626] mt-0.5" weight="regular" aria-hidden="true" />
            <div className="text-xs">
              <p className="font-medium">Not safe to share</p>
              <p className="mt-0.5">{safety.blockReason}</p>
            </div>
          </div>
        )}

        {showSafetyClock && !safety.isBlocked && safety.requiresStewardReview && (
          <div role="status" className="rounded-xl border border-[#b45309]/20 bg-[#fffbeb] p-3.5 flex items-start gap-2.5 text-[#78350f]">
            <Warning className="w-4 h-4 shrink-0 text-[#b45309] mt-0.5" weight="regular" aria-hidden="true" />
            <p className="text-xs font-medium">
              {mergedFlags.find((f) => f.severity === 'review')?.message}
            </p>
          </div>
        )}

        <button
          type="button"
          disabled={safety.isBlocked || analyzingAi}
          onClick={handleFormSubmit}
          className={`pr-btn w-full h-14 px-6 rounded-2xl font-medium text-base flex items-center justify-center gap-2 ${
            safety.isBlocked || analyzingAi
              ? 'bg-[#efe9df] text-[#5c5347] cursor-not-allowed'
              : 'bg-[#15693b] text-[#fdfbf7] hover:bg-[#115530]'
          }`}
        >
          {analyzingAi ? (
            <>
              <CircleNotch className="w-5 h-5 animate-spin" weight="regular" aria-hidden="true" />
              <span>Checking food photo with AI…</span>
            </>
          ) : safety.isBlocked ? (
            <>
              <WarningOctagon className="w-5 h-5" weight="regular" aria-hidden="true" />
              <span>{t.donor.blockedBtn}</span>
            </>
          ) : (
            <>
              <CheckCircle className="w-5 h-5" weight="regular" aria-hidden="true" />
              <span>{copy.donorExtra.submitShareBtn}</span>
            </>
          )}
        </button>

        {demoMode && hasPostedCurrent && !safety.isBlocked && (
          <button
            type="button"
            onClick={onGoToVolunteer}
            className="pr-btn w-full h-11 px-4 rounded-[10px] border border-[#15693b]/25 bg-[#15693b]/10 text-[#15693b] font-medium text-sm hover:bg-[#15693b]/15"
          >
            {copy.donorExtra.nextVolunteerBtn}
          </button>
        )}
      </section>
        </>
      )}
    </div>
  );
};
