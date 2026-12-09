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
  Plus,
  UserPlus,
  BellRinging,
} from '@phosphor-icons/react';
import type { FoodQualityAnalysis, RelayDonation, SurplusForecast, VolunteerCandidate } from '../types';
import type { TranslationPack } from '../data/translations';
import { ClockBanner } from './ClockBanner';
import { LiveTrackerCard } from './LiveTrackerCard';
import { AiChecklistVerifier } from './AiChecklistVerifier';

interface VolunteerScreenProps {
  t: TranslationPack;
  donation: RelayDonation | null;
  volunteers: VolunteerCandidate[];
  forecasts: SurplusForecast[];
  pledgedForecastIds: string[];
  gpsError?: string | null;
  onToggleChecklist: (key: keyof RelayDonation['pickupChecklist']) => void;
  onVerifyPickupWithAi: (result: {
    photoDataUrl: string;
    analysis: FoodQualityAnalysis;
    sealedOk: boolean;
    looksOk: boolean;
    withinClockOk: boolean;
  }) => void;
  onAcceptLeg: () => void;
  onDeclineLeg: () => void;
  onCompleteDropoff: () => void;
  onMarkMessageRead: (messageId: string) => void;
  onToggleRealGps: () => void;
  onTogglePledge: (forecastId: string) => void;
  onAddForecast: (forecast: Omit<SurplusForecast, 'id' | 'pledgedVolunteers'>) => void;
  onAddVolunteer: (vol: {
    name: string;
    vehicle: VolunteerCandidate['vehicle'];
    etaMinutes: number;
    hasFoodHandlingBadge: boolean;
  }) => void;
  onGoToDonor: () => void;
  onGoToHub: () => void;
  onStartDemo: () => void;
}

export const VolunteerScreen: React.FC<VolunteerScreenProps> = ({
  t,
  donation,
  volunteers,
  forecasts,
  pledgedForecastIds,
  gpsError,
  onToggleChecklist,
  onVerifyPickupWithAi,
  onAcceptLeg,
  onDeclineLeg,
  onCompleteDropoff,
  onMarkMessageRead,
  onToggleRealGps,
  onTogglePledge,
  onAddForecast,
  onAddVolunteer,
  onGoToDonor,
  onGoToHub,
  onStartDemo,
}) => {
  const [showMatchInfo, setShowMatchInfo] = useState(false);
  const [showAddVol, setShowAddVol] = useState(false);
  const [volName, setVolName] = useState('');
  const [volVehicle, setVolVehicle] = useState<VolunteerCandidate['vehicle']>('Scooter');
  const [volEta, setVolEta] = useState(10);
  const [volBadge, setVolBadge] = useState(true);

  const [showAddForecast, setShowAddForecast] = useState(false);
  const [fcDonor, setFcDonor] = useState('');
  const [fcWindow, setFcWindow] = useState('');
  const [fcItem, setFcItem] = useState('');

  const handleCreateVolunteer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!volName.trim()) return;
    onAddVolunteer({
      name: volName.trim(),
      vehicle: volVehicle,
      etaMinutes: volEta,
      hasFoodHandlingBadge: volBadge,
    });
    setVolName('');
    setShowAddVol(false);
  };

  const handleCreateForecast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fcDonor.trim() || !fcWindow.trim() || !fcItem.trim()) return;
    onAddForecast({
      donorName: fcDonor.trim(),
      area: 'Local area',
      typicalWindow: fcWindow.trim(),
      typicalItem: fcItem.trim(),
      likelyPortions: 'Likely 10–15 portions',
      basisNote: 'Donor-scheduled recurring window',
    });
    setFcDonor('');
    setFcWindow('');
    setFcItem('');
    setShowAddForecast(false);
  };

  if (!donation) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-medium tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">
            {t.volunteer.heading}
          </h1>
          <p className="text-sm text-[#5e554a] mt-2">{t.volunteer.subhead}</p>
        </div>

        <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-8 text-center space-y-4">
          <p className="text-base font-medium text-[#1f1b16]">No active surplus batch yet</p>
          <p className="text-sm text-[#5e554a] max-w-md mx-auto">
            Post a real batch from the Donor tab to match the nearest eligible volunteer, or load an interactive demo scenario.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onGoToDonor}
              className="pr-btn h-11 px-5 rounded-[10px] bg-[#15693b] text-[#fdfbf7] text-sm font-medium hover:bg-[#115530]"
            >
              Post surplus food
            </button>
            <button
              type="button"
              onClick={onStartDemo}
              className="pr-btn h-11 px-5 rounded-[10px] border border-[#1f1b16]/15 bg-[#fdfbf7] text-[#1f1b16] text-sm font-medium hover:bg-[#efe9df]"
            >
              Load Demo
            </button>
          </div>
        </div>
      </div>
    );
  }

  const assignedVolunteer = volunteers.find((v) => v.id === donation.assignedVolunteerId) || null;
  const allThreeChecked =
    donation.pickupChecklist.containerSealed &&
    donation.pickupChecklist.looksSmellsNormal &&
    donation.pickupChecklist.withinClock;

  const isExpired = donation.clockState === 'RED';
  const isSearching = donation.stage === 'searching_matches';
  const isBlocked = donation.stage === 'blocked_unsafe';
  const isEscalated = donation.stage === 'escalated_to_hub';
  const isOffered = donation.stage === 'offered_to_volunteer';
  const isPickedUp = donation.stage === 'picked_up';
  const isAtOrPastHub =
    donation.stage === 'arrived_at_hub' ||
    donation.stage === 'hub_rejected' ||
    donation.stage === 'ready_for_neighbour' ||
    donation.stage === 'collected';

  const volunteerMessages = donation.volunteerMessages || [];
  const latestMessage = volunteerMessages[volunteerMessages.length - 1] || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-medium tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">
            {t.volunteer.heading}
          </h1>
          <p className="text-sm text-[#5e554a] mt-2">{t.volunteer.subhead}</p>
        </div>

        <button
          type="button"
          aria-expanded={showAddVol}
          onClick={() => setShowAddVol((v) => !v)}
          className="pr-btn h-11 inline-flex items-center gap-2 px-3.5 rounded-[10px] border border-[#1f1b16]/10 bg-[#fdfbf7] text-xs font-medium text-[#1f1b16] hover:bg-[#efe9df]"
        >
          <UserPlus className="w-4 h-4 text-[#5c5347]" weight="regular" aria-hidden="true" />
          <span>Add volunteer</span>
        </button>
      </div>

      {showAddVol && (
        <form
          onSubmit={handleCreateVolunteer}
          className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
        >
          <div className="sm:col-span-2">
            <label htmlFor="add-vol-name" className="block text-xs font-medium text-[#5e554a] mb-1">Volunteer name</label>
            <input
              id="add-vol-name"
              type="text"
              value={volName}
              onChange={(e) => setVolName(e.target.value)}
              placeholder="e.g. Dilshan K."
              className="w-full h-11 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-sm"
            />
          </div>
          <div>
            <label htmlFor="add-vol-vehicle" className="block text-xs font-medium text-[#5e554a] mb-1">Vehicle</label>
            <select
              id="add-vol-vehicle"
              value={volVehicle}
              onChange={(e) => setVolVehicle(e.target.value as VolunteerCandidate['vehicle'])}
              className="w-full h-11 px-2.5 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-sm"
            >
              <option value="Scooter">Scooter</option>
              <option value="Bicycle">Bicycle</option>
              <option value="Car">Car</option>
              <option value="Walking">Walking</option>
            </select>
          </div>
          <div>
            <label htmlFor="add-vol-eta" className="block text-xs font-medium text-[#5e554a] mb-1">ETA (min)</label>
            <input
              id="add-vol-eta"
              type="number"
              min={1}
              max={45}
              value={volEta}
              onChange={(e) => setVolEta(Number(e.target.value))}
              className="w-full h-11 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-sm font-mono"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs text-[#1f1b16] min-h-[44px]">
              <input
                type="checkbox"
                checked={volBadge}
                onChange={(e) => setVolBadge(e.target.checked)}
                className="w-4 h-4 accent-[#15693b]"
              />
              <span>Safety badge</span>
            </label>
            <button
              type="submit"
              className="pr-btn h-11 px-4 rounded-[10px] bg-[#15693b] text-[#fdfbf7] text-xs font-medium ml-auto"
            >
              Save
            </button>
          </div>
        </form>
      )}

      <ClockBanner
        clockState={donation.clockState}
        minutesRemaining={donation.minutesRemaining}
        safeUntilLabel={donation.safeUntilLabel}
        okLabel={t.common.safeUntil}
        compact
      />

      {latestMessage && (
        <div
          className={`rounded-2xl border p-4 flex flex-wrap items-start justify-between gap-3 ${
            latestMessage.read
              ? 'border-[#1f1b16]/10 bg-[#fdfbf7]'
              : 'border-[#15693b]/35 bg-[#15693b]/5'
          }`}
          role="status"
        >
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <span className="w-9 h-9 rounded-full bg-[#15693b] text-[#fdfbf7] flex items-center justify-center shrink-0 mt-0.5">
              <BellRinging className="w-4 h-4" weight="fill" />
            </span>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono font-medium text-[#15693b]">
                  {latestMessage.read ? 'MESSAGE' : 'NEW VOLUNTEER MESSAGE'}
                </span>
                <span className="text-xs text-[#7b7266] font-mono">
                  To: {latestMessage.volunteerName} · {latestMessage.timestamp}
                </span>
              </div>
              <p className="text-sm font-medium text-[#1f1b16]">{latestMessage.title}</p>
              <p className="text-xs text-[#5e554a] leading-relaxed">{latestMessage.body}</p>
            </div>
          </div>
          {!latestMessage.read && (
            <button
              type="button"
              onClick={() => onMarkMessageRead(latestMessage.id)}
              className="h-9 px-3 rounded-lg border border-[#15693b]/25 bg-[#fdfbf7] text-xs font-medium text-[#15693b] hover:bg-[#15693b]/10 shrink-0"
            >
              Mark read
            </button>
          )}
        </div>
      )}

      {(isSearching || isPickedUp || isAtOrPastHub) && (
        <LiveTrackerCard
          donation={donation}
          assignedVolunteer={assignedVolunteer}
          viewerRole="volunteer"
          onToggleRealGps={onToggleRealGps}
          gpsError={gpsError}
        />
      )}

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
            <span className="font-medium">{donation.hubName}</span> has been notified for direct pickup.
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

      {!isBlocked && !isEscalated && !isSearching && (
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

            {donation.photoDataUrl && (
              <div className="border-b border-[#1f1b16]/10 bg-[#f7f4ee] p-3 flex items-center gap-3">
                <img
                  src={donation.photoDataUrl}
                  alt={donation.title}
                  className="w-16 h-12 rounded-lg object-cover border border-[#1f1b16]/10 shrink-0"
                />
                <div className="text-xs text-[#5e554a] min-w-0">
                  <p className="font-medium text-[#1f1b16] truncate">
                    Donor batch photo
                    {donation.aiAnalysis
                      ? ` · ${donation.aiAnalysis.qualityGrade} (${donation.aiAnalysis.qualityScore}/100)`
                      : ''}
                  </p>
                  <p className="truncate">
                    {donation.aiAnalysis
                      ? donation.aiAnalysis.summary
                      : 'Verify seal and smell in person before picking up'}
                  </p>
                </div>
              </div>
            )}

            {/* 3-Point Pickup Checklist & Actions */}
            <div className="p-6 space-y-5">
              <AiChecklistVerifier
                roleLabel="Volunteer pickup AI check"
                donation={donation}
                photoDataUrl={donation.pickupPhotoDataUrl}
                analysis={donation.pickupAiAnalysis}
                disabled={isAtOrPastHub || isExpired}
                onVerified={onVerifyPickupWithAi}
              />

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
                      role="checkbox"
                      aria-checked={checked}
                      disabled={isAtOrPastHub || isExpired}
                      onClick={() => onToggleChecklist(item.key)}
                      className={`h-12 w-full flex items-center gap-3 px-4 rounded-[10px] border text-left text-sm font-normal transition-colors ${
                        checked
                          ? 'border-[#15693b]/35 bg-[#15693b]/5 text-[#1f1b16]'
                          : 'border-[#1f1b16]/10 bg-[#f7f4ee] text-[#1f1b16] hover:bg-[#efe9df]'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="w-4 h-4 text-[#15693b] shrink-0" weight="regular" aria-hidden="true" />
                      ) : (
                        <Square className="w-4 h-4 text-[#5c5347] shrink-0" weight="regular" aria-hidden="true" />
                      )}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {isExpired && !isAtOrPastHub && (
                <div className="rounded-lg bg-[#fef2f2] border border-[#dc2626]/20 p-3 text-xs text-[#7f1d1d]">
                  Safe-Until Clock expired — this batch cannot be picked up or delivered.
                </div>
              )}

              {isOffered && !isExpired && (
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

              {isPickedUp && !isExpired && (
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
                  aria-expanded={showMatchInfo}
                  aria-controls="match-breakdown-list"
                  onClick={() => setShowMatchInfo((v) => !v)}
                  className="min-h-[36px] text-xs font-medium text-[#5e554a] hover:text-[#1f1b16] flex items-center gap-1.5 transition-colors"
                >
                  <span>Why this match</span>
                  {showMatchInfo ? (
                    <CaretUp className="w-4 h-4" weight="regular" aria-hidden="true" />
                  ) : (
                    <CaretDown className="w-4 h-4" weight="regular" aria-hidden="true" />
                  )}
                </button>
                {showMatchInfo && (
                  <div id="match-breakdown-list" className="mt-3 space-y-2">
                    {volunteers.map((v) => (
                      <div
                        key={v.id}
                        className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-[#f7f4ee] border border-[#1f1b16]/10"
                      >
                        <span className="font-medium text-[#1f1b16]">
                          {v.name} ({v.etaMinutes}m · {v.legsThisWeek} legs/wk)
                        </span>
                        <span
                          className={`font-mono tabular-nums ${
                            v.eligible ? 'text-[#15693b] font-medium' : 'text-[#5c5347]'
                          }`}
                        >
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
              <button
                type="button"
                onClick={() => setShowAddForecast((v) => !v)}
                className="h-8 px-2.5 rounded-lg bg-[#efe9df] text-xs font-medium text-[#1f1b16] hover:bg-[#e4dccf] inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" weight="regular" />
                <span>Add</span>
              </button>
            </div>

            {showAddForecast && (
              <form onSubmit={handleCreateForecast} className="p-3 rounded-xl bg-[#f7f4ee] border border-[#1f1b16]/10 space-y-2">
                <input
                  type="text"
                  value={fcDonor}
                  onChange={(e) => setFcDonor(e.target.value)}
                  placeholder="Donor name"
                  className="w-full h-9 px-3 rounded-lg border border-[#1f1b16]/15 bg-[#fdfbf7] text-xs"
                />
                <input
                  type="text"
                  value={fcWindow}
                  onChange={(e) => setFcWindow(e.target.value)}
                  placeholder="Window (e.g. Saturdays · 8:00 pm)"
                  className="w-full h-9 px-3 rounded-lg border border-[#1f1b16]/15 bg-[#fdfbf7] text-xs"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={fcItem}
                    onChange={(e) => setFcItem(e.target.value)}
                    placeholder="Typical item"
                    className="flex-1 h-9 px-3 rounded-lg border border-[#1f1b16]/15 bg-[#fdfbf7] text-xs"
                  />
                  <button
                    type="submit"
                    className="h-9 px-3 rounded-lg bg-[#15693b] text-[#fdfbf7] text-xs font-medium"
                  >
                    Save
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-3">
              {forecasts.length === 0 ? (
                <p className="text-xs text-[#5e554a] rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-4">
                  No recurring surplus schedules yet. Tap Add to schedule a regular pickup window.
                </p>
              ) : (
                forecasts.map((fc) => {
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
                          {fc.likelyPortions} · {fc.typicalItem} · {fc.pledgedVolunteers} pledged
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
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
