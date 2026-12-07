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
        <h1 className="text-3xl font-medium tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">
          {t.volunteer.heading}
        </h1>
        <p className="text-sm text-[#5e554a] mt-2">{t.volunteer.subhead}</p>
      </div>

      <ClockBanner
        clockState={donation.clockState}
        minutesRemaining={donation.minutesRemaining}
        safeUntilLabel={donation.safeUntilLabel}
        okLabel={t.common.safeUntil}
        compact
      />

      {isBlocked && (
        <div className="rounded-2xl border border-[#dc2626]/20 bg-[#fef2f2] p-6 text-[#7f1d1d] space-y-1">
          <p className="text-sm font-medium flex items-center gap-2">
            <ShieldWarning className="w-4 h-4 text-[#dc2626]" weight="regular" />
            No active relay offer
          </p>
          <p className="text-sm">
            The current food post was stopped by safety rules before dispatch
          </p>
        </div>
      )}

      {isEscalated && (
        <div className="rounded-2xl border border-[#b45309]/20 bg-[#fffbeb] p-6 text-[#78350f] space-y-3">
          <p className="text-sm font-medium flex items-center gap-2">
            <ShieldWarning className="w-4 h-4 text-[#b45309]" weight="regular" />
            Escalated to Hub Steward
          </p>
          <p className="text-sm leading-relaxed">
            No nearby volunteer was available. No penalty was recorded, and{' '}
            <span className="font-medium">{donation.hubName}</span> has been notified.
          </p>
          <button
            type="button"
            onClick={onGoToHub}
            className="pr-btn h-11 px-4 rounded-[10px] bg-[#a14d0a] text-[#fdfbf7] text-sm font-medium hover:bg-[#853e08]"
          >
            Open Hub view →
          </button>
        </div>
      )}

      {!isBlocked && !isEscalated && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Primary Single Offer Card */}
          <div className="md:col-span-7 rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] overflow-hidden">
            {/* Warm Dark Relay Route Moment */}
            <div className="bg-[#1c1a18] text-[#efe9de] p-6">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-medium text-[#4cc38a]">
                  {t.volunteer.legLabel} {donation.legNumber} of {donation.totalLegs}
                </span>
                {assignedVolunteer && (
                  <span className="text-[#aaa398]">
                    {assignedVolunteer.name} · {assignedVolunteer.vehicle}
                  </span>
                )}
              </div>

              {/* Signature Relay Leg Line */}
              <div className="mt-5 flex items-center gap-3">
                <div>
                  <span className="inline-flex w-8 h-8 rounded-full bg-[#15693b] text-[#fdfbf7] font-mono font-medium text-xs items-center justify-center">
                    D
                  </span>
                  <p className="text-xs font-medium mt-1.5 text-[#efe9de]">
                    {donation.donorName}
                  </p>
                </div>
                <div className="flex-1 border-t border-dashed border-[#efe9de]/30 relative">
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-xs font-mono tabular-nums font-normal bg-[#262421] border border-[#efe9de]/15 text-[#efe9de] px-2.5 py-0.5 rounded-md whitespace-nowrap">
                    {donation.legEtaMinutes} min · {donation.legDistanceKm} km
                  </span>
                </div>
                <div className="text-right">
                  <span className="inline-flex w-8 h-8 rounded-full bg-[#efe9de] text-[#1c1a18] font-mono font-medium text-xs items-center justify-center">
                    H
                  </span>
                  <p className="text-xs font-medium mt-1.5 text-[#efe9de]">
                    {donation.hubName}
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-[#efe9de]/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span>
                  <span className="font-mono tabular-nums font-medium text-[#efe9de]">
                    {donation.portionsPosted}
                  </span>{' '}
                  {t.common.portions} · {donation.title}
                </span>
                <span className="font-medium text-[#4cc38a] flex items-center gap-1.5">
                  <Clock className="w-4 h-4" weight="regular" />
                  {t.volunteer.deliverBy} {donation.deliverByLabel}
                </span>
              </div>
            </div>

            {/* 3-Point Pickup Checklist & Actions */}
            <div className="p-6 space-y-5">
              <div className="space-y-2">
                <p className="text-sm font-medium text-[#1f1b16]">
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
                      className={`h-12 w-full flex items-center gap-3 px-4 rounded-[10px] border text-left text-sm font-normal transition-colors ${
                        checked
                          ? 'border-[#15693b]/35 bg-[#15693b]/5 text-[#1f1b16]'
                          : 'border-[#1f1b16]/10 bg-[#f7f4ee] text-[#1f1b16] hover:bg-[#efe9df]'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="w-4 h-4 text-[#15693b] shrink-0" weight="regular" />
                      ) : (
                        <Square className="w-4 h-4 text-[#7b7266] shrink-0" weight="regular" />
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
                      className={`pr-btn h-12 px-4 rounded-[10px] text-sm font-medium flex items-center justify-center gap-2 ${
                        allThreeChecked
                          ? 'bg-[#15693b] text-[#fdfbf7] hover:bg-[#115530]'
                          : 'bg-[#efe9df] text-[#7b7266] cursor-not-allowed'
                      }`}
                    >
                      <HandHeart className="w-4 h-4" weight="regular" />
                      <span>{t.volunteer.acceptBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onDeclineLeg}
                      className="pr-btn h-12 px-4 rounded-[10px] border border-[#1f1b16]/15 bg-[#fdfbf7] text-[#1f1b16] text-sm font-medium hover:bg-[#efe9df] flex items-center justify-center gap-2"
                    >
                      <XCircle className="w-4 h-4 text-[#7b7266]" weight="regular" />
                      <span>{t.volunteer.notNowBtn}</span>
                    </button>
                  </div>
                  <p className="text-xs text-[#5e554a] text-center">
                    {!allThreeChecked
                      ? 'Tick all three safety checks to accept, or tap Not now'
                      : t.common.noPenaltyDecline}
                  </p>
                </div>
              )}

              {isPickedUp && (
                <div className="space-y-3">
                  <div className="rounded-lg bg-[#efe9df] border border-[#1f1b16]/10 p-3 text-sm text-[#1f1b16] flex items-center gap-2.5">
                    <MapPin className="w-4 h-4 text-[#15693b] shrink-0" weight="regular" />
                    <span>
                      In transit to <span className="font-medium">{donation.hubName}</span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onCompleteDropoff}
                    className="pr-btn w-full h-12 px-4 rounded-[10px] bg-[#15693b] text-[#fdfbf7] text-sm font-medium hover:bg-[#115530] flex items-center justify-center gap-2"
                  >
                    <span>{t.volunteer.completeHandoverBtn}</span>
                    <ArrowRight className="w-4 h-4" weight="regular" />
                  </button>
                </div>
              )}

              {isAtOrPastHub && (
                <div className="space-y-3">
                  <p className="rounded-lg bg-[#efe9df] p-3 text-sm text-[#1f1b16]">
                    Delivered to {donation.hubName} — points and hours update on Hub confirmation
                  </p>
                  <button
                    type="button"
                    onClick={onGoToHub}
                    className="pr-btn w-full h-11 px-4 rounded-[10px] border border-[#15693b]/25 bg-[#15693b]/10 text-[#15693b] text-sm font-medium hover:bg-[#15693b]/15"
                  >
                    Open Hub check-in →
                  </button>
                </div>
              )}

              <div className="pt-3 border-t border-[#1f1b16]/10">
                <button
                  type="button"
                  onClick={() => setShowMatchInfo((v) => !v)}
                  className="text-xs font-medium text-[#5e554a] hover:text-[#1f1b16] flex items-center gap-1.5 transition-colors"
                >
                  <span>Why this match</span>
                  {showMatchInfo ? (
                    <CaretUp className="w-4 h-4" weight="regular" />
                  ) : (
                    <CaretDown className="w-4 h-4" weight="regular" />
                  )}
                </button>
                {showMatchInfo && (
                  <div className="mt-3 space-y-2">
                    {volunteers.map((v) => (
                      <div
                        key={v.id}
                        className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-[#f7f4ee] border border-[#1f1b16]/10"
                      >
                        <span className="font-medium text-[#1f1b16]">
                          {v.name} ({v.etaMinutes}m · {v.legsThisWeek} legs/wk)
                        </span>
                        <span className={`font-mono tabular-nums ${v.eligible ? 'text-[#15693b] font-medium' : 'text-[#7b7266]'}`}>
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
          <div className="md:col-span-5 rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-medium text-[#1f1b16] flex items-center gap-2">
                <CalendarCheck className="w-4 h-4 text-[#7b7266]" weight="regular" />
                {t.volunteer.forecastTitle}
              </h2>
              <span className="font-mono text-xs text-[#7b7266]">Likely times</span>
            </div>

            <div className="space-y-3">
              {forecasts.map((fc) => {
                const pledged = pledgedForecastIds.includes(fc.id);
                return (
                  <div
                    key={fc.id}
                    className="pr-card-interactive p-4 rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#1f1b16]">{fc.donorName}</p>
                      <p className="text-xs text-[#5e554a] mt-1">{fc.typicalWindow}</p>
                      <p className="text-xs text-[#15693b] font-medium mt-1">
                        {fc.likelyPortions} · {fc.typicalItem}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onTogglePledge(fc.id)}
                      className={`pr-btn shrink-0 h-11 px-4 rounded-[10px] text-xs font-medium border ${
                        pledged
                          ? 'bg-[#15693b] text-[#fdfbf7] border-[#15693b]'
                          : 'bg-[#fdfbf7] text-[#1f1b16] border-[#1f1b16]/15 hover:bg-[#efe9df]'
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
