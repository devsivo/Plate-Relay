import React, { useEffect, useRef, useState } from 'react';
import {
  CheckSquare,
  Square,
  CheckCircle,
  XCircle,
  Key,
  Printer,
  WarningOctagon,
  Package,
} from '@phosphor-icons/react';
import type { RelayDonation, VolunteerCandidate } from '../types';
import type { TranslationPack } from '../data/translations';
import { ClockBanner } from './ClockBanner';
import { LiveTrackerCard } from './LiveTrackerCard';
import { hasLocationArrived } from '../logic/location';
import { useScreenCardEffects } from '../logic/useScreenCardEffects';
import { useLanguageCopy } from '../logic/languageContext';

interface HubScreenProps {
  t: TranslationPack;
  donation: RelayDonation | null;
  assignedVolunteer?: VolunteerCandidate | null;
  accessibleInfo?: { accessible: boolean; distanceKm: number | null; reason?: string };
  userAreaLabel?: string;
  userHubName?: string;
  onOpenLocationModal?: () => void;
  onToggleHubCheck: (key: keyof RelayDonation['hubChecklist']) => void;
  onChangeReceivedPortions: (n: number) => void;
  onMarkArrivedAtHub: () => void;
  onHubAcceptDonation?: (hubOwnNeeded: number) => void;
  onConfirmCheckIn: () => void;
  onRejectCheckIn: (reason: string) => void;
  onHandOutByCode: (code?: string, directPortionsCount?: number) => { ok: boolean; message: string };
  onGoToDonor: () => void;
  onGoToNeighbour: () => void;
  onGoToCommunity: () => void;
}

export const HubScreen: React.FC<HubScreenProps> = ({
  t,
  donation,
  assignedVolunteer,
  accessibleInfo,
  userAreaLabel,
  userHubName,
  onOpenLocationModal,
  onToggleHubCheck,
  onChangeReceivedPortions,
  onMarkArrivedAtHub,
  onHubAcceptDonation,
  onConfirmCheckIn,
  onRejectCheckIn,
  onHandOutByCode,
  onGoToDonor,
  onGoToNeighbour,
  onGoToCommunity,
}) => {
  const { copy } = useLanguageCopy();
  const screenRef = useRef<HTMLDivElement | null>(null);
  const [handoutFeedback, setHandoutFeedback] = useState<{ ok: boolean; message: string } | null>(
    null
  );
  const [receivedInput, setReceivedInput] = useState<string>(
    String(donation?.portionsConfirmed ?? 1)
  );
  const [hubOwnInput, setHubOwnInput] = useState<string>(
    String(donation?.hubOwnPortions ?? 0)
  );
  const [showRejectPicker, setShowRejectPicker] = useState(false);
  const [showPaperSheet, setShowPaperSheet] = useState(false);

  const [localChecklist, setLocalChecklist] = useState<RelayDonation['hubChecklist']>({
    sealedIntact: donation?.hubChecklist.sealedIntact ?? false,
    looksSmellsNormal: donation?.hubChecklist.looksSmellsNormal ?? false,
    clockGreenOrAcceptable: donation?.hubChecklist.clockGreenOrAcceptable ?? false,
  });

  useEffect(() => {
    setHandoutFeedback(null);
    setShowRejectPicker(false);
  }, [donation?.id]);

  useEffect(() => {
    if (donation) {
      setLocalChecklist({
        sealedIntact: Boolean(donation.hubChecklist.sealedIntact),
        looksSmellsNormal: Boolean(donation.hubChecklist.looksSmellsNormal),
        clockGreenOrAcceptable: Boolean(donation.hubChecklist.clockGreenOrAcceptable),
      });
    }
  }, [
    donation?.id,
    donation?.hubChecklist.sealedIntact,
    donation?.hubChecklist.looksSmellsNormal,
    donation?.hubChecklist.clockGreenOrAcceptable,
  ]);

  useEffect(() => {
    if (donation) {
      setReceivedInput(String(donation.portionsConfirmed));
      setHubOwnInput(String(donation.hubOwnPortions ?? 0));
    }
  }, [donation?.id, donation?.portionsConfirmed, donation?.hubOwnPortions]);

  useScreenCardEffects(screenRef, [Boolean(donation), donation?.id, donation?.stage]);

  const allMealsHandedOut = Boolean(
    donation &&
      donation.stage === 'collected' &&
      donation.portionsHandedOut >= donation.portionsConfirmed
  );

  if (!donation || allMealsHandedOut) {
    return (
      <div ref={screenRef} className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-medium tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">
            {copy.hubExtra.title}
          </h1>
          <p className="text-sm text-[#5e554a] mt-1.5">
            {t.hub.subhead}
          </p>
        </div>

        <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-8 text-center space-y-4">
          <p className="text-base font-medium text-[#1f1b16]">{copy.hubExtra.emptyTitle}</p>
          <p className="text-sm text-[#5e554a] max-w-md mx-auto">
            {copy.hubExtra.emptyBody}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onGoToDonor}
              className="pr-btn h-11 px-5 rounded-[10px] bg-[#15693b] text-[#fdfbf7] text-sm font-medium hover:bg-[#115530]"
            >
              {copy.hubExtra.shareFoodBtn}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleToggleCheckItem = (key: keyof RelayDonation['hubChecklist']) => {
    setLocalChecklist((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
    onToggleHubCheck(key);
  };

  const handleApproveAndReady = () => {
    // Re-sync any checklist item if parent state lagged behind rapid clicks
    const keys: Array<keyof RelayDonation['hubChecklist']> = [
      'sealedIntact',
      'looksSmellsNormal',
      'clockGreenOrAcceptable',
    ];
    let hadDrift = false;
    for (const k of keys) {
      if (localChecklist[k] && !donation.hubChecklist[k]) {
        hadDrift = true;
        onToggleHubCheck(k);
      }
    }
    if (hadDrift) {
      setTimeout(() => onConfirmCheckIn(), 0);
    } else {
      onConfirmCheckIn();
    }
  };

  const allChecked =
    localChecklist.sealedIntact &&
    localChecklist.looksSmellsNormal &&
    localChecklist.clockGreenOrAcceptable;

  const isExpired = donation.clockState === 'RED';
  const isHubAccepted = donation.hubAccepted !== false;
  const isConfirmedReady =
    donation.stage === 'ready_for_neighbour' || donation.stage === 'collected';
  const isRejected = donation.stage === 'hub_rejected';
  const isBlocked = donation.stage === 'blocked_unsafe';
  const isPreArrival =
    donation.stage === 'searching_matches' ||
    donation.stage === 'awaiting_hub_allocation' ||
    donation.stage === 'awaiting_receiver' ||
    donation.stage === 'offered_to_volunteer' ||
    donation.stage === 'picked_up';

  const parsedHubOwn = Math.max(
    0,
    Math.min(donation.portionsPosted, Math.round(Number(hubOwnInput) || 0))
  );
  const outsiderRemaining = Math.max(0, donation.portionsPosted - parsedHubOwn);
  const isEnRoute = donation.stage === 'picked_up' && isHubAccepted;
  const locationArrived = hasLocationArrived(donation);

  const uncollectedPasses = donation.platePasses.filter((p) => p.status !== 'collected');
  const remainingSupply = Math.max(0, donation.portionsConfirmed - donation.portionsHandedOut);

  const handleDirectHandOut = (passCode?: string, count = 1) => {
    const res = onHandOutByCode(passCode, count);
    setHandoutFeedback(res);
  };

  return (
    <div ref={screenRef} className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-medium tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">
            {copy.hubExtra.title}
          </h1>
          <p className="text-sm text-[#5e554a] mt-1.5">
            {copy.hubExtra.subtitle}
          </p>
        </div>
        <button
          type="button"
          aria-expanded={showPaperSheet}
          onClick={() => setShowPaperSheet((v) => !v)}
          className="pr-btn h-11 inline-flex items-center gap-2 px-4 rounded-[10px] border border-[#1f1b16]/10 bg-[#fdfbf7] text-sm font-medium text-[#1f1b16] hover:bg-[#efe9df]"
        >
          <Printer className="w-4 h-4 text-[#5c5347]" weight="regular" aria-hidden="true" />
          <span>{copy.hubExtra.printListBtn}</span>
        </button>
      </div>

      {donation.volunteerAccepted && donation.liveTracking?.active && (
        <LiveTrackerCard
          donation={donation}
          assignedVolunteer={assignedVolunteer || null}
          viewerRole="hub"
        />
      )}

      {showPaperSheet && (
        <div className="pr-card-reveal rounded-2xl border border-dashed border-[#1f1b16]/25 bg-[#fdfbf7] p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#1f1b16] font-mono">
              {copy.hubExtra.backupSheetTitle} · {donation.hubName}
            </span>
            <button
              type="button"
              onClick={() => window.print()}
              className="pr-btn h-10 px-3 rounded-[10px] bg-[#1f1b16] text-[#fdfbf7] text-xs font-medium"
            >
              {copy.hubExtra.printBtn}
            </button>
          </div>
          {donation.platePasses.length === 0 ? (
            <p className="text-xs text-[#5e554a]">
              {copy.hubExtra.approveFirstNote}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse border border-[#1f1b16]/15 font-mono tabular-nums">
                <caption className="sr-only">
                  Offline Paper Backup Sheet for {donation.hubName}
                </caption>
                <thead>
                  <tr className="bg-[#efe9df] text-[#1f1b16]">
                    <th scope="col" className="border border-[#1f1b16]/15 p-2 text-left font-medium">Collector</th>
                    <th scope="col" className="border border-[#1f1b16]/15 p-2 text-left font-medium">Meals</th>
                    <th scope="col" className="border border-[#1f1b16]/15 p-2 text-left font-medium">Food tags</th>
                    <th scope="col" className="border border-[#1f1b16]/15 p-2 text-left font-medium">OK Until</th>
                    <th scope="col" className="border border-[#1f1b16]/15 p-2 text-left font-medium">Given</th>
                  </tr>
                </thead>
                <tbody>
                  {donation.platePasses.map((pass) => (
                    <tr key={pass.code}>
                      <td className="border border-[#1f1b16]/15 p-2 font-medium">{pass.neighbourAlias}</td>
                      <td className="border border-[#1f1b16]/15 p-2">{pass.portions}</td>
                      <td className="border border-[#1f1b16]/15 p-2">
                        {donation.dietaryTags.join(', ')}
                      </td>
                      <td className="border border-[#1f1b16]/15 p-2">{donation.safeUntilLabel}</td>
                      <td className="border border-[#1f1b16]/15 p-2">
                        {pass.status === 'collected' ? '[ ✓ ]' : '[   ]'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <ClockBanner
        clockState={donation.clockState}
        minutesRemaining={donation.minutesRemaining}
        safeUntilLabel={donation.safeUntilLabel}
        okLabel={t.common.safeUntil}
        compact
      />

      {accessibleInfo?.accessible === false ? (
        <div
          role="status"
          className="rounded-2xl border border-[#b45309]/25 bg-[#fffbeb] p-6 space-y-3"
        >
          <p className="text-sm font-semibold text-[#78350f]">
            {copy.hubExtra.outsideAreaTitle} ({donation.hubName})
          </p>
          <p className="text-xs text-[#5e554a] leading-relaxed">
            {userHubName || userAreaLabel || ''}
            {accessibleInfo.distanceKm !== null ? ` (${accessibleInfo.distanceKm} km)` : ''}
          </p>
          {onOpenLocationModal && (
            <button
              type="button"
              onClick={onOpenLocationModal}
              className="pr-btn h-10 px-4 rounded-xl border border-[#b45309]/30 bg-[#fdfbf7] text-xs font-medium text-[#78350f] hover:bg-[#fef3c7]"
            >
              {copy.hubExtra.switchLocationBtn}
            </button>
          )}
        </div>
      ) : isBlocked ? (
        <div className="rounded-2xl border border-[#dc2626]/20 bg-[#fef2f2] p-6 text-sm text-[#7f1d1d]">
          {copy.hubExtra.blockedNotice}
        </div>
      ) : (
        <div className="space-y-6">
          {!isRejected && !isConfirmedReady && isPreArrival && (
            <div className="rounded-2xl border border-[#15693b]/25 bg-[#fdfbf7] p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_minmax(180px,240px)] gap-4 items-start">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#1f1b16]">Food photo from donor</p>
                  {donation.photoDataUrl ? (
                    <img
                      src={donation.photoDataUrl}
                      alt={`Donated food: ${donation.title}`}
                      className="w-36 max-h-36 object-cover rounded-xl border border-[#1f1b16]/10"
                    />
                  ) : (
                    <div className="min-h-28 rounded-xl border border-dashed border-[#1f1b16]/20 bg-[#f7f4ee] flex items-center justify-center text-xs text-[#5e554a]">
                      No food photo was attached
                    </div>
                  )}
                </div>
                <div className="rounded-xl bg-[#f7f4ee] border border-[#1f1b16]/10 p-3 space-y-1">
                  <p className="text-xs font-semibold text-[#1f1b16]">Donation details</p>
                  <p className="text-sm font-medium text-[#1f1b16]">{donation.title}</p>
                  <p className="text-xs text-[#5e554a]">{donation.portionsPosted} meals · {donation.donorName}</p>
                  <p className="text-xs text-[#5e554a]">Safe until {donation.safeUntilLabel}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-mono font-medium text-[#15693b]">
                    {isHubAccepted
                      ? copy.hubExtra.reserveDoneHeading
                      : copy.hubExtra.reserveHeading}
                  </p>
                  <p className="text-base font-medium text-[#1f1b16]">
                    {donation.title} ({donation.portionsPosted} {copy.donorExtra.mealsWord} · {donation.donorName})
                  </p>
                  {!isHubAccepted && (
                    <p className="text-xs text-[#5e554a]">
                      {copy.hubExtra.reserveHint}
                    </p>
                  )}
                </div>

                {isHubAccepted && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#15693b]/10 text-[#15693b] text-xs font-medium">
                    <CheckCircle className="w-4 h-4" weight="fill" aria-hidden="true" />
                    <span>
                      {donation.stage === 'picked_up'
                        ? 'Live tracker active'
                        : 'Outsiders notified · Waiting for delivery'}
                    </span>
                  </span>
                )}

                {donation.volunteerAccepted && (
                  <div className="w-full rounded-xl border border-[#15693b]/20 bg-[#f0f7f2] p-4 space-y-2" role="status" aria-live="polite">
                    <p className="text-xs font-semibold text-[#15693b]">Volunteer accepted · Delivery updates</p>
                    <p className="text-sm font-medium text-[#1f1b16]">
                      Current location: {donation.liveTracking?.locationLabel || 'Waiting for the volunteer’s first location update'}
                    </p>
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#5e554a]">
                      <span>
                        Estimated time: {(() => {
                          const eta = donation.liveTracking?.etaMinutes ?? donation.legEtaMinutes;
                          return eta >= 60
                            ? `${Math.floor(eta / 60)}h ${eta % 60}m`
                            : `${eta} min`;
                        })()}
                      </span>
                      <span>
                        Distance: {(donation.liveTracking?.distanceRemainingKm ?? donation.legDistanceKm).toFixed(1)} km
                      </span>
                    </div>
                    {donation.liveTracking?.lastUpdatedLabel ? (
                      <p className="text-[11px] text-[#6b6258]">Last updated: {donation.liveTracking.lastUpdatedLabel}</p>
                    ) : (
                      <p className="text-[11px] text-[#6b6258]">Showing the initial route estimate until live location is shared.</p>
                    )}
                  </div>
                )}
              </div>

              {!isHubAccepted && onHubAcceptDonation && (
                <div className="rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="hub-own-portions-input" className="block text-xs font-medium text-[#1f1b16]">
                      {copy.hubExtra.mealsForHubLabel} (0–{donation.portionsPosted})
                    </label>
                    <div className="inline-flex items-center border border-[#1f1b16]/10 rounded-[10px] bg-[#efe9df] h-11 overflow-hidden">
                      <button
                        type="button"
                        aria-label="Decrease Hub own meals"
                        onClick={() => setHubOwnInput(String(Math.max(0, parsedHubOwn - 1)))}
                        className="w-10 h-11 text-base font-medium text-[#1f1b16] hover:bg-[#1f1b16]/5"
                      >
                        −
                      </button>
                      <input
                        id="hub-own-portions-input"
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={hubOwnInput}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/\D/g, '');
                          if (digits === '') {
                            setHubOwnInput('');
                          } else {
                            setHubOwnInput(
                              String(Math.max(0, Math.min(donation.portionsPosted, Number(digits))))
                            );
                          }
                        }}
                        onBlur={() => setHubOwnInput(String(parsedHubOwn))}
                        className="w-16 h-8 mx-1 rounded-md bg-[#fdfbf7]/80 border border-[#1f1b16]/15 text-center font-mono tabular-nums text-base font-medium text-[#1f1b16]"
                      />
                      <button
                        type="button"
                        aria-label="Increase Hub own meals"
                        onClick={() =>
                          setHubOwnInput(
                            String(Math.min(donation.portionsPosted, parsedHubOwn + 1))
                          )
                        }
                        className="w-10 h-11 text-base font-medium text-[#1f1b16] hover:bg-[#1f1b16]/5"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 ml-auto">
                    <div className="text-right">
                      <span className="block text-[11px] text-[#5e554a]">
                        {copy.hubExtra.forOutsidersLabel}
                      </span>
                      <span className="font-mono text-lg font-semibold text-[#15693b]">
                        {outsiderRemaining} {copy.donorExtra.mealsWord}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onHubAcceptDonation(parsedHubOwn)}
                      disabled={isExpired}
                      className="pr-btn h-12 px-5 rounded-xl bg-[#15693b] text-[#fdfbf7] text-sm font-medium hover:bg-[#115530] disabled:opacity-50"
                    >
                      {copy.hubExtra.confirmHubAllocationBtn} ({outsiderRemaining})
                    </button>
                    <button
                      type="button"
                      aria-expanded={showRejectPicker}
                      onClick={() => setShowRejectPicker((v) => !v)}
                      className="pr-btn h-12 px-5 rounded-xl border border-[#dc2626]/25 bg-[#fef2f2] text-[#7f1d1d] text-sm font-medium hover:bg-[#fee2e2]"
                    >
                      {copy.hubExtra.rejectBtn}
                    </button>
                  </div>

                  {showRejectPicker && (
                    <div className="w-full rounded-lg border border-[#dc2626]/20 bg-[#fef2f2] p-3 space-y-2">
                      <p className="text-xs font-medium text-[#7f1d1d]">{copy.hubExtra.pickRejectReason}</p>
                      {copy.hubExtra.rejectionReasons.map((reason) => (
                        <button
                          key={reason}
                          type="button"
                          onClick={() => {
                            onRejectCheckIn(reason);
                            setShowRejectPicker(false);
                          }}
                          className="h-11 w-full text-left px-3 rounded-lg bg-[#fdfbf7] border border-[#dc2626]/20 text-xs font-medium text-[#7f1d1d] hover:bg-[#fee2e2]"
                        >
                          {reason}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            {isPreArrival ? (
              <div className="md:col-span-6 rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] overflow-hidden">
                <div className="bg-[#1c1a18] text-[#efe9de] p-5 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-mono text-[#4cc38a]">STEP 1 · WAITING FOR FOOD</p>
                    <p className="text-base font-medium mt-1">{donation.title}</p>
                    <p className="text-xs text-[#aaa398] mt-1">
                      {donation.requestedPortions || donation.portionsPosted} meals · From {donation.donorName}
                    </p>
                  </div>
                  <Package className="w-5 h-5 text-[#4cc38a] shrink-0 mt-1" weight="regular" aria-hidden="true" />
                </div>
                <div className="p-6 space-y-4">
                  {isEnRoute ? (
                    <div className="rounded-xl bg-[#f7f4ee] border border-[#1f1b16]/10 p-4 space-y-3">
                      <p className="text-sm font-medium text-[#1f1b16]">Food is on its way to the hub</p>
                      <p className="text-xs text-[#5e554a]">
                        {locationArrived
                          ? `Volunteer location arrived at ${donation.hubName}. Confirm the delivery when the food has physically arrived.`
                          : `On the way · ${
                              donation.liveTracking?.distanceRemainingKm ?? donation.legDistanceKm
                            } km away (~${
                              donation.liveTracking?.etaMinutes ?? donation.legEtaMinutes
                            } min). Arrival confirmation will become available when the volunteer reaches the hub.`}
                      </p>
                      <button
                        type="button"
                        disabled={!locationArrived || Boolean(donation.hubReceived)}
                        onClick={onMarkArrivedAtHub}
                        className={`h-10 px-4 rounded-lg text-xs font-medium ${
                          locationArrived && !donation.hubReceived
                            ? 'bg-[#15693b] text-[#fdfbf7] hover:bg-[#115530]'
                            : 'bg-[#efe9df] text-[#5c5347] cursor-not-allowed'
                        }`}
                      >
                        {donation.hubReceived
                          ? 'Received ✓'
                          : locationArrived
                            ? 'Confirm arrival'
                            : 'Waiting for arrival…'}
                      </button>
                    </div>
                  ) : (
                    <p className="text-sm text-[#5e554a]">
                      The meal verification and acceptance cards will appear here after the food reaches the hub and its arrival is confirmed.
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div className="md:col-span-6 rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] overflow-hidden">
                  <div className="bg-[#1c1a18] text-[#efe9de] p-5 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono text-[#4cc38a]">
                        STEP 1 · ARRIVED AT HUB
                      </p>
                      <p className="text-base font-medium mt-1">{donation.title}</p>
                      <p className="text-xs text-[#aaa398] mt-1">
                        {donation.requestedPortions || donation.portionsPosted} meals · From {donation.donorName}
                      </p>
                    </div>
                    <Package className="w-5 h-5 text-[#4cc38a] shrink-0 mt-1" weight="regular" aria-hidden="true" />
                  </div>

                  <div className="p-6 space-y-5">
                    {!isRejected && (
                      <div className="space-y-3">
                        <div className="space-y-2" role="group" aria-label={copy.hubExtra.arrivalCheckTitle}>
                          <p className="text-sm font-medium text-[#1f1b16]">
                            {copy.hubExtra.arrivalCheckTitle}
                          </p>
                          {(
                            [
                              { key: 'sealedIntact', label: t.volunteer.checkSealed },
                              { key: 'looksSmellsNormal', label: t.volunteer.checkLooksNormal },
                              {
                                key: 'clockGreenOrAcceptable',
                                label: `${t.volunteer.checkWithinClock} (${donation.minutesRemaining}${copy.widgets.minutesLeft})`,
                              },
                            ] as const
                          ).map((item) => {
                            const checked = localChecklist[item.key];
                            const disabled = isConfirmedReady || isExpired;
                            return (
                              <button
                                key={item.key}
                                type="button"
                                role="checkbox"
                                aria-checked={checked}
                                disabled={disabled}
                                onClick={() => handleToggleCheckItem(item.key)}
                                className={`min-h-12 py-2.5 w-full flex items-center gap-3 px-4 rounded-[10px] border text-left text-sm select-none touch-manipulation transition-all duration-150 ${
                                  disabled
                                    ? 'opacity-60 cursor-not-allowed border-[#1f1b16]/10 bg-[#f7f4ee] text-[#5e554a]'
                                    : checked
                                      ? 'border-[#15693b]/45 bg-[#15693b]/10 text-[#1f1b16] font-medium active:scale-[0.99]'
                                      : 'border-[#1f1b16]/10 bg-[#f7f4ee] text-[#1f1b16] hover:bg-[#efe9df] active:scale-[0.99]'
                                }`}
                              >
                                {checked ? (
                                  <CheckSquare
                                    className="w-5 h-5 text-[#15693b] shrink-0"
                                    weight="fill"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Square
                                    className="w-5 h-5 text-[#5c5347] shrink-0"
                                    weight="regular"
                                    aria-hidden="true"
                                  />
                                )}
                                <span className="leading-snug">{item.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {!isRejected && !isConfirmedReady && (
                      <>
                        <div className="flex items-center justify-between gap-2">
                          <label htmlFor="hub-portions-input" className="text-sm font-medium text-[#1f1b16]">
                            {copy.hubExtra.mealsReceivedLabel}
                          </label>
                          <div className="flex items-center border border-[#1f1b16]/10 rounded-[10px] bg-[#efe9df] h-11 overflow-hidden">
                            <button
                              type="button"
                              aria-label="Decrease received meals"
                              disabled={isExpired || donation.portionsConfirmed <= 1}
                              onClick={() =>
                                onChangeReceivedPortions(Math.max(1, donation.portionsConfirmed - 1))
                              }
                              className="w-11 h-11 text-base font-medium text-[#1f1b16] hover:bg-[#1f1b16]/5 disabled:opacity-40 shrink-0"
                            >
                              −
                            </button>
                            <input
                              id="hub-portions-input"
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              disabled={isExpired}
                              value={receivedInput}
                              onChange={(e) => {
                                const digits = e.target.value.replace(/\D/g, '');
                                setReceivedInput(digits);
                                if (digits !== '') {
                                  const clamped = Math.max(1, Math.min(500, Number(digits)));
                                  onChangeReceivedPortions(clamped);
                                }
                              }}
                              onBlur={() => {
                                if (receivedInput === '' || Number(receivedInput) < 1) {
                                  onChangeReceivedPortions(1);
                                  setReceivedInput('1');
                                } else {
                                  const clamped = Math.max(1, Math.min(500, Number(receivedInput)));
                                  onChangeReceivedPortions(clamped);
                                  setReceivedInput(String(clamped));
                                }
                              }}
                              className="w-16 h-8 mx-1 rounded-md bg-[#fdfbf7]/80 border border-[#1f1b16]/15 text-center font-mono tabular-nums text-base font-medium text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#15693b]/40"
                            />
                            <button
                              type="button"
                              aria-label="Increase received meals"
                              disabled={isExpired || donation.portionsConfirmed >= 500}
                              onClick={() =>
                                onChangeReceivedPortions(Math.min(500, donation.portionsConfirmed + 1))
                              }
                              className="w-11 h-11 text-base font-medium text-[#1f1b16] hover:bg-[#1f1b16]/5 disabled:opacity-40 shrink-0"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <button
                            type="button"
                            disabled={!allChecked || isExpired}
                            onClick={handleApproveAndReady}
                            className={`pr-btn h-12 px-4 rounded-xl text-sm font-medium flex items-center justify-center gap-2 ${
                              allChecked && !isExpired
                                ? 'bg-[#15693b] text-[#fdfbf7] hover:bg-[#115530] cursor-pointer'
                                : 'bg-[#efe9df] text-[#5c5347] cursor-not-allowed'
                            }`}
                          >
                            <CheckCircle className="w-5 h-5" weight="regular" aria-hidden="true" />
                            <span>Approve & Ready</span>
                          </button>
                          <button
                            type="button"
                            aria-expanded={showRejectPicker}
                            onClick={() => setShowRejectPicker((v) => !v)}
                            className="pr-btn h-12 px-4 rounded-xl border border-[#dc2626]/25 bg-[#fef2f2] text-[#7f1d1d] text-sm font-medium hover:bg-[#fee2e2] flex items-center justify-center gap-2"
                          >
                            <XCircle className="w-5 h-5 text-[#dc2626]" weight="regular" aria-hidden="true" />
                            <span>{copy.hubExtra.rejectBtn}</span>
                          </button>
                        </div>

                        {!allChecked && !isExpired && (
                          <p className="text-xs text-[#5e554a]">
                            Tick all 3 arrival checks above to enable Approve & Ready.
                          </p>
                        )}

                        {showRejectPicker && (
                          <div className="rounded-lg border border-[#dc2626]/20 bg-[#fef2f2] p-3 space-y-2">
                            <p className="text-xs font-medium text-[#7f1d1d]">{copy.hubExtra.pickRejectReason}</p>
                            {copy.hubExtra.rejectionReasons.map((reason) => (
                              <button
                                key={reason}
                                type="button"
                                onClick={() => {
                                  onRejectCheckIn(reason);
                                  setShowRejectPicker(false);
                                }}
                                className="h-11 w-full text-left px-3 rounded-lg bg-[#fdfbf7] border border-[#dc2626]/20 text-xs font-medium text-[#7f1d1d] hover:bg-[#fee2e2]"
                              >
                                {reason}
                              </button>
                            ))}
                          </div>
                        )}
                      </>
                    )}

                    {isConfirmedReady && (
                      <div className="rounded-xl bg-[#15693b]/10 border border-[#15693b]/20 p-3.5 text-xs text-[#15693b] font-medium">
                        Approved {donation.portionsConfirmed} meals! Secret pickup codes are ready on the right.
                      </div>
                    )}

                    {isRejected && (
                      <div role="alert" className="rounded-lg border border-[#dc2626]/20 bg-[#fef2f2] p-4 text-[#7f1d1d] space-y-1">
                        <p className="text-sm font-medium flex items-center gap-2">
                          <WarningOctagon className="w-4 h-4 text-[#dc2626]" weight="regular" />
                          Stopped at Hub
                        </p>
                        <p className="text-xs">{donation.rejectionReason}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Step 2: Hand Out Using 4-Digit Code */}
                {!isRejected && (
                  <div className="md:col-span-6 rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base font-medium text-[#1f1b16] flex items-center gap-2">
                        <Key className="w-4 h-4 text-[#5c5347]" weight="regular" aria-hidden="true" />
                        <span>{copy.hubExtra.handOutHeading}</span>
                      </h2>
                      <span className="font-mono tabular-nums text-xs text-[#5e554a]">
                        {donation.portionsHandedOut}/{donation.portionsConfirmed} {copy.hubExtra.handedOutOf}
                      </span>
                    </div>

                    <div className="h-2 w-full rounded-full bg-[#efe9df] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#15693b] transition-[width] duration-300"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round(
                              (donation.portionsHandedOut / Math.max(1, donation.portionsConfirmed)) *
                                100
                            )
                          )}%`,
                        }}
                      />
                    </div>

                    {!isConfirmedReady ? (
                      <div className="rounded-xl bg-[#f7f4ee] border border-[#1f1b16]/10 p-4 text-xs text-[#5e554a]">
                        {copy.hubExtra.approveFirstNote}
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap gap-2.5">
                          <button
                            type="button"
                            disabled={isExpired || donation.stage === 'collected' || remainingSupply <= 0}
                            onClick={() => handleDirectHandOut(undefined, 1)}
                            className="pr-btn flex-1 min-w-[140px] h-12 px-5 rounded-[10px] bg-[#15693b] text-[#fdfbf7] text-sm font-medium hover:bg-[#115530] disabled:bg-[#efe9df] disabled:text-[#5c5347]"
                          >
                            {copy.hubExtra.handOutBtn} (1 {copy.donorExtra.mealsWord})
                          </button>
                          {remainingSupply > 1 && (
                            <button
                              type="button"
                              disabled={isExpired || donation.stage === 'collected'}
                              onClick={() => handleDirectHandOut(undefined, remainingSupply)}
                              className="pr-btn h-12 px-4 rounded-[10px] border border-[#15693b]/30 bg-[#15693b]/10 text-[#15693b] text-xs font-medium hover:bg-[#15693b]/15 disabled:opacity-40"
                            >
                              {copy.hubExtra.handOutBtn} ({remainingSupply})
                            </button>
                          )}
                        </div>

                        {uncollectedPasses.length > 0 && remainingSupply > 0 && (
                          <div className="space-y-2">
                            <span className="block text-xs text-[#5e554a]">
                              {copy.hubExtra.enterCodeHint} ({uncollectedPasses.length})
                            </span>
                            <div className="flex flex-wrap gap-2">
                              {uncollectedPasses.map((pass) => (
                                <button
                                  key={pass.code}
                                  type="button"
                                  disabled={isExpired || donation.stage === 'collected'}
                                  onClick={() => handleDirectHandOut(pass.code, pass.portions)}
                                  className="pr-btn h-9 px-3 rounded-lg text-xs font-medium border bg-[#efe9df] border-[#1f1b16]/10 text-[#1f1b16] hover:border-[#15693b]/40 hover:bg-[#15693b]/10 transition-colors disabled:opacity-40"
                                >
                                  {pass.neighbourAlias} ({pass.portions} {copy.donorExtra.mealsWord})
                                  {pass.status === 'on_the_way' ? ' ✓' : ''}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    {handoutFeedback && (
                      <div
                        role={handoutFeedback.ok ? 'status' : 'alert'}
                        aria-live="polite"
                        className={`rounded-lg p-3 text-xs font-medium ${
                          handoutFeedback.ok
                            ? 'bg-[#15693b]/10 border border-[#15693b]/20 text-[#15693b]'
                            : 'bg-[#fef2f2] border border-[#dc2626]/20 text-[#7f1d1d]'
                        }`}
                      >
                        {handoutFeedback.message}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#1f1b16]/10">
                      <button
                        type="button"
                        onClick={onGoToNeighbour}
                        className="pr-btn h-11 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#fdfbf7] text-[#1f1b16] text-xs font-medium hover:bg-[#efe9df]"
                      >
                        {copy.hubExtra.goToCollectorBtn} →
                      </button>
                      <button
                        type="button"
                        onClick={onGoToCommunity}
                        className="pr-btn h-11 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#fdfbf7] text-[#1f1b16] text-xs font-medium hover:bg-[#efe9df]"
                      >
                        {copy.hubExtra.viewBadgesBtn} →
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};