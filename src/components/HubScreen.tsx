import React, { useEffect, useRef, useState } from 'react';
import {
  CheckSquare,
  Square,
  CheckCircle,
  XCircle,
  Printer,
  WarningOctagon,
  Package,
} from '@phosphor-icons/react';
import type { RelayDonation, VolunteerCandidate } from '../types';
import type { TranslationPack } from '../data/translations';
import { ClockBanner } from './ClockBanner';
import { LiveTrackerCard } from './LiveTrackerCard';
import { NearbyDispatchMap } from './NearbyDispatchMap';
import { buildGoogleMapsEmbedUrl, getHubCoordinates, hasLocationArrived } from '../logic/location';
import { getHomeDeliveryPass, getReservedHubPortions, getUnreservedHubPortions } from '../logic/platePass';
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
  onToggleHubCheck: (key: keyof RelayDonation['hubChecklist'], checked: boolean) => void;
  onChangeReceivedPortions: (n: number) => void;
  onMarkArrivedAtHub: () => void;
  onHubAcceptDonation?: (hubOwnNeeded: number) => void;
  onConfirmCheckIn: (checklist: RelayDonation['hubChecklist']) => void;
  onRejectCheckIn: (reason: string) => void;
  onHandOutMeal: (reservationId?: string, directPortionsCount?: number) => { ok: boolean; message: string };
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
  onHandOutMeal,
  onGoToNeighbour,
  onGoToCommunity,
}) => {
  const { copy, translate } = useLanguageCopy();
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
  const [checklistEdits, setChecklistEdits] = useState<Partial<RelayDonation['hubChecklist']>>({});

  useEffect(() => {
    setHandoutFeedback(null);
    setShowRejectPicker(false);
    setChecklistEdits({});
  }, [donation?.id]);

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

  const foodIsExpired = Boolean(
    donation &&
      (donation.stage === 'cancelled_expired' ||
        (Number.isFinite(donation.safeUntilMs) && Date.now() >= donation.safeUntilMs))
  );

  if (foodIsExpired && donation) {
    return (
      <div
        ref={screenRef}
        className="pr-role-screen pr-role-screen--hub w-full max-w-full overflow-x-hidden mx-auto space-y-3"
      >
        <h1 className="text-2xl lg:text-[26px] font-medium tracking-[-0.02em] text-[#1f1b16]">
          {copy.hubExtra.title}
        </h1>
        <section role="alert" className="rounded-2xl border border-red-300 bg-red-50 p-5 space-y-1.5">
          <p className="text-lg font-semibold text-red-800">{translate('Food Expired')}</p>
          <p className="text-sm text-red-800">
            {donation.title} expired at {donation.safeUntilLabel}. The delivery was automatically
            cancelled. No collection or handover should continue.
          </p>
        </section>
      </div>
    );
  }

  if (!donation || allMealsHandedOut) {
    return (
      <div
        ref={screenRef}
        className="pr-role-screen pr-role-screen--hub w-full max-w-full overflow-x-hidden mx-auto space-y-3"
      >
        <div>
          <h1 className="text-2xl lg:text-[26px] font-medium tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">
            {copy.hubExtra.title}
          </h1>
          <p className="text-xs sm:text-sm text-[#5e554a] mt-0.5">{t.hub.subhead}</p>
        </div>

        <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-7 text-center space-y-3">
          <p className="text-lg sm:text-xl font-semibold text-[#1f1b16]">{copy.hubExtra.emptyTitle}</p>
          <p className="text-base sm:text-lg leading-relaxed text-[#5e554a] max-w-lg mx-auto">{copy.hubExtra.emptyBody}</p>
          <div className="pt-1 flex flex-wrap justify-center gap-2.5">
            {!allMealsHandedOut && (
              <button
                type="button"
                onClick={onGoToNeighbour}
                className="pr-btn min-h-10 px-4 rounded-xl border border-[#1f1b16]/15 bg-[#f7f4ee] text-sm font-semibold text-[#1f1b16] hover:bg-[#efe9df]"
              >{translate('Neighbour view')}</button>
            )}
            <button
              type="button"
              onClick={onGoToCommunity}
              className="pr-btn min-h-10 px-4 rounded-xl bg-[#15693b] text-[#fdfbf7] text-sm font-semibold hover:bg-[#115530]"
            >{translate('Community board')}</button>
          </div>
        </div>
      </div>
    );
  }

  const checklist =
    donation.stage === 'arrived_at_hub'
      ? { ...donation.hubChecklist, ...checklistEdits }
      : donation.hubChecklist;

  const handleToggleCheckItem = (key: keyof RelayDonation['hubChecklist']) => {
    const checked = !checklist[key];
    setChecklistEdits((prev) => ({ ...prev, [key]: checked }));
    onToggleHubCheck(key, checked);
  };

  const allChecked =
    checklist.sealedIntact && checklist.looksSmellsNormal && checklist.clockGreenOrAcceptable;

  const isExpired = donation.clockState === 'RED';
  const isHubAccepted = donation.hubAccepted === true;
  const isConfirmedReady =
    donation.stage === 'ready_for_neighbour' || donation.stage === 'collected';
  const isRejected = donation.stage === 'hub_rejected';
  const isBlocked = donation.stage === 'blocked_unsafe';
  const isPreArrival =
    !donation.hubReceived &&
    (donation.stage === 'searching_matches' ||
      donation.stage === 'awaiting_hub_allocation' ||
      donation.stage === 'awaiting_receiver' ||
      donation.stage === 'offered_to_volunteer' ||
      donation.stage === 'picked_up');
  const hasLiveMap = Boolean(donation.volunteerAccepted && donation.liveTracking?.active);
  const showNearbyVolunteers =
    isPreArrival && isHubAccepted && !donation.volunteerAccepted;
  const showPreArrivalLeftMap = isPreArrival && (hasLiveMap || showNearbyVolunteers);

  const parsedHubOwn = Math.max(
    0,
    Math.min(donation.portionsPosted, Math.round(Number(hubOwnInput) || 0))
  );
  const outsiderRemaining = Math.max(0, donation.portionsPosted - parsedHubOwn);
  const isEnRoute = donation.stage === 'picked_up' && isHubAccepted;
  const locationArrived = hasLocationArrived(donation);
  const outsiderDispatchActive = ['requested', 'accepted', 'picked_up'].includes(donation.outsiderDeliveryStatus || 'none');
  const outsiderHubPoint = getHubCoordinates(donation.hubName);
  const outsiderTrackingPoint = donation.outsiderDeliveryTracking;
  const outsiderDispatchMapUrl = buildGoogleMapsEmbedUrl({
    originLat: outsiderTrackingPoint?.lat ?? outsiderHubPoint.lat,
    originLng: outsiderTrackingPoint?.lng ?? outsiderHubPoint.lng,
    destLat: donation.outsiderDeliveryStatus === 'picked_up'
      ? donation.outsiderDeliveryLat ?? outsiderHubPoint.lat
      : outsiderHubPoint.lat,
    destLng: donation.outsiderDeliveryStatus === 'picked_up'
      ? donation.outsiderDeliveryLng ?? outsiderHubPoint.lng
      : outsiderHubPoint.lng,
  });

  const remainingSupply = Math.max(0, donation.portionsConfirmed - donation.portionsHandedOut);
  const unreservedSupply = getUnreservedHubPortions(donation);
  const reservedPortions = getReservedHubPortions(donation);
  const hasReservationShortage = reservedPortions > remainingSupply;

  const handleDirectHandOut = (reservationId?: string, count = 1) => {
    const res = onHandOutMeal(reservationId, count);
    setHandoutFeedback(res);
  };

  return (
    <div
      ref={screenRef}
      className="pr-role-screen pr-role-screen--hub w-full max-w-full overflow-x-hidden space-y-2.5"
    >
      {/* Compact Header */}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-2xl lg:text-[26px] font-medium tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">
            {copy.hubExtra.title}
          </h1>
          <p className="text-xs sm:text-sm text-[#5e554a] mt-0.5">{copy.hubExtra.subtitle}</p>
        </div>
        <button
          type="button"
          aria-expanded={showPaperSheet}
          onClick={() => setShowPaperSheet((v) => !v)}
          className="pr-btn h-9 inline-flex items-center gap-2 px-3.5 rounded-[10px] border border-[#1f1b16]/10 bg-[#fdfbf7] text-xs sm:text-sm font-medium text-[#1f1b16] hover:bg-[#efe9df] shrink-0"
        >
          <Printer className="w-4 h-4 text-[#5c5347]" weight="regular" aria-hidden="true" />
          <span>{copy.hubExtra.printListBtn}</span>
        </button>
      </div>

      {showPaperSheet && (
        <div className="pr-card-reveal rounded-2xl border border-dashed border-[#1f1b16]/25 bg-[#fdfbf7] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-medium text-[#1f1b16] font-mono">
              {copy.hubExtra.backupSheetTitle} · {donation.hubName}
            </span>
            <button
              type="button"
              onClick={() => window.print()}
              className="pr-btn h-9 px-3.5 rounded-[10px] bg-[#1f1b16] text-[#fdfbf7] text-xs font-medium"
            >
              {copy.hubExtra.printBtn}
            </button>
          </div>
          {donation.platePasses.length === 0 ? (
            <p className="text-xs text-[#5e554a]">{copy.hubExtra.approveFirstNote}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse border border-[#1f1b16]/15 font-mono tabular-nums">
                <caption className="sr-only">
                  {translate('Offline Paper Backup Sheet')} for {donation.hubName}
                </caption>
                <thead>
                  <tr className="bg-[#efe9df] text-[#1f1b16]">
                    <th scope="col" className="border border-[#1f1b16]/15 p-2 text-left font-medium">{translate('Collector')}</th>
                    <th scope="col" className="border border-[#1f1b16]/15 p-2 text-left font-medium">
                      {translate('Meals')}
                    </th>
                    <th scope="col" className="border border-[#1f1b16]/15 p-2 text-left font-medium">{translate('Food tags')}</th>
                    <th scope="col" className="border border-[#1f1b16]/15 p-2 text-left font-medium">{translate('OK Until')}</th>
                    <th scope="col" className="border border-[#1f1b16]/15 p-2 text-left font-medium">{translate('Given')}</th>
                  </tr>
                </thead>
                <tbody>
                  {donation.platePasses.map((pass) => (
                    <tr key={pass.code}>
                      <td className="border border-[#1f1b16]/15 p-2 font-medium">
                        {pass.neighbourAlias}
                      </td>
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

      {outsiderDispatchActive && (
        <section className="pr-card-reveal overflow-hidden rounded-2xl border border-[#15693b]/25 bg-[#fdfbf7]">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#123f2d] px-4 py-3 text-[#f5f2e9]">
            <div>
              <p className="text-xs font-mono font-semibold tracking-wide text-[#68d5a0]">{translate('RECEIVER HOME DELIVERY')}</p>
              <p className="text-base font-semibold">{donation.outsiderDeliveryStatus === 'requested' ? translate('Volunteer dispatch requested') : donation.outsiderDeliveryStatus === 'accepted' ? translate('Volunteer travelling to Hub for handover') : translate('Food collected · En route to receiver')}</p>
            </div>
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium">{getHomeDeliveryPass(donation)?.portions ?? 0} {translate('meals')}</span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
            <div className="lg:col-span-5 min-h-[250px] bg-[#e7ece8] relative">
              {donation.outsiderDeliveryStatus === 'requested' ? (
                <NearbyDispatchMap mode="volunteers" anchor={outsiderHubPoint} placeLabel={donation.hubArea} donationTitle={donation.title} hasVolunteers={true} />
              ) : (
                <iframe title={translate('Volunteer delivery route map')} src={outsiderDispatchMapUrl} className="absolute inset-0 h-full min-h-[250px] w-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
              )}
            </div>
            <div className="lg:col-span-7 flex flex-col justify-center gap-3 p-4 sm:p-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#15693b]">{translate('Pickup')}</p>
                  <p className="mt-1 text-base font-semibold text-[#1f1b16]">{donation.hubName}</p>
                  <p className="text-sm text-[#5e554a]">{donation.hubArea}</p>
                </div>
                <div className="rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#15693b]">{translate('Receiver drop-off')}</p>
                  <p className="mt-1 text-base font-semibold text-[#1f1b16]">{donation.outsiderDeliveryArea || translate('Receiver location')}</p>
                  <p className="text-sm text-[#5e554a]">{donation.outsiderDeliveryStatus === 'picked_up' ? donation.outsiderDeliveryTracking?.locationLabel : translate('Waiting for food handover at Hub')}</p>
                </div>
              </div>
              {donation.outsiderDeliveryStatus !== 'requested' && (
                <div className="rounded-xl border border-[#15693b]/20 bg-[#15693b]/5 p-3 text-sm text-[#1f1b16]">
                  <span className="font-semibold text-[#15693b]">{donation.outsiderDeliveryTracking?.locationLabel || translate('Volunteer route active')}</span>
                  <span className="ml-2 text-[#5e554a]">{donation.outsiderDeliveryTracking?.etaMinutes ?? 0} min · {donation.outsiderDeliveryTracking?.distanceRemainingKm ?? 0} km</span>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {accessibleInfo?.accessible === false ? (
        <div
          role="status"
          className="rounded-2xl border border-[#b45309]/25 bg-[#fffbeb] p-4 space-y-2"
        >
          <p className="text-sm font-semibold text-[#78350f]">
            {copy.hubExtra.outsideAreaTitle} ({donation.hubName})
          </p>
          <p className="text-xs sm:text-sm text-[#5e554a]">
            {userHubName || userAreaLabel || ''}
            {accessibleInfo.distanceKm !== null ? ` (${accessibleInfo.distanceKm} km)` : ''}
          </p>
          {onOpenLocationModal && (
            <button
              type="button"
              onClick={onOpenLocationModal}
              className="pr-btn h-9 px-3.5 rounded-xl border border-[#b45309]/30 bg-[#fdfbf7] text-xs font-medium text-[#78350f] hover:bg-[#fef3c7]"
            >
              {copy.hubExtra.switchLocationBtn}
            </button>
          )}
        </div>
      ) : isBlocked ? (
        <div className="rounded-2xl border border-[#dc2626]/20 bg-[#fef2f2] p-4 text-sm text-[#7f1d1d]">
          {copy.hubExtra.blockedNotice}
        </div>
      ) : isPreArrival ? (
        /* Two-column Pre-Arrival / Live Tracking Layout */
        <div
          className={
            showPreArrivalLeftMap
              ? 'grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch lg:min-h-[430px]'
              : 'grid grid-cols-1 gap-3'
          }
        >
          {showPreArrivalLeftMap && (
            <div className="pr-hub-live-map-shell lg:col-span-5 min-w-0 min-h-[320px] flex flex-col gap-2 [&>section]:flex-1 [&>section]:min-h-full">
              {hasLiveMap ? (
                <LiveTrackerCard
                  donation={donation}
                  assignedVolunteer={assignedVolunteer || null}
                  viewerRole="hub"
                  mapOnly
                />
              ) : (
                <NearbyDispatchMap
                  mode="volunteers"
                  anchor={getHubCoordinates(donation.hubName)}
                  placeLabel={donation.hubArea}
                  donationTitle={donation.title}
                  hasVolunteers={Boolean(assignedVolunteer)}
                />
              )}
              {!hasLiveMap && !assignedVolunteer && (
                <p role="status" className="mt-2 rounded-xl border border-[#b45309]/25 bg-[#fffbeb] px-3.5 py-2.5 text-sm font-medium text-[#78350f]">
                  {copy.header.noVolunteersNote}
                </p>
              )}
            </div>
          )}

          <div
            className={`${
              showPreArrivalLeftMap ? 'lg:col-span-7' : 'col-span-1'
            } rounded-2xl border border-[#15693b]/25 bg-[#fdfbf7] p-4 sm:p-5 space-y-3.5 min-w-0 flex flex-col justify-between`}
          >
            <div className="grid grid-cols-1 sm:grid-cols-[180px_minmax(0,1fr)] gap-4 items-center">
              {donation.photoDataUrl ? (
                <img
                  src={donation.photoDataUrl}
                  alt={`Donated food: ${donation.title}`}
                  className="w-full h-32 sm:h-36 object-cover rounded-xl border border-[#1f1b16]/10"
                />
              ) : (
                <div className="w-full h-32 sm:h-36 rounded-xl border border-dashed border-[#1f1b16]/20 bg-[#f7f4ee] flex items-center justify-center text-center px-3 text-xs text-[#5e554a]">{translate('No food photo was attached')}</div>
              )}

              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs sm:text-sm font-mono font-medium text-[#15693b]">
                    {isHubAccepted
                      ? copy.hubExtra.reserveDoneHeading
                      : copy.hubExtra.reserveHeading}
                  </p>
                  {isHubAccepted && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#15693b]/10 text-[#15693b] text-xs font-medium">
                      <CheckCircle className="w-3.5 h-3.5" weight="fill" aria-hidden="true" />
                      <span>
                        {donation.stage === 'picked_up'
                          ? translate('Live tracker active')
                          : translate('Outsiders notified · Waiting for delivery')}
                      </span>
                    </span>
                  )}
                </div>

                <p className="text-lg sm:text-xl font-medium text-[#1f1b16] leading-snug break-words">
                  {donation.title}
                </p>

                <p className="text-xs sm:text-sm text-[#5e554a]">
                  {donation.portionsPosted} {copy.donorExtra.mealsWord} · {donation.donorName} ·
                  {translate('Safe until ')}{donation.safeUntilLabel}
                </p>

                {!isHubAccepted && (
                  <p className="text-xs text-[#5e554a]">{copy.hubExtra.reserveHint}</p>
                )}
              </div>
            </div>

            {donation.volunteerAccepted && (
              <div
                className="w-full rounded-xl border border-[#15693b]/20 bg-[#f0f7f2] p-3.5 space-y-2"
                role="status"
                aria-live="polite"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#15693b]">{translate('Volunteer accepted · Delivery updates')}</p>
                  {donation.liveTracking?.lastUpdatedLabel && (
                    <span className="text-[11px] font-mono text-[#5e554a]">
                      Updated {donation.liveTracking.lastUpdatedLabel}
                    </span>
                  )}
                </div>

                <p className="text-xs sm:text-sm font-medium text-[#1f1b16]">
                  Current location:{' '}
                  {donation.liveTracking?.locationLabel ||
                    translate('Waiting for the volunteer’s first location update')}
                </p>

                <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#5e554a]">
                  <span>
                    ETA:{' '}
                    {(() => {
                      const eta = donation.liveTracking?.etaMinutes ?? donation.legEtaMinutes;
                      return eta >= 60 ? `${Math.floor(eta / 60)}h ${eta % 60}m` : `${eta} min`;
                    })()}
                  </span>
                  <span>
                    Distance:{' '}
                    {(
                      donation.liveTracking?.distanceRemainingKm ?? donation.legDistanceKm
                    ).toFixed(1)}{' '}
                    km
                  </span>
                </div>

                {isEnRoute && (
                  <div className="pt-1.5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#15693b]/10">
                    <p className="text-xs text-[#5e554a]">
                      {locationArrived
                        ? `Volunteer location arrived at ${donation.hubName}. Confirm physical handover.`
                        : translate('Waiting for the volunteer to reach the hub.')}
                    </p>
                    <button
                      type="button"
                      disabled={!locationArrived || Boolean(donation.hubReceived)}
                      onClick={onMarkArrivedAtHub}
                      className={`h-9 px-4 rounded-lg text-xs font-medium shrink-0 ${
                        locationArrived && !donation.hubReceived
                          ? 'bg-[#15693b] text-[#fdfbf7] hover:bg-[#115530]'
                          : 'bg-[#efe9df] text-[#5c5347] cursor-not-allowed'
                      }`}
                    >
                      {donation.hubReceived
                        ? 'Received ✓'
                        : locationArrived
                          ? 'Confirm arrival'
                          : translate('Waiting for arrival…')}
                    </button>
                  </div>
                )}
              </div>
            )}

            {!isHubAccepted && onHubAcceptDonation && (
              <div className="rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-3.5 space-y-3">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="hub-own-portions-input"
                      className="block text-xs font-medium text-[#1f1b16]"
                    >
                      {copy.hubExtra.mealsForHubLabel} (0–{donation.portionsPosted})
                    </label>
                    <div className="inline-flex items-center border border-[#1f1b16]/10 rounded-[10px] bg-[#efe9df] h-10 overflow-hidden">
                      <button
                        type="button"
                        aria-label={translate('Decrease Hub own meals')}
                        onClick={() => setHubOwnInput(String(Math.max(0, parsedHubOwn - 1)))}
                        className="w-10 h-10 text-base font-medium text-[#1f1b16] hover:bg-[#1f1b16]/5"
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
                        className="w-14 h-8 mx-1 rounded-md bg-[#fdfbf7]/80 border border-[#1f1b16]/15 text-center font-mono tabular-nums text-sm font-medium text-[#1f1b16]"
                      />
                      <button
                        type="button"
                        aria-label={translate('Increase Hub own meals')}
                        onClick={() =>
                          setHubOwnInput(
                            String(Math.min(donation.portionsPosted, parsedHubOwn + 1))
                          )
                        }
                        className="w-10 h-10 text-base font-medium text-[#1f1b16] hover:bg-[#1f1b16]/5"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs text-[#5e554a]">
                      {copy.hubExtra.forOutsidersLabel}
                    </span>
                    <span className="font-mono text-base font-semibold text-[#15693b]">
                      {outsiderRemaining} {copy.donorExtra.mealsWord}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onHubAcceptDonation(parsedHubOwn)}
                      disabled={isExpired}
                      className="pr-btn h-10 px-4 rounded-xl bg-[#15693b] text-[#fdfbf7] text-xs sm:text-sm font-medium hover:bg-[#115530] disabled:opacity-50"
                    >
                      {copy.hubExtra.confirmHubAllocationBtn} ({outsiderRemaining})
                    </button>
                    <button
                      type="button"
                      aria-expanded={showRejectPicker}
                      onClick={() => setShowRejectPicker((v) => !v)}
                      className="pr-btn h-10 px-3.5 rounded-xl border border-[#dc2626]/25 bg-[#fef2f2] text-[#7f1d1d] text-xs sm:text-sm font-medium hover:bg-[#fee2e2]"
                    >
                      {copy.hubExtra.rejectBtn}
                    </button>
                  </div>
                </div>

                {showRejectPicker && (
                  <div className="w-full rounded-lg border border-[#dc2626]/20 bg-[#fef2f2] p-3 space-y-1.5">
                    <p className="text-xs font-medium text-[#7f1d1d]">
                      {copy.hubExtra.pickRejectReason}
                    </p>
                    {copy.hubExtra.rejectionReasons.map((reason) => (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => {
                          onRejectCheckIn(reason);
                          setShowRejectPicker(false);
                        }}
                        className="h-9 w-full text-left px-3 rounded-lg bg-[#fdfbf7] border border-[#dc2626]/20 text-xs font-medium text-[#7f1d1d] hover:bg-[#fee2e2]"
                      >
                        {reason}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Two-column Desktop Layout for Check-In (Step 1) & Handout (Step 2) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
          <div className="lg:col-span-6 rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] overflow-hidden min-w-0 flex flex-col">
            <div className="bg-[#1c1a18] text-[#efe9de] px-4 py-3 flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <p className="text-xs font-mono text-[#4cc38a]">{translate('STEP 1 · ARRIVED AT HUB')}</p>
                <p className="text-base font-medium mt-0.5 break-words">{donation.title}</p>
                <p className="text-xs text-[#aaa398] mt-0.5">
                  {donation.requestedPortions || donation.portionsPosted} meals · From{' '}
                  {donation.donorName}
                </p>
              </div>
              <Package
                className="w-5 h-5 text-[#4cc38a] shrink-0 mt-0.5"
                weight="regular"
                aria-hidden="true"
              />
            </div>

            <div className="p-4 sm:p-5 space-y-3.5 flex-1 flex flex-col justify-between">
              <div className="space-y-3">
                {!isRejected && (
                  <div className="space-y-2" role="group" aria-label={copy.hubExtra.arrivalCheckTitle}>
                    <p className="text-xs sm:text-sm font-medium text-[#1f1b16]">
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
                      const checked = checklist[item.key];
                      const disabled = isConfirmedReady || isExpired;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          role="checkbox"
                          aria-checked={checked}
                          disabled={disabled}
                          onClick={() => handleToggleCheckItem(item.key)}
                          className={`min-h-10 py-2 w-full flex items-center gap-2.5 px-3 rounded-[10px] border text-left text-xs sm:text-sm select-none touch-manipulation transition-all duration-150 ${
                            disabled
                              ? 'opacity-60 cursor-not-allowed border-[#1f1b16]/10 bg-[#f7f4ee] text-[#5e554a]'
                              : checked
                                ? 'border-[#15693b]/45 bg-[#15693b]/10 text-[#1f1b16] font-medium active:scale-[0.99]'
                                : 'border-[#1f1b16]/10 bg-[#f7f4ee] text-[#1f1b16] hover:bg-[#efe9df] active:scale-[0.99]'
                          }`}
                        >
                          {checked ? (
                            <CheckSquare
                              className="w-4 h-4 text-[#15693b] shrink-0"
                              weight="fill"
                              aria-hidden="true"
                            />
                          ) : (
                            <Square
                              className="w-4 h-4 text-[#5c5347] shrink-0"
                              weight="regular"
                              aria-hidden="true"
                            />
                          )}
                          <span className="leading-snug">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {!isRejected && !isConfirmedReady && (
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <label
                      htmlFor="hub-portions-input"
                      className="text-xs sm:text-sm font-medium text-[#1f1b16]"
                    >
                      {copy.hubExtra.mealsReceivedLabel}
                    </label>
                    <div className="flex items-center border border-[#1f1b16]/10 rounded-[10px] bg-[#efe9df] h-10 overflow-hidden">
                      <button
                        type="button"
                        aria-label={translate('Decrease received meals')}
                        disabled={isExpired || donation.portionsConfirmed <= 1}
                        onClick={() =>
                          onChangeReceivedPortions(Math.max(1, donation.portionsConfirmed - 1))
                        }
                        className="w-10 h-10 text-base font-medium text-[#1f1b16] hover:bg-[#1f1b16]/5 disabled:opacity-40 shrink-0"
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
                        className="w-14 h-8 mx-1 rounded-md bg-[#fdfbf7]/80 border border-[#1f1b16]/15 text-center font-mono tabular-nums text-sm font-medium text-[#1f1b16]"
                      />
                      <button
                        type="button"
                        aria-label={translate('Increase received meals')}
                        disabled={isExpired}
                        onClick={() => onChangeReceivedPortions(donation.portionsConfirmed + 1)}
                        className="w-10 h-10 text-base font-medium text-[#1f1b16] hover:bg-[#1f1b16]/5 disabled:opacity-40 shrink-0"
                      >
                        +
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {!isRejected && !isConfirmedReady && (
                <div className="space-y-2.5 pt-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={!allChecked || isExpired}
                      onClick={() => onConfirmCheckIn(checklist)}
                      className="pr-btn h-10 px-4 rounded-xl bg-[#15693b] text-[#fdfbf7] text-xs sm:text-sm font-medium hover:bg-[#115530] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {copy.hubExtra.confirmArrivalBtn}
                    </button>
                    <button
                      type="button"
                      aria-expanded={showRejectPicker}
                      onClick={() => setShowRejectPicker((v) => !v)}
                      className="pr-btn h-10 px-4 rounded-xl border border-[#dc2626]/25 bg-[#fef2f2] text-[#7f1d1d] text-xs sm:text-sm font-medium hover:bg-[#fee2e2]"
                    >
                      {copy.hubExtra.rejectBtn}
                    </button>
                  </div>

                  {showRejectPicker && (
                    <div className="rounded-lg border border-[#dc2626]/20 bg-[#fef2f2] p-3 space-y-1.5">
                      <p className="text-xs font-medium text-[#7f1d1d]">
                        {copy.hubExtra.pickRejectReason}
                      </p>
                      {copy.hubExtra.rejectionReasons.map((reason) => (
                        <button
                          key={reason}
                          type="button"
                          onClick={() => {
                            onRejectCheckIn(reason);
                            setShowRejectPicker(false);
                          }}
                          className="h-9 w-full text-left px-3 rounded-lg bg-[#fdfbf7] border border-[#dc2626]/20 text-xs font-medium text-[#7f1d1d] hover:bg-[#fee2e2]"
                        >
                          {reason}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {isConfirmedReady && (
                <div className="rounded-xl border border-[#15693b]/25 bg-[#15693b]/8 p-3 text-xs sm:text-sm text-[#15693b] flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 shrink-0" weight="fill" aria-hidden="true" />
                  <span>
                    {copy.hubExtra.readyPrefix} {donation.portionsConfirmed}{' '}
                    {copy.donorExtra.mealsWord}
                  </span>
                </div>
              )}

              {isRejected && (
                <div className="rounded-xl border border-[#dc2626]/25 bg-[#fef2f2] p-3 text-xs sm:text-sm text-[#7f1d1d] flex items-center gap-2">
                  <XCircle className="w-4 h-4 shrink-0" weight="fill" aria-hidden="true" />
                  <span>
                    {copy.hubExtra.rejectedPrefix}{' '}
                    {donation.rejectionReason || copy.hubExtra.defaultRejectReason}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-4 sm:p-5 space-y-3.5 min-w-0 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono text-[#15693b]">{translate('STEP 2 · SUPPLY MEALS')}</span>
                <span className="text-xs font-mono tabular-nums text-[#5e554a]">
                  {donation.portionsHandedOut}/{donation.portionsConfirmed} handed out ·{' '}
                  {unreservedSupply} open ({reservedPortions} reserved)
                </span>
              </div>

              {hasReservationShortage && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#dc2626]/25 bg-[#fef2f2] p-3 text-xs text-[#7f1d1d] flex items-start gap-2"
                >
                  <WarningOctagon
                    className="w-4 h-4 text-[#dc2626] shrink-0 mt-0.5"
                    weight="fill"
                    aria-hidden="true"
                  />
                  <span>
                    Reserved passes ({reservedPortions}) exceed remaining meals ({remainingSupply}).
                    Adjust portions or confirm remaining pickups.
                  </span>
                </div>
              )}



              {handoutFeedback && (
                <p
                  role="status"
                  className={`text-xs font-medium ${
                    handoutFeedback.ok ? 'text-[#15693b]' : 'text-[#dc2626]'
                  }`}
                >
                  {translate(handoutFeedback.message)}
                </p>
              )}

              {donation.platePasses.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <p className="text-xs font-medium text-[#5e554a]">{translate('Meal reservations')}</p>
                  <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                    {donation.platePasses.map((pass) => {
                      const done = pass.status === 'collected';
                      return (
                        <div
                          key={pass.code}
                          className="rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-semibold text-[#1f1b16]">{pass.neighbourAlias}</span>
                            
                            <span className="ml-2 text-[#5e554a]">· {pass.portions} {translate('Meals').toLowerCase()}</span>
                          </div>
                          <button
                            type="button"
                            disabled={!isConfirmedReady || isExpired || done}
                            onClick={() => handleDirectHandOut(pass.code, pass.portions)}
                            className={`h-8 px-3 rounded-lg text-xs font-medium shrink-0 ${
                              done
                                ? 'bg-[#15693b]/15 text-[#15693b] cursor-default'
                                : 'bg-[#15693b] text-[#fdfbf7] hover:bg-[#115530] disabled:opacity-40'
                            }`}
                          >
                            {done ? `${translate('Collected')} ✓` : translate('Give meal')}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {isConfirmedReady && !isExpired && remainingSupply > 0 && (
              <div className="pt-2 border-t border-[#1f1b16]/10 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[#5e554a]">
                  {translate('Walk-in or unreserved meals left:')} <strong>{remainingSupply}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => handleDirectHandOut(undefined, 1)}
                  className="pr-btn h-9 px-3.5 rounded-xl border border-[#15693b]/30 bg-[#15693b]/10 text-xs font-medium text-[#15693b] hover:bg-[#15693b]/15"
                >
                  {translate('Hand out 1 meal')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};