import React from 'react';
import {
  Camera,
  ArrowsClockwise,
  Sparkle,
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

function getPresetVisual(id: PhotoPresetId) {
  switch (id) {
    case 'rice_curry_sealed':
      return { Icon: BowlFood, tone: 'bg-[#e6f4ec] text-[#0f7d45]' };
    case 'bakery_buns_sealed':
      return { Icon: Bread, tone: 'bg-[#fef3c7] text-[#b45309]' };
    case 'open_lid_mixed':
      return { Icon: CookingPot, tone: 'bg-[#fef3c7] text-[#b45309]' };
    case 'raw_fish_tray':
      return { Icon: Fish, tone: 'bg-[#fee2e2] text-[#b91c1c]' };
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
      {/* Clean Page Title Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] sm:text-[30px] font-semibold tracking-[-0.025em] leading-[1.15] text-[#141816]">
            {t.donor.heading}
          </h1>
          <p className="text-[15px] text-[#4b5550] mt-1.5">{t.donor.subhead}</p>
        </div>
        <button
          type="button"
          onClick={onRepeatLastPost}
          className="pr-btn min-h-[44px] inline-flex items-center gap-2 px-4 rounded-xl border border-black/15 bg-white text-[14px] font-medium text-[#141816] hover:bg-[#ecece7]"
        >
          <ArrowsClockwise className="w-4 h-4 text-[#0f7d45]" weight="bold" />
          <span>{t.donor.repeatLast}</span>
        </button>
      </div>

      {/* 12-column Symmetric Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left column: Photo & Clock */}
        <div className="md:col-span-5 space-y-5">
          <div className="rounded-[20px] border border-black/10 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-semibold text-[#141816] flex items-center gap-2">
                <Camera className="w-4 h-4 text-[#0f7d45]" weight="bold" />
                {t.donor.photoLabel}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#e6f4ec] text-[#0f7d45] text-[12px] font-medium">
                <Sparkle className="w-3.5 h-3.5" weight="fill" />
                {t.donor.aiCheckTitle}
              </span>
            </div>

            <div className="space-y-2.5">
              {PHOTO_PRESETS.map((preset) => {
                const active = preset.id === selectedPresetId;
                const { Icon, tone } = getPresetVisual(preset.id);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectPreset(preset)}
                    className={`pr-card-interactive w-full min-h-[56px] flex items-center justify-between gap-3 p-3 rounded-xl border text-left ${
                      active
                        ? 'border-[#0f7d45] bg-[#f4faf6]'
                        : 'border-black/10 bg-[#fafaf8] hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${tone}`}
                      >
                        <Icon className="w-5 h-5" weight="fill" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold text-[#141816] truncate">
                          {preset.title}
                        </p>
                        <p className="text-[13px] text-[#4b5550] truncate">{preset.donorName}</p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div
              className={`rounded-xl p-3.5 text-[13px] border ${
                activePreset.visualTone === 'rose'
                  ? 'bg-[#fef2f2] border-[#fecaca] text-[#7f1d1d]'
                  : activePreset.visualTone === 'amber'
                  ? 'bg-[#fffbeb] border-[#fde68a] text-[#78350f]'
                  : 'bg-[#f4f4f1] border-black/10 text-[#141816]'
              }`}
            >
              <p className="font-semibold">AI: {activePreset.aiDetectedLabel}</p>
              <p className="text-[12px] opacity-80 mt-1">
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

        {/* Right column: Batch Details */}
        <div className="md:col-span-7 rounded-[20px] border border-black/10 bg-white p-6 space-y-5">
          <div>
            <span className="block text-[13px] font-medium text-[#4b5550] mb-2">
              {t.donor.foodType}
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ALL_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onChangeCategory(cat.id)}
                  className={`pr-btn min-h-[44px] px-3 rounded-xl text-[14px] font-medium border ${
                    foodCategory === cat.id
                      ? 'bg-[#141816] text-white border-[#141816]'
                      : 'bg-[#f4f4f1] text-[#141816] border-transparent hover:border-black/15'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-[13px] font-medium text-[#4b5550] mb-2">
              {t.donor.sourceType}
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ALL_SOURCES.map((src) => (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => onChangeSource(src.id)}
                  className={`pr-btn min-h-[44px] px-3 rounded-xl text-[14px] font-medium border ${
                    donorSource === src.id
                      ? 'bg-[#141816] text-white border-[#141816]'
                      : 'bg-[#f4f4f1] text-[#141816] border-transparent hover:border-black/15'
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
              <span className="block text-[13px] font-medium text-[#4b5550] mb-1.5">
                {t.donor.portionsLabel}
              </span>
              <div className="flex items-center border border-black/15 rounded-xl bg-[#f4f4f1] overflow-hidden min-h-[44px]">
                <button
                  type="button"
                  aria-label="Decrease portions"
                  onClick={() => onChangePortions(Math.max(1, portions - 2))}
                  className="min-w-[44px] min-h-[44px] text-base font-semibold text-[#141816] hover:bg-black/5"
                >
                  −
                </button>
                <span className="flex-1 text-center font-mono tabular-nums text-base font-semibold text-[#141816]">
                  {portions}
                </span>
                <button
                  type="button"
                  aria-label="Increase portions"
                  onClick={() => onChangePortions(Math.min(80, portions + 2))}
                  className="min-w-[44px] min-h-[44px] text-base font-semibold text-[#141816] hover:bg-black/5"
                >
                  +
                </button>
              </div>
            </div>

            <div>
              <span className="block text-[13px] font-medium text-[#4b5550] mb-1.5">
                {t.donor.cookedAt}
              </span>
              <div className="flex items-center border border-black/15 rounded-xl bg-[#f4f4f1] overflow-hidden min-h-[44px]">
                <button
                  type="button"
                  aria-label="Decrease minutes since cooked"
                  onClick={() => onChangeMinutesSinceCooked(Math.max(0, minutesSinceCooked - 15))}
                  className="min-w-[44px] min-h-[44px] text-base font-semibold text-[#141816] hover:bg-black/5"
                >
                  −
                </button>
                <span className="flex-1 text-center font-mono tabular-nums text-base font-semibold text-[#141816]">
                  {minutesSinceCooked}m
                </span>
                <button
                  type="button"
                  aria-label="Increase minutes since cooked"
                  onClick={() => onChangeMinutesSinceCooked(Math.min(300, minutesSinceCooked + 15))}
                  className="min-w-[44px] min-h-[44px] text-base font-semibold text-[#141816] hover:bg-black/5"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          <label className="min-h-[48px] flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-black/10 bg-[#fafaf8] cursor-pointer">
            <span className="flex items-center gap-2.5 text-[14px] font-medium text-[#141816]">
              <ThermometerHot className="w-4 h-4 text-[#b45309]" weight="fill" />
              {t.donor.keptHotOrChilled}
            </span>
            <input
              type="checkbox"
              checked={keptTempControlled}
              onChange={onToggleTempControlled}
              className="w-4 h-4 accent-[#0f7d45] rounded"
            />
          </label>

          <div>
            <span className="block text-[13px] font-medium text-[#4b5550] mb-2">Dietary tags</span>
            <div className="flex flex-wrap gap-2">
              {ALL_DIETARY.map((tag) => {
                const active = dietaryTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => onToggleDietaryTag(tag)}
                    className={`min-h-[38px] px-3.5 rounded-full text-[13px] font-medium border transition-colors ${
                      active
                        ? 'bg-[#e6f4ec] text-[#0f7d45] border-[#0f7d45]/40 font-semibold'
                        : 'bg-white text-[#4b5550] border-black/15 hover:bg-[#f4f4f1]'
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
            <div className="rounded-xl border border-[#fecaca] bg-[#fef2f2] p-4 flex items-start gap-2.5 text-[#7f1d1d]">
              <WarningOctagon className="w-5 h-5 shrink-0 text-[#b91c1c] mt-0.5" weight="fill" />
              <div className="text-[13px]">
                <p className="font-semibold">Blocked by safety rule</p>
                <p className="mt-0.5">{safety.blockReason}</p>
              </div>
            </div>
          )}

          {!safety.isBlocked && safety.requiresStewardReview && (
            <div className="rounded-xl border border-[#fde68a] bg-[#fffbeb] p-4 flex items-start gap-2.5 text-[#78350f]">
              <Warning className="w-5 h-5 shrink-0 text-[#b45309] mt-0.5" weight="fill" />
              <p className="text-[13px] font-medium">
                {activePreset.aiFlags.find((f) => f.severity === 'review')?.message}
              </p>
            </div>
          )}

          <div className="pt-1 space-y-2.5">
            <button
              type="button"
              disabled={safety.isBlocked}
              onClick={onSubmitPost}
              className={`pr-btn w-full min-h-[48px] px-5 rounded-xl font-semibold text-[15px] flex items-center justify-center gap-2 ${
                safety.isBlocked
                  ? 'bg-black/10 text-[#4b5550] cursor-not-allowed'
                  : 'bg-[#0f7d45] text-white hover:bg-[#0c6638]'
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
                className="pr-btn w-full min-h-[44px] px-4 rounded-xl border border-[#0f7d45]/30 bg-[#e6f4ec] text-[#0f7d45] font-semibold text-[14px] hover:bg-[#d8eee1]"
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
