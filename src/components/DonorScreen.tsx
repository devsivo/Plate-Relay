import React from 'react';
import {
  Camera,
  ArrowsClockwise,
  Sparkle,
  WarningOctagon,
  Warning,
  CheckCircle,
  ThermometerHot,
} from '@phosphor-icons/react';
import type {
  DietaryTag,
  DonorSource,
  FoodCategory,
  PhotoPreset,
  PhotoPresetId,
} from '../types';
import type { TranslationPack } from '../data/translations';
import { PHOTO_PRESETS } from '../data/mockData';
import { evaluateSafetyRules, formatTimeOffsetFromBase } from '../logic/safetyAndMatching';
import { ClockBanner } from './ClockBanner';

interface DonorScreenProps {
  t: TranslationPack;
  selectedPresetId: PhotoPresetId;
  foodCategory: FoodCategory;
  donorSource: DonorSource;
  portions: number;
  minutesSinceCooked: number;
  keptTempControlled: boolean;
  dietaryTags: DietaryTag[];
  hasPostedCurrent: boolean;
  onSelectPreset: (preset: PhotoPreset) => void;
  onChangeCategory: (cat: FoodCategory) => void;
  onChangeSource: (src: DonorSource) => void;
  onChangePortions: (n: number) => void;
  onChangeMinutesSinceCooked: (m: number) => void;
  onToggleTempControlled: () => void;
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

export const DonorScreen: React.FC<DonorScreenProps> = ({
  t,
  selectedPresetId,
  foodCategory,
  donorSource,
  portions,
  minutesSinceCooked,
  keptTempControlled,
  dietaryTags,
  hasPostedCurrent,
  onSelectPreset,
  onChangeCategory,
  onChangeSource,
  onChangePortions,
  onChangeMinutesSinceCooked,
  onToggleTempControlled,
  onToggleDietaryTag,
  onRepeatLastPost,
  onSubmitPost,
  onGoToVolunteer,
}) => {
  const activePreset =
    PHOTO_PRESETS.find((p) => p.id === selectedPresetId) || PHOTO_PRESETS[0];

  const safety = evaluateSafetyRules({
    foodCategory,
    donorSource,
    minutesSinceCooked,
    keptTempControlled,
    aiFlags: activePreset.aiFlags,
  });

  const safeUntilLabel = formatTimeOffsetFromBase(19, 30, safety.minutesRemaining);

  return (
    <div className="space-y-5">
      {/* Clean Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {t.donor.heading}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{t.donor.subhead}</p>
        </div>
        <button
          type="button"
          onClick={onRepeatLastPost}
          className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800 hover:bg-slate-50 active:scale-[0.98]"
        >
          <ArrowsClockwise className="w-4 h-4 text-emerald-700" weight="bold" />
          <span>{t.donor.repeatLast}</span>
        </button>
      </div>

      {/* Main 2-column grid on desktop, single clean stack on mobile */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Left column: Photo & AI Check + Clock */}
        <div className="md:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-emerald-700" weight="bold" />
                {t.donor.photoLabel}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800">
                <Sparkle className="w-3.5 h-3.5" weight="fill" />
                {t.donor.aiCheckTitle}
              </span>
            </div>

            {/* Clean Photo Selection Tiles */}
            <div className="grid grid-cols-1 gap-2">
              {PHOTO_PRESETS.map((preset) => {
                const active = preset.id === selectedPresetId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectPreset(preset)}
                    className={`flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition-colors ${
                      active
                        ? 'border-emerald-700 bg-emerald-50/70 text-emerald-950'
                        : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">{preset.title}</p>
                      <p className="text-xs text-slate-500 truncate">{preset.donorName}</p>
                    </div>
                    <span
                      className={`shrink-0 w-2.5 h-2.5 rounded-full ${
                        preset.visualTone === 'rose'
                          ? 'bg-rose-500'
                          : preset.visualTone === 'amber'
                          ? 'bg-amber-500'
                          : 'bg-emerald-600'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Concise AI observation */}
            <div
              className={`rounded-xl p-3 text-xs border ${
                activePreset.visualTone === 'rose'
                  ? 'bg-rose-50 border-rose-200 text-rose-950'
                  : activePreset.visualTone === 'amber'
                  ? 'bg-amber-50 border-amber-200 text-amber-950'
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              <p className="font-bold">AI: {activePreset.aiDetectedLabel}</p>
              <p className="text-[11px] opacity-75 mt-1">
                Checks photo only — cannot detect temperature or allergens.
              </p>
            </div>
          </div>

          <ClockBanner
            clockState={safety.clockState}
            minutesRemaining={safety.minutesRemaining}
            safeUntilLabel={safeUntilLabel}
            okLabel={t.donor.okToShareUntil}
          />
        </div>

        {/* Right column: Details & Post CTA */}
        <div className="md:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          {/* Category */}
          <div>
            <span className="block text-xs font-bold text-slate-700 mb-2">
              {t.donor.foodType}
            </span>
            <div className="grid grid-cols-4 gap-2">
              {ALL_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onChangeCategory(cat.id)}
                  className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition-colors ${
                    foodCategory === cat.id
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Kitchen Type */}
          <div>
            <span className="block text-xs font-bold text-slate-700 mb-2">
              {t.donor.sourceType}
            </span>
            <div className="grid grid-cols-4 gap-2">
              {ALL_SOURCES.map((src) => (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => onChangeSource(src.id)}
                  className={`py-2 px-2 rounded-xl text-xs font-bold border transition-colors ${
                    donorSource === src.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {src.label}
                </button>
              ))}
            </div>
          </div>

          {/* Portions & Cooked Time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="block text-xs font-bold text-slate-700 mb-1.5">
                {t.donor.portionsLabel}
              </span>
              <div className="flex items-center border border-slate-300 rounded-xl bg-slate-50 overflow-hidden">
                <button
                  type="button"
                  aria-label="Decrease portions"
                  onClick={() => onChangePortions(Math.max(1, portions - 2))}
                  className="px-3.5 py-2.5 text-base font-bold text-slate-700 hover:bg-slate-200"
                >
                  −
                </button>
                <span className="flex-1 text-center font-mono text-base font-bold text-slate-900">
                  {portions}
                </span>
                <button
                  type="button"
                  aria-label="Increase portions"
                  onClick={() => onChangePortions(Math.min(80, portions + 2))}
                  className="px-3.5 py-2.5 text-base font-bold text-slate-700 hover:bg-slate-200"
                >
                  +
                </button>
              </div>
            </div>

            <div>
              <span className="block text-xs font-bold text-slate-700 mb-1.5">
                {t.donor.cookedAt}
              </span>
              <div className="flex items-center border border-slate-300 rounded-xl bg-slate-50 overflow-hidden">
                <button
                  type="button"
                  aria-label="Decrease minutes since cooked"
                  onClick={() => onChangeMinutesSinceCooked(Math.max(0, minutesSinceCooked - 15))}
                  className="px-3.5 py-2.5 text-base font-bold text-slate-700 hover:bg-slate-200"
                >
                  −
                </button>
                <span className="flex-1 text-center font-mono text-base font-bold text-slate-900">
                  {minutesSinceCooked}m
                </span>
                <button
                  type="button"
                  aria-label="Increase minutes since cooked"
                  onClick={() => onChangeMinutesSinceCooked(Math.min(300, minutesSinceCooked + 15))}
                  className="px-3.5 py-2.5 text-base font-bold text-slate-700 hover:bg-slate-200"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Kept hot/chilled */}
          <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
            <span className="flex items-center gap-2 text-xs font-semibold text-slate-800">
              <ThermometerHot className="w-4 h-4 text-amber-700" weight="bold" />
              {t.donor.keptHotOrChilled}
            </span>
            <input
              type="checkbox"
              checked={keptTempControlled}
              onChange={onToggleTempControlled}
              className="w-4 h-4 accent-emerald-700 rounded"
            />
          </label>

          {/* Dietary Pills */}
          <div>
            <span className="block text-xs font-bold text-slate-700 mb-2">Dietary tags</span>
            <div className="flex flex-wrap gap-1.5">
              {ALL_DIETARY.map((tag) => {
                const active = dietaryTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => onToggleDietaryTag(tag)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                      active
                        ? 'bg-emerald-100 text-emerald-950 border-emerald-400'
                        : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {active ? '✓ ' : ''}
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Safety Alerts */}
          {safety.isBlocked && safety.blockReason && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 flex items-start gap-2.5 text-rose-950">
              <WarningOctagon className="w-5 h-5 shrink-0 text-rose-700 mt-0.5" weight="bold" />
              <div className="text-xs">
                <p className="font-bold">Blocked by safety rule</p>
                <p className="mt-0.5">{safety.blockReason}</p>
              </div>
            </div>
          )}

          {!safety.isBlocked && safety.requiresStewardReview && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 flex items-start gap-2.5 text-amber-950">
              <Warning className="w-5 h-5 shrink-0 text-amber-700 mt-0.5" weight="bold" />
              <p className="text-xs font-medium">
                {activePreset.aiFlags.find((f) => f.severity === 'review')?.message}
              </p>
            </div>
          )}

          {/* Primary Submit CTA */}
          <div className="pt-1 space-y-2.5">
            <button
              type="button"
              disabled={safety.isBlocked}
              onClick={onSubmitPost}
              className={`w-full py-3.5 px-4 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                safety.isBlocked
                  ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                  : 'bg-emerald-700 text-white hover:bg-emerald-800 active:scale-[0.98]'
              }`}
            >
              {safety.isBlocked ? (
                <>
                  <WarningOctagon className="w-4 h-4" weight="bold" />
                  <span>{t.donor.blockedBtn}</span>
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" weight="bold" />
                  <span>{t.donor.postBtn}</span>
                </>
              )}
            </button>

            {hasPostedCurrent && !safety.isBlocked && (
              <button
                type="button"
                onClick={onGoToVolunteer}
                className="w-full py-3 px-4 rounded-xl border border-emerald-700 bg-emerald-50 text-emerald-950 font-bold text-xs hover:bg-emerald-100"
              >
                Posted! View matched volunteer leg →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
