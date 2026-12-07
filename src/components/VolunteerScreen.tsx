import React, { useState } from 'react';
import {
  MapPin,
  Clock,
  CheckSquare,
  Square,
  HandHeart,
  XCircle,
  CalendarCheck,
  ShieldWarning,
  ArrowRight,
  CaretDown,
  CaretUp,
} from '@phosphor-icons/react';
import type { RelayDonation, SurplusForecast, VolunteerCandidate } from '../types';
import type { TranslationPack } from '../data/translations';
import { ClockBanner } from './ClockBanner';

interface VolunteerScreenProps {
  t: TranslationPack;
  donation: RelayDonation;
  volunteers: VolunteerCandidate[];
  forecasts: SurplusForecast[];
  pledgedForecastIds: string[];
  onToggleChecklist: (key: keyof RelayDonation['pickupChecklist']) => void;
  onAcceptLeg: () => void;
  onDeclineLeg: () => void;
  onCompleteDropoff: () => void;
  onTogglePledge: (forecastId: string) => void;
  onGoToHub: () => void;
}

export const VolunteerScreen: React.FC<VolunteerScreenProps> = ({
  t,
  donation,
  volunteers,
  forecasts,
  pledgedForecastIds,
  onToggleChecklist,
  onAcceptLeg,
  onDeclineLeg,
  onCompleteDropoff,
  onTogglePledge,
  onGoToHub,
}) => {
  const [showMatchInfo, setShowMatchInfo] = useState(false);

  const assignedVolunteer = volunteers.find((v) => v.id === donation.assignedVolunteerId) || null;
  const allThreeChecked =
    donation.pickupChecklist.containerSealed &&
    donation.pickupChecklist.looksSmellsNormal &&
    donation.pickupChecklist.withinClock;

  const isBlocked = donation.stage === 'blocked_unsafe';
  const isEscalated = donation.stage === 'escalated_to_hub';
  const isOffered = donation.stage === 'offered_to_volunteer';
  const isPickedUp = donation.stage === 'picked_up';
  const isAtOrPastHub =
    donation.stage === 'arrived_at_hub' ||
    donation.stage === 'hub_rejected' ||
    donation.stage === 'ready_for_neighbour' ||
    donation.stage === 'collected';

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          {t.volunteer.heading}
        </h1>
        <p className="text-sm text-slate-600 mt-1">{t.volunteer.subhead}</p>
      </div>

      <ClockBanner
        clockState={donation.clockState}
        minutesRemaining={donation.minutesRemaining}
        safeUntilLabel={donation.safeUntilLabel}
        okLabel={t.common.safeUntil}
        compact
      />

      {isBlocked && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-rose-950 space-y-1">
          <p className="text-sm font-bold flex items-center gap-2">
            <ShieldWarning className="w-5 h-5 text-rose-700" weight="bold" />
            No active relay offer
          </p>
          <p className="text-xs text-rose-900">
            The current food post was stopped by safety rules before dispatch.
          </p>
        </div>
      )}

      {isEscalated && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-950 space-y-3">
          <p className="text-sm font-bold flex items-center gap-2">
            <ShieldWarning className="w-5 h-5 text-amber-700" weight="bold" />
            Escalated to Hub Steward
          </p>
          <p className="text-xs leading-relaxed">
            No nearby volunteer was available. No penalty was recorded, and{' '}
            <strong>{donation.hubName}</strong> has been notified.
          </p>
          <button
            type="button"
            onClick={onGoToHub}
            className="px-4 py-2.5 rounded-xl bg-amber-700 text-white text-xs font-bold hover:bg-amber-800"
          >
            Open Hub View →
          </button>
        </div>
      )}

      {!isBlocked && !isEscalated && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          {/* Primary Single Offer Card */}
          <div className="md:col-span-7 rounded-2xl border border-slate-200 bg-white overflow-hidden">
            {/* Minimalist Route Strip */}
            <div className="bg-slate-900 text-white p-5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-bold text-emerald-300">
                  {t.volunteer.legLabel} {donation.legNumber} of {donation.totalLegs}
                </span>
                {assignedVolunteer && (
                  <span className="text-xs text-slate-300">
                    For {assignedVolunteer.name} · {assignedVolunteer.vehicle}
                  </span>
                )}
              </div>

              <div className="mt-4 flex items-center gap-3">
                <div>
                  <span className="inline-flex w-8 h-8 rounded-full bg-emerald-500 text-slate-950 font-mono font-bold text-xs items-center justify-center">
                    D
                  </span>
                  <p className="text-xs font-semibold mt-1">{donation.donorName}</p>
                </div>
                <div className="flex-1 border-t-2 border-dashed border-emerald-400 relative">
                  <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[11px] font-mono bg-slate-800 px-2 py-0.5 rounded-full text-emerald-200 whitespace-nowrap">
                    {donation.legEtaMinutes} min · {donation.legDistanceKm} km
                  </span>
                </div>
                <div className="text-right">
                  <span className="inline-flex w-8 h-8 rounded-full bg-white text-slate-950 font-mono font-bold text-xs items-center justify-center">
                    H
                  </span>
                  <p className="text-xs font-semibold mt-1">{donation.hubName}</p>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-white/15 flex items-center justify-between text-xs">
                <span>
                  <strong className="font-mono text-sm">{donation.portionsPosted}</strong>{' '}
                  {t.common.portions} · {donation.title}
                </span>
                <span className="font-bold text-emerald-300 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" weight="bold" />
                  {t.volunteer.deliverBy} {donation.deliverByLabel}
                </span>
              </div>
            </div>

            {/* 3-Point Pickup Checklist & Actions */}
            <div className="p-5 space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-800">{t.volunteer.pickupChecklistTitle}</p>
                {(
                  [
                    { key: 'containerSealed', label: t.volunteer.checkSealed },
                    { key: 'looksSmellsNormal', label: t.volunteer.checkLooksNormal },
                    { key: 'withinClock', label: t.volunteer.checkWithinClock },
                  ] as const
                ).map((item) => {
                  const checked = donation.pickupChecklist[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      disabled={isAtOrPastHub}
                      onClick={() => onToggleChecklist(item.key)}
                      className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left text-xs font-semibold transition-colors ${
                        checked
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                          : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="w-5 h-5 text-emerald-700 shrink-0" weight="fill" />
                      ) : (
                        <Square className="w-5 h-5 text-slate-400 shrink-0" weight="regular" />
                      )}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {isOffered && (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={onAcceptLeg}
                      disabled={!allThreeChecked}
                      className={`py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                        allThreeChecked
                          ? 'bg-emerald-700 text-white hover:bg-emerald-800 active:scale-[0.98]'
                          : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <HandHeart className="w-4 h-4" weight="bold" />
                      <span>{t.volunteer.acceptBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onDeclineLeg}
                      className="py-3 px-4 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-bold hover:bg-slate-50 flex items-center justify-center gap-1.5 active:scale-[0.98]"
                    >
                      <XCircle className="w-4 h-4 text-slate-600" weight="bold" />
                      <span>{t.volunteer.notNowBtn}</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 text-center">
                    {!allThreeChecked
                      ? 'Tick all three safety checks to accept, or tap "Not now".'
                      : t.common.noPenaltyDecline}
                  </p>
                </div>
              )}

              {isPickedUp && (
                <div className="space-y-3">
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-950 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-emerald-700 shrink-0" weight="fill" />
                    <span>
                      In transit to <strong>{donation.hubName}</strong>. Location shared only during this leg.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onCompleteDropoff}
                    className="w-full py-3.5 px-4 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 flex items-center justify-center gap-1.5 active:scale-[0.98]"
                  >
                    <span>{t.volunteer.completeHandoverBtn}</span>
                    <ArrowRight className="w-4 h-4" weight="bold" />
                  </button>
                </div>
              )}

              {isAtOrPastHub && (
                <div className="space-y-2.5">
                  <p className="rounded-xl bg-slate-100 p-3 text-xs font-medium text-slate-700">
                    Delivered to {donation.hubName}. Care points and hours update on Hub confirmation.
                  </p>
                  <button
                    type="button"
                    onClick={onGoToHub}
                    className="w-full py-3 px-4 rounded-xl border border-emerald-700 bg-emerald-50 text-emerald-950 text-xs font-bold hover:bg-emerald-100"
                  >
                    Open Hub Check-in →
                  </button>
                </div>
              )}

              {/* Subtle optional match rule disclosure */}
              <div className="pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowMatchInfo((v) => !v)}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1"
                >
                  <span>Why this match?</span>
                  {showMatchInfo ? (
                    <CaretUp className="w-3.5 h-3.5" weight="bold" />
                  ) : (
                    <CaretDown className="w-3.5 h-3.5" weight="bold" />
                  )}
                </button>
                {showMatchInfo && (
                  <div className="mt-2.5 space-y-1.5">
                    {volunteers.map((v) => (
                      <div
                        key={v.id}
                        className="flex items-center justify-between text-[11px] px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200"
                      >
                        <span className="font-semibold text-slate-800">
                          {v.name} ({v.etaMinutes}m · {v.legsThisWeek} legs/wk)
                        </span>
                        <span className={v.eligible ? 'text-emerald-700 font-bold' : 'text-slate-500'}>
                          {v.eligible ? `${v.matchScore} pts` : v.ineligibleReason}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Upcoming Surplus Forecasts */}
          <div className="md:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <CalendarCheck className="w-4 h-4 text-emerald-700" weight="bold" />
                {t.volunteer.forecastTitle}
              </h2>
              <span className="text-[11px] text-slate-500">Likely times</span>
            </div>

            <div className="space-y-2.5">
              {forecasts.map((fc) => {
                const pledged = pledgedForecastIds.includes(fc.id);
                return (
                  <div
                    key={fc.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900">{fc.donorName}</p>
                      <p className="text-xs text-slate-600 mt-0.5">{fc.typicalWindow}</p>
                      <p className="text-[11px] text-emerald-800 font-semibold mt-0.5">
                        {fc.likelyPortions} · {fc.typicalItem}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onTogglePledge(fc.id)}
                      className={`shrink-0 px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                        pledged
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {pledged ? 'Pledged ✓' : 'Pledge'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
