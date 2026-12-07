import React from 'react';
import {
  Camera,
  ArrowsClockwise,
  WarningOctagon,
  Warning,
  CheckCircle,
  ThermometerHot,
  BowlFood,
  Bread,
  Fish,
  CookingPot,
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

function getPresetIcon(id: PhotoPresetId) {
  switch (id) {
    case 'rice_curry_sealed':
      return BowlFood;
    case 'bakery_buns_sealed':
      return Bread;
    case 'open_lid_mixed':
      return CookingPot;
    case 'raw_fish_tray':
      return Fish;
  }
}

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
          onClick={onRepeatLastPost}
          className="pr-btn h-11 inline-flex items-center gap-2 px-4 rounded-[10px] border border-[#1f1b16]/10 bg-[#fdfbf7] text-sm font-medium text-[#1f1b16] hover:bg-[#efe9df]"
        >
          <ArrowsClockwise className="w-4 h-4 text-[#7b7266]" weight="regular" />
          <span>{t.donor.repeatLast}</span>
        </button>
      </div>

      {/* 12-column Layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left column: Batch Photo & Clock */}
        <div className="md:col-span-5 space-y-6">
          <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#1f1b16] flex items-center gap-2">
                <Camera className="w-4 h-4 text-[#7b7266]" weight="regular" />
                {t.donor.photoLabel}
              </span>
              <span className="font-mono text-xs text-[#7b7266]">
                {t.donor.aiCheckTitle}
              </span>
            </div>

            <div className="space-y-2">
              {PHOTO_PRESETS.map((preset) => {
                const active = preset.id === selectedPresetId;
                const Icon = getPresetIcon(preset.id);
                const statusDot =
                  preset.visualTone === 'rose'
                    ? 'bg-[#dc2626]'
                    : preset.visualTone === 'amber'
                    ? 'bg-[#b45309]'
                    : 'bg-[#16a34a]';
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectPreset(preset)}
                    className={`pr-card-interactive w-full h-14 flex items-center justify-between gap-3 px-3 rounded-lg border text-left ${
                      active
                        ? 'border-[#15693b] bg-[#efe9df]'
                        : 'border-[#1f1b16]/10 bg-[#f7f4ee] hover:bg-[#efe9df]/60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-md bg-[#fdfbf7] border border-[#1f1b16]/10 flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4 text-[#5e554a]" weight="regular" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#1f1b16] truncate">
                          {preset.title}
                        </p>
                        <p className="text-xs text-[#5e554a] truncate">{preset.donorName}</p>
                      </div>
                    </div>
                    <span className={`w-2 h-2 rounded-full shrink-0 ${statusDot}`} />
                  </button>
                );
              })}
            </div>

            <div
              className={`rounded-lg p-3 text-xs border ${
                activePreset.visualTone === 'rose'
                  ? 'bg-[#fef2f2] border-[#dc2626]/20 text-[#7f1d1d]'
                  : activePreset.visualTone === 'amber'
                  ? 'bg-[#fffbeb] border-[#b45309]/20 text-[#78350f]'
                  : 'bg-[#efe9df] border-[#1f1b16]/10 text-[#1f1b16]'
              }`}
            >
              <p className="font-medium">{activePreset.aiDetectedLabel}</p>
              <p className="text-xs text-[#5e554a] mt-1">
                Checks photo only — cannot detect temperature or allergens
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

        {/* Right column: Batch Details */}
        <div className="md:col-span-7 rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-5">
          <div>
            <span className="block text-xs font-medium text-[#5e554a] mb-2">
              {t.donor.foodType}
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ALL_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onChangeCategory(cat.id)}
                  className={`pr-btn h-11 px-3 rounded-[10px] text-sm font-medium border ${
                    foodCategory === cat.id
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
            <span className="block text-xs font-medium text-[#5e554a] mb-2">
              {t.donor.sourceType}
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ALL_SOURCES.map((src) => (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => onChangeSource(src.id)}
                  className={`pr-btn h-11 px-3 rounded-[10px] text-sm font-medium border ${
                    donorSource === src.id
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
              <span className="block text-xs font-medium text-[#5e554a] mb-2">
                {t.donor.portionsLabel}
              </span>
              <div className="flex items-center border border-[#1f1b16]/10 rounded-[10px] bg-[#efe9df] overflow-hidden h-11">
                <button
                  type="button"
                  aria-label="Decrease portions"
                  onClick={() => onChangePortions(Math.max(1, portions - 2))}
                  className="w-11 h-11 text-base font-medium text-[#1f1b16] hover:bg-[#1f1b16]/5 transition-colors"
                >
                  −
                </button>
                <span className="flex-1 text-center font-mono tabular-nums text-base font-medium text-[#1f1b16]">
                  {portions}
                </span>
                <button
                  type="button"
                  aria-label="Increase portions"
                  onClick={() => onChangePortions(Math.min(80, portions + 2))}
                  className="w-11 h-11 text-base font-medium text-[#1f1b16] hover:bg-[#1f1b16]/5 transition-colors"
                >
                  +
                </button>
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-[#5e554a] mb-2">
                {t.donor.cookedAt}
              </span>
              <div className="flex items-center border border-[#1f1b16]/10 rounded-[10px] bg-[#efe9df] overflow-hidden h-11">
                <button
                  type="button"
                  aria-label="Decrease minutes since cooked"
                  onClick={() => onChangeMinutesSinceCooked(Math.max(0, minutesSinceCooked - 15))}
                  className="w-11 h-11 text-base font-medium text-[#1f1b16] hover:bg-[#1f1b16]/5 transition-colors"
                >
                  −
                </button>
                <span className="flex-1 text-center font-mono tabular-nums text-base font-medium text-[#1f1b16]">
                  {minutesSinceCooked}m
                </span>
                <button
                  type="button"
                  aria-label="Increase minutes since cooked"
                  onClick={() => onChangeMinutesSinceCooked(Math.min(300, minutesSinceCooked + 15))}
                  className="w-11 h-11 text-base font-medium text-[#1f1b16] hover:bg-[#1f1b16]/5 transition-colors"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          <label className="h-12 flex items-center justify-between gap-3 px-4 rounded-[10px] border border-[#1f1b16]/10 bg-[#f7f4ee] cursor-pointer">
            <span className="flex items-center gap-2.5 text-sm font-normal text-[#1f1b16]">
              <ThermometerHot className="w-4 h-4 text-[#7b7266]" weight="regular" />
              {t.donor.keptHotOrChilled}
            </span>
            <input
              type="checkbox"
              checked={keptTempControlled}
              onChange={onToggleTempControlled}
              className="w-4 h-4 accent-[#15693b] rounded"
            />
          </label>

          <div>
            <span className="block text-xs font-medium text-[#5e554a] mb-2">Dietary tags</span>
            <div className="flex flex-wrap gap-2">
              {ALL_DIETARY.map((tag) => {
                const active = dietaryTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => onToggleDietaryTag(tag)}
                    className={`h-9 px-3 rounded-md text-xs font-medium border transition-colors ${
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

          {safety.isBlocked && safety.blockReason && (
            <div className="rounded-lg border border-[#dc2626]/20 bg-[#fef2f2] p-4 flex items-start gap-2.5 text-[#7f1d1d]">
              <WarningOctagon className="w-4 h-4 shrink-0 text-[#dc2626] mt-0.5" weight="regular" />
              <div className="text-xs">
                <p className="font-medium">Blocked by safety rule</p>
                <p className="mt-0.5">{safety.blockReason}</p>
              </div>
            </div>
          )}

          {!safety.isBlocked && safety.requiresStewardReview && (
            <div className="rounded-lg border border-[#b45309]/20 bg-[#fffbeb] p-4 flex items-start gap-2.5 text-[#78350f]">
              <Warning className="w-4 h-4 shrink-0 text-[#b45309] mt-0.5" weight="regular" />
              <p className="text-xs font-medium">
                {activePreset.aiFlags.find((f) => f.severity === 'review')?.message}
              </p>
            </div>
          )}

          <div className="pt-1 space-y-2">
            <button
              type="button"
              disabled={safety.isBlocked}
              onClick={onSubmitPost}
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
