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
        <h1 className="text-[26px] sm:text-[30px] font-semibold tracking-[-0.025em] leading-[1.15] text-[#141816]">
          {t.community.heading}
        </h1>
        <p className="text-[15px] text-[#4b5550] mt-1.5">{t.common.noRankingsNote}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left column: Weekly Mission + Care Points & Badges */}
        <div className="md:col-span-7 space-y-6">
          {/* Weekly Mission Progress Ring */}
          <div className="rounded-[20px] border border-black/10 bg-white p-6 flex items-center gap-6">
            <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  stroke="#e9eae6"
                  strokeWidth="9"
                  fill="none"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  stroke="#0f7d45"
                  strokeWidth="9"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono tabular-nums text-[15px] font-bold text-[#141816]">
                  {gamification.neighbourhoodConfirmedPlates}/{gamification.neighbourhoodGoalPlates}
                </span>
                <span className="text-[11px] text-[#4b5550]">plates</span>
              </div>
            </div>

            <div className="min-w-0 space-y-1.5">
              <span className="inline-block text-[13px] font-semibold text-[#0f7d45]">
                {t.community.weeklyMission}
              </span>
              <p className="text-[18px] font-semibold text-[#141816] leading-snug">
                {gamification.neighbourhoodMissionTitle}
              </p>
              <p className="text-[14px] text-[#4b5550]">
                Only plates confirmed inside the Safe-Until Clock count.
              </p>
              <p className="text-[13px] font-mono tabular-nums font-medium text-[#141816] pt-1">
                {t.community.thisWeekLabel}: 212 plates shared · {gamification.hubsServedThisWeek} hubs
              </p>
            </div>
          </div>

          {/* Care Points & Badges */}
          <div className="rounded-[20px] border border-black/10 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[17px] font-semibold text-[#141816] flex items-center gap-2">
                <Medal className="w-5 h-5 text-[#0f7d45]" weight="fill" />
                {t.community.careBadges}
              </h2>
              <span className="font-mono tabular-nums text-[13px] font-semibold px-3 py-1 rounded-full bg-[#e6f4ec] text-[#0f7d45]">
                {gamification.carePointsToday}/{gamification.dailyPointsCap} pts today
              </span>
            </div>

            {gamification.carePointsFrozenReason && (
              <div className="rounded-xl bg-[#fef2f2] border border-[#fecaca] p-3.5 text-[13px] text-[#7f1d1d] flex items-start gap-2">
                <WarningOctagon className="w-4 h-4 text-[#b91c1c] shrink-0 mt-0.5" weight="fill" />
                <span>{gamification.carePointsFrozenReason}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {gamification.badges.map((badge) => (
                <div
                  key={badge.id}
                  className={`p-4 rounded-xl border text-[13px] ${
                    badge.earned
                      ? 'border-[#0f7d45]/25 bg-[#f4faf6] text-[#141816]'
                      : 'border-black/10 bg-[#fafaf8] text-[#4b5550]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-semibold text-[14px]">{badge.name}</span>
                    {badge.earned && (
                      <CheckCircle className="w-4 h-4 text-[#0f7d45] shrink-0" weight="fill" />
                    )}
                  </div>
                  <p className="text-[13px] text-[#4b5550] mt-1">{badge.description}</p>
                  {badge.id === 'food-handling' && !badge.earned && (
                    <button
                      type="button"
                      onClick={onCompleteLesson}
                      className="pr-btn mt-2.5 min-h-[38px] px-3 rounded-lg bg-[#0f7d45] text-white text-[13px] font-medium"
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
          <div className="rounded-[20px] border border-black/10 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[14px] font-semibold text-[#141816] flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-[#0f7d45]" weight="fill" />
                  {t.community.volunteerPassport}
                </p>
                <p className="font-mono tabular-nums text-[22px] font-bold text-[#0f7d45] mt-0.5">
                  {gamification.verifiedHours} {t.community.verifiedHours}
                </p>
                <p className="text-[13px] text-[#4b5550]">{t.common.volunteerRecordedNote}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowCvLetter((v) => !v)}
                className="pr-btn min-h-[44px] px-4 rounded-xl bg-[#0f7d45] text-white text-[13px] font-semibold hover:bg-[#0c6638]"
              >
                {showCvLetter ? 'Close' : t.community.downloadLetter}
              </button>
            </div>

            {showCvLetter && (
              <div className="rounded-xl border border-black/15 bg-[#fafaf8] p-4 text-[13px] space-y-2.5">
                <div className="flex items-center justify-between border-b border-black/10 pb-2.5">
                  <span className="inline-flex items-center gap-2 font-semibold text-[#141816]">
                    <PlateRelayLogo size={20} />
                    Verified Volunteer Hours
                  </span>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="min-h-[36px] inline-flex items-center gap-1 px-3 rounded-lg bg-white border border-black/15 text-[12px] font-medium"
                  >
                    <Printer className="w-3.5 h-3.5" weight="bold" /> Print
                  </button>
                </div>
                <p className="text-[#141816] leading-relaxed">
                  <strong>Aisha R.</strong> completed{' '}
                  <strong>{gamification.verifiedHours} hub-confirmed hours</strong> of food relay in Colombo 03 via Plate Relay.
                </p>
                <p className="text-[12px] text-[#4b5550] italic">
                  Volunteer-recorded hours for CV reference; not a government certificate.
                </p>
              </div>
            )}

            <div className="pt-3 border-t border-black/10 flex items-center justify-between gap-2">
              <span className="text-[14px] font-medium text-[#141816] flex items-center gap-2">
                <Buildings className="w-4 h-4 text-[#4b5550]" weight="bold" />
                {t.community.donorStatement}
              </span>
              <button
                type="button"
                onClick={() => setShowDonorCsr((v) => !v)}
                className="pr-btn min-h-[40px] px-3.5 rounded-xl border border-black/15 bg-white text-[13px] font-medium text-[#141816] hover:bg-[#f4f4f1]"
              >
                {showDonorCsr ? 'Close' : 'View'}
              </button>
            </div>

            {showDonorCsr && (
              <div className="rounded-xl border border-black/10 bg-[#fafaf8] p-3.5 text-[13px] text-[#141816] space-y-1">
                <p className="font-semibold">Cinnamon Café — Monthly Summary</p>
                <p className="text-[#4b5550]">
                  124 confirmed portions shared inside the Safe-Until Clock across 11 posts.
                </p>
              </div>
            )}
          </div>

          {/* Handover Log */}
          <div className="rounded-[20px] border border-black/10 bg-white p-6 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#141816] flex items-center gap-2">
                <ClockCounterClockwise className="w-4 h-4 text-[#0f7d45]" weight="bold" />
                Handover log
              </h2>
              <span className="text-[12px] text-[#0f7d45] font-medium flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" weight="fill" />
                Time-stamped
              </span>
            </div>

            <ol className="space-y-3 border-l-2 border-[#0f7d45]/25 pl-4 ml-1.5">
              {donation.handoverLog.map((entry) => (
                <li key={entry.id} className="text-[13px] relative">
                  <span className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-[#0f7d45] ring-2 ring-white" />
                  <div className="flex items-center gap-2">
                    <span className="font-mono tabular-nums text-[11px] font-semibold text-[#0f7d45] bg-[#e6f4ec] px-2 py-0.5 rounded">
                      {entry.timestamp}
                    </span>
                    <span className="font-semibold text-[#141816]">{entry.action}</span>
                  </div>
                  <p className="text-[13px] text-[#4b5550] mt-0.5">{entry.detail}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};
