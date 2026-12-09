import React, { useRef, useState } from 'react';
import {
  Camera,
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
import { LiveTrackerCard } from './LiveTrackerCard';
import type { TranslationPack } from '../data/translations';
import { PHOTO_PRESETS } from '../data/mockData';
import {
  deriveSafetyFlags,
  evaluateSafetyRules,
  formatTimeOffsetFromNow,
} from '../logic/safetyAndMatching';
import {
  analyzeFoodPhotoQuality,
  getSavedAiConfig,
  saveAiConfig,
  type CloudAiProvider,
} from '../logic/foodQualityAi';
import { ClockBanner } from './ClockBanner';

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
  onGoToVolunteer: () => void;
}

const ALL_CATEGORIES: { id: FoodCategory; label: string }[] = [
  { id: 'cooked', label: 'Cooked' },
  { id: 'bakery', label: 'Bakery' },
  { id: 'packaged', label: 'Packaged' },
  { id: 'produce', label: 'Produce' },
];

const ALL_SOURCES: { id: DonorSource; label: string }[] = [
  { id: 'cafe', label: 'Café' },
  { id: 'bakery', label: 'Bakery' },
  { id: 'hotel', label: 'Hotel' },
  { id: 'household', label: 'Home' },
];

const ALL_DIETARY: DietaryTag[] = ['Veg', 'Halal', 'No Beef', 'No Pork', 'Dairy-Free'];

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read photo file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxWidth = 640;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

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
  onGoToVolunteer,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [validationMsg, setValidationMsg] = useState<string | null>(null);
  const [analyzingAi, setAnalyzingAi] = useState(false);
  const [aiStatusMsg, setAiStatusMsg] = useState<string>('Running AI food quality check…');
  const [aiError, setAiError] = useState<string | null>(null);
  const [showAiSettings, setShowAiSettings] = useState(false);
  const savedAi = getSavedAiConfig();
  const [aiProvider, setAiProvider] = useState<CloudAiProvider>(savedAi.provider);
  const [aiKeyInput, setAiKeyInput] = useState<string>(savedAi.apiKey);
  const [aiSavedNote, setAiSavedNote] = useState(false);

  const activePreset =
    draft.presetId !== 'custom_upload'
      ? PHOTO_PRESETS.find((p) => p.id === (draft.presetId as Exclude<PhotoPresetId, 'custom_upload'>))
      : undefined;

  const baseFlags = deriveSafetyFlags({
    title: draft.title,
    containerSealedConfirmed: draft.containerSealedConfirmed,
    presetFlags: activePreset?.aiFlags,
  });

  // Merge AI-detected safety flags if a real photo was analyzed
  const mergedFlags = draft.aiAnalysis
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
    aiFlags: mergedFlags,
    aiSafeMinutesCap: draft.aiAnalysis?.aiSafeMinutes,
  });

  const safeUntilLabel = formatTimeOffsetFromNow(safety.minutesRemaining);

  const runPhotoAiAnalysis = async (
    photoDataUrl: string,
    overrides?: Partial<Pick<DonorDraft, 'foodCategory' | 'donorSource' | 'minutesSinceCooked' | 'keptTempControlled' | 'containerSealedConfirmed' | 'title'>>
  ) => {
    setAnalyzingAi(true);
    setAiStatusMsg('Starting intelligent Vision AI…');
    setAiError(null);
    try {
      const analysis = await analyzeFoodPhotoQuality({
        photoDataUrl,
        donorSource: overrides?.donorSource ?? draft.donorSource,
        minutesSinceCooked: overrides?.minutesSinceCooked ?? draft.minutesSinceCooked,
        keptTempControlled: overrides?.keptTempControlled ?? draft.keptTempControlled,
        containerSealedConfirmed:
          overrides?.containerSealedConfirmed ?? draft.containerSealedConfirmed,
        onStatus: (msg) => setAiStatusMsg(msg),
      });

      const currentTitle = overrides?.title ?? draft.title;
      onUpdateDraft({
        photoDataUrl,
        presetId: 'custom_upload',
        aiAnalysis: analysis,
        foodCategory: analysis.isFood ? analysis.detectedCategory : draft.foodCategory,
        title:
          analysis.isFood && !currentTitle.trim()
            ? analysis.detectedFoodTitle
            : currentTitle,
      });
    } catch {
      setAiError('Vision AI failed to load (check connection for first-time model download).');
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
      setPhotoError('Could not process that image. Please try a JPG or PNG.');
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

  const activeProviderLabel =
    aiProvider === 'gemini' && aiKeyInput
      ? 'Gemini 2.5 Vision'
      : aiProvider === 'groq' && aiKeyInput
      ? 'Groq Llama 4 Vision'
      : aiProvider === 'openrouter' && aiKeyInput
      ? 'OpenRouter Gemma 3'
      : 'CLIP Vision AI';

  const handleFormSubmit = () => {
    if (!draft.donorName.trim() || !draft.title.trim()) {
      setValidationMsg('Enter both your kitchen/donor name and what food you are sharing.');
      return;
    }
    setValidationMsg(null);
    onSubmitPost();
  };

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-medium tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">
            {t.donor.heading}
          </h1>
          <p className="text-sm text-[#5e554a] mt-2">{t.donor.subhead}</p>
        </div>
        <button
          type="button"
          disabled={!hasLastPost}
          onClick={onRepeatLastPost}
          title={hasLastPost ? `Fill from ${lastPostedTitle || 'last post'}` : 'Post a batch once to enable Repeat last'}
          className={`pr-btn h-11 inline-flex items-center gap-2 px-4 rounded-[10px] border text-sm font-medium ${
            hasLastPost
              ? 'border-[#1f1b16]/10 bg-[#fdfbf7] text-[#1f1b16] hover:bg-[#efe9df]'
              : 'border-[#1f1b16]/10 bg-[#efe9df]/60 text-[#7b7266] cursor-not-allowed'
          }`}
        >
          <ArrowsClockwise className="w-4 h-4 text-[#7b7266]" weight="regular" />
          <span>{t.donor.repeatLast}</span>
        </button>
      </div>

      {/* 12-column Layout */}
      {activeDonation && activeDonation.stage !== 'blocked_unsafe' && (
        <LiveTrackerCard
          donation={activeDonation}
          assignedVolunteer={assignedVolunteer}
          viewerRole="donor"
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left column: Real Photo Upload + Free AI Food Quality & Safe Time + Clock */}
        <div className="md:col-span-5 space-y-6">
          <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-[#1f1b16] flex items-center gap-2">
                <Camera className="w-4 h-4 text-[#7b7266]" weight="regular" />
                {t.donor.photoLabel}
              </span>
              <button
                type="button"
                onClick={() => setShowAiSettings((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-mono text-[#5e554a] hover:text-[#15693b] transition-colors"
                title="Configure AI engine"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" weight="regular" />
                <span>{activeProviderLabel}</span>
              </button>
            </div>

            {showAiSettings && (
              <form
                onSubmit={handleSaveAiConfig}
                className="rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-3.5 space-y-2.5 text-xs"
              >
                <p className="font-medium text-[#1f1b16]">Vision AI Engine</p>
                <select
                  value={aiProvider}
                  onChange={(e) => {
                    const next = e.target.value as CloudAiProvider;
                    setAiProvider(next);
                    saveAiConfig(next, aiKeyInput);
                  }}
                  className="w-full h-9 px-2.5 rounded-lg border border-[#1f1b16]/15 bg-[#fdfbf7] text-xs text-[#1f1b16]"
                >
                  <option value="local-clip">CLIP ViT-B/32 Vision AI (Free On-Device · No Key)</option>
                  <option value="gemini">Google Gemini 2.5 Flash (Free AI Studio Key)</option>
                  <option value="groq">Groq Llama 4 Scout Vision (Free Tier Key)</option>
                  <option value="openrouter">OpenRouter Gemma 3 27B Vision (Free Key)</option>
                </select>
                {aiProvider !== 'local-clip' ? (
                  <div className="flex gap-2">
                    <input
                      type="password"
                      value={aiKeyInput}
                      onChange={(e) => setAiKeyInput(e.target.value)}
                      placeholder={`Paste free ${aiProvider} API key`}
                      className="flex-1 h-9 px-2.5 rounded-lg border border-[#1f1b16]/15 bg-[#fdfbf7] text-xs font-mono"
                    />
                    <button
                      type="submit"
                      className="h-9 px-3 rounded-lg bg-[#15693b] text-[#fdfbf7] text-xs font-medium"
                    >
                      {aiSavedNote ? 'Saved ✓' : 'Save'}
                    </button>
                  </div>
                ) : (
                  <p className="text-[#5e554a] leading-relaxed">
                    Zero-shot Vision-Language AI detects non-food images, spoilage, raw meat/fish, and food type directly in your browser.
                  </p>
                )}
              </form>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => void handlePhotoUpload(e)}
              className="hidden"
            />

            {draft.photoDataUrl ? (
              <div className="relative rounded-xl overflow-hidden border border-[#1f1b16]/10 bg-[#efe9df]">
                <img
                  src={draft.photoDataUrl}
                  alt="Uploaded surplus batch"
                  className="w-full h-44 object-cover"
                />
                <div className="p-2.5 bg-[#fdfbf7] border-t border-[#1f1b16]/10 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#15693b] truncate">
                    {analyzingAi ? 'Inspecting food quality…' : 'Batch photo attached'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={analyzingAi}
                      onClick={() => draft.photoDataUrl && void runPhotoAiAnalysis(draft.photoDataUrl)}
                      className="h-8 px-2.5 rounded-lg border border-[#15693b]/25 bg-[#15693b]/10 text-xs font-medium text-[#15693b] hover:bg-[#15693b]/15 disabled:opacity-50"
                    >
                      Re-check AI
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="h-8 px-2.5 rounded-lg border border-[#1f1b16]/10 bg-[#f7f4ee] text-xs font-medium text-[#1f1b16] hover:bg-[#efe9df]"
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateDraft({ photoDataUrl: undefined, aiAnalysis: undefined })}
                      aria-label="Remove photo"
                      className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#1f1b16]/10 bg-[#f7f4ee] text-[#7b7266] hover:text-[#dc2626]"
                    >
                      <Trash className="w-3.5 h-3.5" weight="regular" />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-36 rounded-xl border border-dashed border-[#1f1b16]/25 bg-[#f7f4ee] hover:bg-[#efe9df]/70 transition-colors flex flex-col items-center justify-center gap-2 p-4 text-center"
              >
                <span className="w-10 h-10 rounded-full bg-[#fdfbf7] border border-[#1f1b16]/10 flex items-center justify-center">
                  <UploadSimple className="w-5 h-5 text-[#15693b]" weight="regular" />
                </span>
                <div>
                  <p className="text-sm font-medium text-[#1f1b16]">
                    Upload food photo for AI quality check
                  </p>
                  <p className="text-xs text-[#5e554a] mt-0.5">
                    Detects food type, visual quality &amp; safe time
                  </p>
                </div>
              </button>
            )}

            {photoError && <p className="text-xs text-[#dc2626]">{photoError}</p>}
            {aiError && <p className="text-xs text-[#b45309]">{aiError}</p>}

            {/* Live AI Quality & Safe-Time Result */}
            {analyzingAi && (
              <div className="rounded-xl border border-[#15693b]/20 bg-[#15693b]/5 p-3.5 flex items-center gap-2.5 text-xs text-[#15693b]">
                <CircleNotch className="w-4 h-4 animate-spin shrink-0" weight="regular" />
                <span>{aiStatusMsg}</span>
              </div>
            )}

            {!analyzingAi && draft.aiAnalysis && (
              <div
                className={`rounded-xl border p-4 space-y-2.5 text-xs ${
                  draft.aiAnalysis.qualityGrade === 'Unsafe / Blocked'
                    ? 'bg-[#fef2f2] border-[#dc2626]/25 text-[#7f1d1d]'
                    : draft.aiAnalysis.qualityGrade === 'Needs Check'
                    ? 'bg-[#fffbeb] border-[#b45309]/25 text-[#78350f]'
                    : 'bg-[#f7f4ee] border-[#15693b]/25 text-[#1f1b16]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium inline-flex items-center gap-1.5">
                    <Sparkle className="w-3.5 h-3.5 text-[#15693b]" weight="fill" />
                    <span>{draft.aiAnalysis.qualityGrade}</span>
                  </span>
                  <span className="font-mono tabular-nums font-medium px-2 py-0.5 rounded bg-black/5">
                    Quality {draft.aiAnalysis.qualityScore}/100
                  </span>
                </div>

                <p className="leading-relaxed">{draft.aiAnalysis.summary}</p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-black/10 font-mono tabular-nums">
                  <span>
                    Detected: {draft.aiAnalysis.detectedFoodTitle} (
                    {Math.round(draft.aiAnalysis.confidence * 100)}%)
                  </span>
                  <span
                    className={`font-medium ${
                      draft.aiAnalysis.qualityGrade === 'Unsafe / Blocked'
                        ? 'text-[#dc2626]'
                        : 'text-[#15693b]'
                    }`}
                  >
                    {draft.aiAnalysis.isFood
                      ? `Safe time: ${safety.minutesRemaining}m (${
                          safety.minutesRemaining > 0 ? `until ${safeUntilLabel}` : 'blocked'
                        })`
                      : 'Safe time: 0m (Not food)'}
                  </span>
                </div>

                <p className="text-[11px] opacity-75">
                  {draft.aiAnalysis.modelLabel} · {draft.aiAnalysis.visualChecks.note}
                </p>
              </div>
            )}

            {/* Container Seal Self-Check */}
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
                <CheckSquare className="w-4 h-4 text-[#15693b] shrink-0" weight="regular" aria-hidden="true" />
              ) : (
                <Square className="w-4 h-4 text-[#b45309] shrink-0" weight="regular" aria-hidden="true" />
              )}
              <span>Containers sealed and covered</span>
            </button>

            <div className="rounded-lg p-3 text-xs border bg-[#efe9df] border-[#1f1b16]/10 text-[#1f1b16]">
              <p className="font-medium">{safety.ruleExplanation}</p>
              <p className="text-xs text-[#5e554a] mt-1">
                AI can shorten or block unsafe batches; fixed safety rules cap maximum safe time
              </p>
            </div>

            {/* Compact quick-fill presets only in Demo Mode */}
            {demoMode && (
              <div className="pt-2 border-t border-[#1f1b16]/10 space-y-2">
                <span className="block text-xs text-[#7b7266]">Demo quick-fill presets</span>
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
          </div>

          <ClockBanner
            clockState={safety.clockState}
            minutesRemaining={safety.minutesRemaining}
            safeUntilLabel={safeUntilLabel}
            okLabel={t.donor.okToShareUntil}
          />
        </div>

        {/* Right column: Batch Details */}
        <div className="md:col-span-7 rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-5">
          {/* Donor Name & Food Item Title */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="donor-name-input" className="block text-xs font-medium text-[#5e554a] mb-2">
                Kitchen / Donor name
              </label>
              <input
                id="donor-name-input"
                type="text"
                value={draft.donorName}
                onChange={(e) => {
                  setValidationMsg(null);
                  onUpdateDraft({ donorName: e.target.value, presetId: 'custom_upload' });
                }}
                placeholder="e.g. Cinnamon Café"
                className="w-full h-11 px-3.5 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-sm text-[#1f1b16] placeholder:text-[#7b7266]"
              />
            </div>

            <div>
              <label htmlFor="food-title-input" className="block text-xs font-medium text-[#5e554a] mb-2">
                Food batch title
              </label>
              <input
                id="food-title-input"
                type="text"
                value={draft.title}
                onChange={(e) => {
                  setValidationMsg(null);
                  onUpdateDraft({ title: e.target.value, presetId: 'custom_upload' });
                }}
                placeholder="e.g. Vegetable Rice & Curry Packs"
                className="w-full h-11 px-3.5 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-sm text-[#1f1b16] placeholder:text-[#7b7266]"
              />
            </div>
          </div>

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
                  className={`pr-btn h-11 px-3 rounded-[10px] text-sm font-medium border ${
                    draft.foodCategory === cat.id
                      ? 'bg-[#1f1b16] text-[#fdfbf7] border-[#1f1b16]'
                      : 'bg-[#efe9df] text-[#1f1b16] border-transparent hover:border-[#1f1b16]/15'
                  }`}
                >
                  {cat.label}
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
                  className={`pr-btn h-11 px-3 rounded-[10px] text-sm font-medium border ${
                    draft.donorSource === src.id
                      ? 'bg-[#1f1b16] text-[#fdfbf7] border-[#1f1b16]'
                      : 'bg-[#efe9df] text-[#1f1b16] border-transparent hover:border-[#1f1b16]/15'
                  }`}
                >
                  {src.label}
                </button>
              ))}
            </div>
          </div>

          {/* Portions & Cooked Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span id="donor-portions-label" className="block text-xs font-medium text-[#5e554a] mb-2">
                {t.donor.portionsLabel}
              </span>
              <div className="flex items-center border border-[#1f1b16]/10 rounded-[10px] bg-[#efe9df] overflow-hidden h-11" role="group" aria-labelledby="donor-portions-label">
                <button
                  type="button"
                  aria-label="Decrease portions"
                  onClick={() => onUpdateDraft({ portions: Math.max(1, draft.portions - 1) })}
                  className="w-11 h-11 text-base font-medium text-[#1f1b16] hover:bg-[#1f1b16]/5 transition-colors"
                >
                  −
                </button>
                <span className="flex-1 text-center font-mono tabular-nums text-base font-medium text-[#1f1b16]" aria-live="polite">
                  {draft.portions}
                </span>
                <button
                  type="button"
                  aria-label="Increase portions"
                  onClick={() => onUpdateDraft({ portions: Math.min(120, draft.portions + 1) })}
                  className="w-11 h-11 text-base font-medium text-[#1f1b16] hover:bg-[#1f1b16]/5 transition-colors"
                >
                  +
                </button>
              </div>
            </div>

            <div>
              <span id="donor-cooked-label" className="block text-xs font-medium text-[#5e554a] mb-2">
                {t.donor.cookedAt}
              </span>
              <div className="flex items-center border border-[#1f1b16]/10 rounded-[10px] bg-[#efe9df] overflow-hidden h-11" role="group" aria-labelledby="donor-cooked-label">
                <button
                  type="button"
                  aria-label="Decrease minutes since cooked"
                  onClick={() =>
                    onUpdateDraft({ minutesSinceCooked: Math.max(0, draft.minutesSinceCooked - 15) })
                  }
                  className="w-11 h-11 text-base font-medium text-[#1f1b16] hover:bg-[#1f1b16]/5 transition-colors"
                >
                  −
                </button>
                <span className="flex-1 text-center font-mono tabular-nums text-base font-medium text-[#1f1b16]" aria-live="polite">
                  {draft.minutesSinceCooked}m
                </span>
                <button
                  type="button"
                  aria-label="Increase minutes since cooked"
                  onClick={() =>
                    onUpdateDraft({ minutesSinceCooked: Math.min(360, draft.minutesSinceCooked + 15) })
                  }
                  className="w-11 h-11 text-base font-medium text-[#1f1b16] hover:bg-[#1f1b16]/5 transition-colors"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          <label className="h-12 flex items-center justify-between gap-3 px-4 rounded-[10px] border border-[#1f1b16]/10 bg-[#f7f4ee] cursor-pointer">
            <span className="flex items-center gap-2.5 text-sm font-normal text-[#1f1b16]">
              <ThermometerHot className="w-4 h-4 text-[#5c5347]" weight="regular" aria-hidden="true" />
              {t.donor.keptHotOrChilled}
            </span>
            <input
              type="checkbox"
              checked={draft.keptTempControlled}
              onChange={() => onUpdateDraft({ keptTempControlled: !draft.keptTempControlled })}
              className="w-5 h-5 accent-[#15693b] rounded"
            />
          </label>

          <div>
            <span id="donor-dietary-label" className="block text-xs font-medium text-[#5e554a] mb-2">Dietary tags</span>
            <div className="flex flex-wrap gap-2" role="group" aria-labelledby="donor-dietary-label">
              {ALL_DIETARY.map((tag) => {
                const active = draft.dietaryTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onToggleDietaryTag(tag)}
                    className={`min-h-[40px] px-3 rounded-md text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-[#15693b]/10 text-[#15693b] border-[#15693b]/30'
                        : 'bg-[#fdfbf7] text-[#5e554a] border-[#1f1b16]/10 hover:bg-[#efe9df]'
                    }`}
                  >
                    {active ? '✓ ' : ''}
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {validationMsg && (
            <div role="alert" className="rounded-lg border border-[#b45309]/25 bg-[#fffbeb] p-3 text-xs font-medium text-[#78350f]">
              {validationMsg}
            </div>
          )}

          {safety.isBlocked && safety.blockReason && (
            <div role="alert" className="rounded-lg border border-[#dc2626]/20 bg-[#fef2f2] p-4 flex items-start gap-2.5 text-[#7f1d1d]">
              <WarningOctagon className="w-4 h-4 shrink-0 text-[#dc2626] mt-0.5" weight="regular" aria-hidden="true" />
              <div className="text-xs">
                <p className="font-medium">Blocked by safety rule</p>
                <p className="mt-0.5">{safety.blockReason}</p>
              </div>
            </div>
          )}

          {!safety.isBlocked && safety.requiresStewardReview && (
            <div role="status" className="rounded-lg border border-[#b45309]/20 bg-[#fffbeb] p-4 flex items-start gap-2.5 text-[#78350f]">
              <Warning className="w-4 h-4 shrink-0 text-[#b45309] mt-0.5" weight="regular" aria-hidden="true" />
              <p className="text-xs font-medium">
                {mergedFlags.find((f) => f.severity === 'review')?.message}
              </p>
            </div>
          )}

          <div className="pt-1 space-y-2">
            <button
              type="button"
              disabled={safety.isBlocked}
              onClick={handleFormSubmit}
              className={`pr-btn w-full h-12 px-5 rounded-[10px] font-medium text-sm flex items-center justify-center gap-2 ${
                safety.isBlocked
                  ? 'bg-[#efe9df] text-[#7b7266] cursor-not-allowed'
                  : 'bg-[#15693b] text-[#fdfbf7] hover:bg-[#115530]'
              }`}
            >
              {safety.isBlocked ? (
                <>
                  <WarningOctagon className="w-4 h-4" weight="regular" />
                  <span>{t.donor.blockedBtn}</span>
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" weight="regular" />
                  <span>{t.donor.postBtn}</span>
                </>
              )}
            </button>

            {hasPostedCurrent && !safety.isBlocked && (
              <button
                type="button"
                onClick={onGoToVolunteer}
                className="pr-btn w-full h-11 px-4 rounded-[10px] border border-[#15693b]/25 bg-[#15693b]/10 text-[#15693b] font-medium text-sm hover:bg-[#15693b]/15"
              >
                Posted — view matched volunteer leg →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
