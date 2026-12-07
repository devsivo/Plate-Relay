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
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          {t.community.heading}
        </h1>
        <p className="text-sm text-slate-600 mt-1">{t.common.noRankingsNote}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Left column: Weekly Mission + Care Points & Badges */}
        <div className="md:col-span-7 space-y-5">
          {/* Weekly Mission Progress Ring */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 flex items-center gap-5">
            <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  stroke="#e2e8f0"
                  strokeWidth="10"
                  fill="none"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  stroke="#047857"
                  strokeWidth="10"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-sm font-extrabold text-slate-900">
                  {gamification.neighbourhoodConfirmedPlates}/{gamification.neighbourhoodGoalPlates}
                </span>
                <span className="text-[10px] text-slate-500">plates</span>
              </div>
            </div>

            <div className="min-w-0 space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                {t.community.weeklyMission}
              </p>
              <p className="text-base font-extrabold text-slate-900">
                {gamification.neighbourhoodMissionTitle}
              </p>
              <p className="text-xs text-slate-600">
                Only plates confirmed inside the Safe-Until Clock count.
              </p>
              <p className="text-xs font-mono font-semibold text-slate-800 pt-1">
                {t.community.thisWeekLabel}: 212 plates shared · {gamification.hubsServedThisWeek} hubs
              </p>
            </div>
          </div>

          {/* Care Points & Badges */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Medal className="w-4 h-4 text-emerald-700" weight="bold" />
                {t.community.careBadges}
              </h2>
              <span className="font-mono text-xs font-bold text-emerald-800">
                {gamification.carePointsToday}/{gamification.dailyPointsCap} pts today
              </span>
            </div>

            {gamification.carePointsFrozenReason && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-950 flex items-start gap-2">
                <WarningOctagon className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" weight="bold" />
                <span>{gamification.carePointsFrozenReason}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              {gamification.badges.map((badge) => (
                <div
                  key={badge.id}
                  className={`p-3 rounded-xl border text-xs ${
                    badge.earned
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                      : 'border-slate-200 bg-slate-50 text-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold">{badge.name}</span>
                    {badge.earned && (
                      <CheckCircle className="w-4 h-4 text-emerald-700 shrink-0" weight="fill" />
                    )}
                  </div>
                  <p className="text-[11px] mt-1 opacity-80">{badge.description}</p>
                  {badge.id === 'food-handling' && !badge.earned && (
                    <button
                      type="button"
                      onClick={onCompleteLesson}
                      className="mt-2 px-2.5 py-1 rounded-lg bg-emerald-700 text-white text-[11px] font-bold"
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
        <div className="md:col-span-5 space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-emerald-700" weight="bold" />
                  {t.community.volunteerPassport}
                </p>
                <p className="font-mono text-lg font-extrabold text-emerald-800 mt-0.5">
                  {gamification.verifiedHours} {t.community.verifiedHours}
                </p>
                <p className="text-[11px] text-slate-500">{t.common.volunteerRecordedNote}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowCvLetter((v) => !v)}
                className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
              >
                {showCvLetter ? 'Close' : t.community.downloadLetter}
              </button>
            </div>

            {showCvLetter && (
              <div className="rounded-xl border border-slate-300 bg-slate-50 p-3.5 text-xs space-y-2">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="inline-flex items-center gap-2 font-bold text-slate-900">
                    <PlateRelayLogo size={20} />
                    Verified Volunteer Hours
                  </span>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-[11px] font-bold"
                  >
                    <Printer className="w-3.5 h-3.5" weight="bold" /> Print
                  </button>
                </div>
                <p className="text-slate-700 leading-relaxed">
                  <strong>Aisha R.</strong> completed{' '}
                  <strong>{gamification.verifiedHours} hub-confirmed hours</strong> of food relay in Colombo 03 via Plate Relay.
                </p>
                <p className="text-[11px] text-slate-500 italic">
                  Volunteer-recorded hours for CV reference; not a government certificate.
                </p>
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Buildings className="w-4 h-4 text-slate-600" weight="bold" />
                {t.community.donorStatement}
              </span>
              <button
                type="button"
                onClick={() => setShowDonorCsr((v) => !v)}
                className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 hover:bg-slate-50"
              >
                {showDonorCsr ? 'Close' : 'View'}
              </button>
            </div>

            {showDonorCsr && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 space-y-1">
                <p className="font-bold text-slate-900">Cinnamon Café — Monthly Summary</p>
                <p>124 confirmed portions shared inside the Safe-Until Clock across 11 posts.</p>
              </div>
            )}
          </div>

          {/* Handover Log */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <ClockCounterClockwise className="w-4 h-4 text-emerald-700" weight="bold" />
                Handover log
              </h2>
              <span className="text-[11px] text-slate-500 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" weight="bold" />
                Time-stamped
              </span>
            </div>

            <ol className="space-y-2.5 border-l-2 border-emerald-200 pl-3.5 ml-1">
              {donation.handoverLog.map((entry) => (
                <li key={entry.id} className="text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded">
                      {entry.timestamp}
                    </span>
                    <span className="font-bold text-slate-900">{entry.action}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">{entry.detail}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};
