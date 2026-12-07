import React, { useState } from 'react';
import {
  Medal,
  FileText,
  Printer,
  ShieldCheck,
  Buildings,
  ClockCounterClockwise,
  WarningOctagon,
  CheckCircle,
} from '@phosphor-icons/react';
import type { GamificationState, RelayDonation } from '../types';
import type { TranslationPack } from '../data/translations';
import { PlateRelayLogo } from './PlateRelayLogo';

interface CommunityScreenProps {
  t: TranslationPack;
  gamification: GamificationState;
  donation: RelayDonation;
  onCompleteLesson: () => void;
}

export const CommunityScreen: React.FC<CommunityScreenProps> = ({
  t,
  gamification,
  donation,
  onCompleteLesson,
}) => {
  const [showCvLetter, setShowCvLetter] = useState(false);
  const [showDonorCsr, setShowDonorCsr] = useState(false);

  const progressRatio = Math.min(
    1,
    gamification.neighbourhoodConfirmedPlates / Math.max(1, gamification.neighbourhoodGoalPlates)
  );
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-medium tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">
          {t.community.heading}
        </h1>
        <p className="text-sm text-[#5e554a] mt-2">{t.common.noRankingsNote}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left column: Weekly Mission + Care Points & Badges */}
        <div className="md:col-span-7 space-y-6">
          {/* Weekly Mission Progress Ring */}
          <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 flex items-center gap-6">
            <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  stroke="#efe9df"
                  strokeWidth="8"
                  fill="none"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  stroke="#15693b"
                  strokeWidth="8"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono tabular-nums text-sm font-medium text-[#1f1b16]">
                  {gamification.neighbourhoodConfirmedPlates}/{gamification.neighbourhoodGoalPlates}
                </span>
                <span className="text-xs text-[#7b7266]">plates</span>
              </div>
            </div>

            <div className="min-w-0 space-y-1">
              <span className="inline-block text-xs font-medium text-[#15693b]">
                {t.community.weeklyMission}
              </span>
              <p className="text-lg font-medium text-[#1f1b16] leading-snug">
                {gamification.neighbourhoodMissionTitle}
              </p>
              <p className="text-sm text-[#5e554a]">
                Only plates confirmed inside the Safe-Until Clock count
              </p>
              <p className="text-xs font-mono tabular-nums text-[#7b7266] pt-1">
                {t.community.thisWeekLabel} · 212 plates shared · {gamification.hubsServedThisWeek} hubs
              </p>
            </div>
          </div>

          {/* Care Points & Badges */}
          <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-medium text-[#1f1b16] flex items-center gap-2">
                <Medal className="w-4 h-4 text-[#7b7266]" weight="regular" />
                {t.community.careBadges}
              </h2>
              <span className="font-mono tabular-nums text-xs text-[#5e554a]">
                {gamification.carePointsToday}/{gamification.dailyPointsCap} pts today
              </span>
            </div>

            {gamification.carePointsFrozenReason && (
              <div className="rounded-lg bg-[#fef2f2] border border-[#dc2626]/20 p-3 text-xs text-[#7f1d1d] flex items-start gap-2">
                <WarningOctagon className="w-4 h-4 text-[#dc2626] shrink-0 mt-0.5" weight="regular" />
                <span>{gamification.carePointsFrozenReason}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {gamification.badges.map((badge) => (
                <div
                  key={badge.id}
                  className={`p-4 rounded-xl border text-xs ${
                    badge.earned
                      ? 'border-[#15693b]/25 bg-[#f7f4ee] text-[#1f1b16]'
                      : 'border-[#1f1b16]/10 bg-[#f7f4ee] text-[#5e554a]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-sm text-[#1f1b16]">{badge.name}</span>
                    {badge.earned && (
                      <CheckCircle className="w-4 h-4 text-[#15693b] shrink-0" weight="regular" />
                    )}
                  </div>
                  <p className="text-xs text-[#5e554a] mt-1">{badge.description}</p>
                  {badge.id === 'food-handling' && !badge.earned && (
                    <button
                      type="button"
                      onClick={onCompleteLesson}
                      className="pr-btn mt-3 h-9 px-3 rounded-[10px] bg-[#15693b] text-[#fdfbf7] text-xs font-medium"
                    >
                      Complete lesson
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right column: Volunteer Passport + Donor Statement + Handover Log */}
        <div className="md:col-span-5 space-y-6">
          <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-[#1f1b16] flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#7b7266]" weight="regular" />
                  {t.community.volunteerPassport}
                </p>
                <p className="font-mono tabular-nums text-2xl font-medium text-[#15693b] mt-1">
                  {gamification.verifiedHours} {t.community.verifiedHours}
                </p>
                <p className="text-xs text-[#5e554a] mt-1">{t.common.volunteerRecordedNote}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowCvLetter((v) => !v)}
                className="pr-btn h-11 px-4 rounded-[10px] bg-[#15693b] text-[#fdfbf7] text-xs font-medium hover:bg-[#115530]"
              >
                {showCvLetter ? 'Close' : t.community.downloadLetter}
              </button>
            </div>

            {showCvLetter && (
              <div className="rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-4 text-xs space-y-3">
                <div className="flex items-center justify-between border-b border-[#1f1b16]/10 pb-2">
                  <span className="inline-flex items-center gap-2 font-medium text-[#1f1b16]">
                    <PlateRelayLogo size={20} />
                    Verified Volunteer Hours
                  </span>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg bg-[#fdfbf7] border border-[#1f1b16]/15 text-xs font-medium text-[#1f1b16]"
                  >
                    <Printer className="w-4 h-4 text-[#7b7266]" weight="regular" /> Print
                  </button>
                </div>
                <p className="text-[#1f1b16] leading-relaxed">
                  <span className="font-medium">Aisha R.</span> completed{' '}
                  <span className="font-medium">
                    {gamification.verifiedHours} hub-confirmed hours
                  </span>{' '}
                  of food relay in Colombo 03 via Plate Relay.
                </p>
                <p className="text-xs text-[#5e554a]">
                  Volunteer-recorded hours for CV reference · Not a government certificate
                </p>
              </div>
            )}

            <div className="pt-3 border-t border-[#1f1b16]/10 flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-[#1f1b16] flex items-center gap-2">
                <Buildings className="w-4 h-4 text-[#7b7266]" weight="regular" />
                {t.community.donorStatement}
              </span>
              <button
                type="button"
                onClick={() => setShowDonorCsr((v) => !v)}
                className="pr-btn h-10 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#fdfbf7] text-xs font-medium text-[#1f1b16] hover:bg-[#efe9df]"
              >
                {showDonorCsr ? 'Close' : 'View'}
              </button>
            </div>

            {showDonorCsr && (
              <div className="rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-3 text-xs text-[#1f1b16] space-y-1">
                <p className="font-medium">Cinnamon Café — Monthly Summary</p>
                <p className="text-[#5e554a]">
                  124 confirmed portions shared inside the Safe-Until Clock across 11 posts
                </p>
              </div>
            )}
          </div>

          {/* Handover Log */}
          <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-[#1f1b16] flex items-center gap-2">
                <ClockCounterClockwise className="w-4 h-4 text-[#7b7266]" weight="regular" />
                Handover log
              </h2>
              <span className="text-xs text-[#5e554a] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#15693b]" weight="regular" />
                Time-stamped
              </span>
            </div>

            <ol className="space-y-3 border-l border-[#1f1b16]/15 pl-4 ml-1">
              {donation.handoverLog.map((entry) => (
                <li key={entry.id} className="text-xs relative">
                  <span className="absolute -left-5 top-1 w-2 h-2 rounded-full bg-[#15693b] ring-4 ring-[#fdfbf7]" />
                  <div className="flex items-center gap-2">
                    <span className="font-mono tabular-nums text-xs text-[#5e554a]">
                      {entry.timestamp}
                    </span>
                    <span className="font-medium text-[#1f1b16]">{entry.action}</span>
                  </div>
                  <p className="text-xs text-[#5e554a] mt-0.5">{entry.detail}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};
