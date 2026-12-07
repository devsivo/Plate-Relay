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
    <div className="space-y-6">
      <div>
        <h1 className="text-[26px] sm:text-[30px] font-semibold tracking-[-0.025em] leading-[1.15] text-[#141816]">
          {t.volunteer.heading}
        </h1>
        <p className="text-[15px] text-[#4b5550] mt-1.5">{t.volunteer.subhead}</p>
      </div>

      <ClockBanner
        clockState={donation.clockState}
        minutesRemaining={donation.minutesRemaining}
        safeUntilLabel={donation.safeUntilLabel}
        okLabel={t.common.safeUntil}
        compact
      />

      {isBlocked && (
        <div className="rounded-[20px] border border-[#fecaca] bg-[#fef2f2] p-6 text-[#7f1d1d] space-y-1">
          <p className="text-[15px] font-semibold flex items-center gap-2">
            <ShieldWarning className="w-5 h-5 text-[#b91c1c]" weight="bold" />
            No active relay offer
          </p>
          <p className="text-[14px]">
            The current food post was stopped by safety rules before dispatch.
          </p>
        </div>
      )}

      {isEscalated && (
        <div className="rounded-[20px] border border-[#fde68a] bg-[#fffbeb] p-6 text-[#78350f] space-y-3">
          <p className="text-[15px] font-semibold flex items-center gap-2">
            <ShieldWarning className="w-5 h-5 text-[#b45309]" weight="bold" />
            Escalated to Hub Steward
          </p>
          <p className="text-[14px] leading-relaxed">
            No nearby volunteer was available. No penalty was recorded, and{' '}
            <strong>{donation.hubName}</strong> has been notified.
          </p>
          <button
            type="button"
            onClick={onGoToHub}
            className="pr-btn min-h-[44px] px-4 rounded-xl bg-[#b45309] text-white text-[14px] font-medium hover:bg-[#92400e]"
          >
            Open Hub view →
          </button>
        </div>
      )}

      {!isBlocked && !isEscalated && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Primary Single Offer Card */}
          <div className="md:col-span-7 rounded-[20px] border border-black/10 bg-white overflow-hidden">
            {/* High-Contrast Charcoal Route Panel (cards.md dark surface with 1px inner top edge) */}
            <div className="bg-[#141816] text-white p-6 border-t border-white/10">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-mono font-semibold text-[#4ade80]">
                  {t.volunteer.legLabel} {donation.legNumber} of {donation.totalLegs}
                </span>
                {assignedVolunteer && (
                  <span className="text-white/75">
                    {assignedVolunteer.name} · {assignedVolunteer.vehicle}
                  </span>
                )}
              </div>

              <div className="mt-5 flex items-center gap-3">
                <div>
                  <span className="inline-flex w-9 h-9 rounded-full bg-[#0f7d45] text-white font-mono font-bold text-xs items-center justify-center">
                    D
                  </span>
                  <p className="text-[13px] font-medium mt-1.5 text-white/90">
                    {donation.donorName}
                  </p>
                </div>
                <div className="flex-1 border-t border-dashed border-white/30 relative">
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 text-[12px] font-mono tabular-nums font-medium bg-[#222825] border border-white/15 text-white px-2.5 py-0.5 rounded-full whitespace-nowrap">
                    {donation.legEtaMinutes} min · {donation.legDistanceKm} km
                  </span>
                </div>
                <div className="text-right">
                  <span className="inline-flex w-9 h-9 rounded-full bg-white text-[#141816] font-mono font-bold text-xs items-center justify-center">
                    H
                  </span>
                  <p className="text-[13px] font-medium mt-1.5 text-white/90">
                    {donation.hubName}
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-3.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[13px]">
                <span>
                  <strong className="font-mono tabular-nums text-white">
                    {donation.portionsPosted}
                  </strong>{' '}
                  {t.common.portions} · {donation.title}
                </span>
                <span className="font-medium text-[#4ade80] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" weight="bold" />
                  {t.volunteer.deliverBy} {donation.deliverByLabel}
                </span>
              </div>
            </div>

            {/* 3-Point Pickup Checklist & Actions */}
            <div className="p-6 space-y-5">
              <div className="space-y-2.5">
                <p className="text-[14px] font-semibold text-[#141816]">
                  {t.volunteer.pickupChecklistTitle}
                </p>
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
                      className={`min-h-[48px] w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-left text-[14px] font-medium transition-colors ${
                        checked
                          ? 'border-[#0f7d45]/40 bg-[#f4faf6] text-[#141816]'
                          : 'border-black/10 bg-[#fafaf8] text-[#141816] hover:bg-[#f4f4f1]'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="w-5 h-5 text-[#0f7d45] shrink-0" weight="fill" />
                      ) : (
                        <Square className="w-5 h-5 text-[#4b5550] shrink-0" weight="regular" />
                      )}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {isOffered && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={onAcceptLeg}
                      disabled={!allThreeChecked}
                      className={`pr-btn min-h-[48px] px-4 rounded-xl text-[14px] font-semibold flex items-center justify-center gap-2 ${
                        allThreeChecked
                          ? 'bg-[#0f7d45] text-white hover:bg-[#0c6638]'
                          : 'bg-black/10 text-[#4b5550] cursor-not-allowed'
                      }`}
                    >
                      <HandHeart className="w-4 h-4" weight="bold" />
                      <span>{t.volunteer.acceptBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onDeclineLeg}
                      className="pr-btn min-h-[48px] px-4 rounded-xl border border-black/15 bg-white text-[#141816] text-[14px] font-medium hover:bg-[#f4f4f1] flex items-center justify-center gap-2"
                    >
                      <XCircle className="w-4 h-4 text-[#4b5550]" weight="bold" />
                      <span>{t.volunteer.notNowBtn}</span>
                    </button>
                  </div>
                  <p className="text-[13px] text-[#4b5550] text-center">
                    {!allThreeChecked
                      ? 'Tick all three safety checks to accept, or tap "Not now".'
                      : t.common.noPenaltyDecline}
                  </p>
                </div>
              )}

              {isPickedUp && (
                <div className="space-y-3">
                  <div className="rounded-xl bg-[#f4faf6] border border-[#0f7d45]/25 p-3.5 text-[14px] text-[#141816] flex items-center gap-2.5">
                    <MapPin className="w-4 h-4 text-[#0f7d45] shrink-0" weight="fill" />
                    <span>
                      In transit to <strong>{donation.hubName}</strong>. Location shared only during this leg.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onCompleteDropoff}
                    className="pr-btn w-full min-h-[48px] px-4 rounded-xl bg-[#0f7d45] text-white text-[15px] font-semibold hover:bg-[#0c6638] flex items-center justify-center gap-2"
                  >
                    <span>{t.volunteer.completeHandoverBtn}</span>
                    <ArrowRight className="w-4 h-4" weight="bold" />
                  </button>
                </div>
              )}

              {isAtOrPastHub && (
                <div className="space-y-3">
                  <p className="rounded-xl bg-[#f4f4f1] p-3.5 text-[14px] font-medium text-[#141816]">
                    Delivered to {donation.hubName}. Care points and hours update on Hub confirmation.
                  </p>
                  <button
                    type="button"
                    onClick={onGoToHub}
                    className="pr-btn w-full min-h-[44px] px-4 rounded-xl border border-[#0f7d45]/30 bg-[#e6f4ec] text-[#0f7d45] text-[14px] font-semibold hover:bg-[#d8eee1]"
                  >
                    Open Hub check-in →
                  </button>
                </div>
              )}

              <div className="pt-3 border-t border-black/10">
                <button
                  type="button"
                  onClick={() => setShowMatchInfo((v) => !v)}
                  className="text-[13px] font-medium text-[#4b5550] hover:text-[#141816] flex items-center gap-1.5"
                >
                  <span>Why this match?</span>
                  {showMatchInfo ? (
                    <CaretUp className="w-3.5 h-3.5" weight="bold" />
                  ) : (
                    <CaretDown className="w-3.5 h-3.5" weight="bold" />
                  )}
                </button>
                {showMatchInfo && (
                  <div className="mt-3 space-y-2">
                    {volunteers.map((v) => (
                      <div
                        key={v.id}
                        className="flex items-center justify-between text-[13px] px-3 py-2 rounded-lg bg-[#f4f4f1]"
                      >
                        <span className="font-medium text-[#141816]">
                          {v.name} ({v.etaMinutes}m · {v.legsThisWeek} legs/wk)
                        </span>
                        <span className={v.eligible ? 'text-[#0f7d45] font-semibold' : 'text-[#4b5550]'}>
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
          <div className="md:col-span-5 rounded-[20px] border border-black/10 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold text-[#141816] flex items-center gap-2">
                <CalendarCheck className="w-4 h-4 text-[#0f7d45]" weight="bold" />
                {t.volunteer.forecastTitle}
              </h2>
              <span className="text-[12px] text-[#4b5550]">Likely times</span>
            </div>

            <div className="space-y-3">
              {forecasts.map((fc) => {
                const pledged = pledgedForecastIds.includes(fc.id);
                return (
                  <div
                    key={fc.id}
                    className="pr-card-interactive p-4 rounded-xl border border-black/10 bg-[#fafaf8] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-[#141816]">{fc.donorName}</p>
                      <p className="text-[13px] text-[#4b5550] mt-0.5">{fc.typicalWindow}</p>
                      <p className="text-[13px] text-[#0f7d45] font-medium mt-0.5">
                        {fc.likelyPortions} · {fc.typicalItem}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onTogglePledge(fc.id)}
                      className={`pr-btn shrink-0 min-h-[44px] px-4 rounded-xl text-[13px] font-semibold border ${
                        pledged
                          ? 'bg-[#0f7d45] text-white border-[#0f7d45]'
                          : 'bg-white text-[#141816] border-black/15 hover:bg-[#f4f4f1]'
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
