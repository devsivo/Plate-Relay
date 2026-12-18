import { ActionStatusBanner, RelayGuide } from './RelayGuide';
import { relayGuide } from '../data/relayGuide';
import React, { useRef, useState } from 'react';
import {
  Clock,
  CheckCircle,
  HandHeart,
  XCircle,
  ShieldWarning,
  ArrowRight,
  UserPlus,
  BellRinging,
  NavigationArrow,
  ArrowSquareOut,
  MapPin,
  Crosshair,
} from '@phosphor-icons/react';
import type { RelayDonation, SurplusForecast, VolunteerCandidate } from '../types';
import type { TranslationPack } from '../data/translations';
import { ClockBanner } from './ClockBanner';
import { LiveTrackerCard } from './LiveTrackerCard';
import { NearbyDispatchMap } from './NearbyDispatchMap';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  getHubCoordinates,
  getPickupCoordinates,
} from '../logic/location';
import { useScreenCardEffects } from '../logic/useScreenCardEffects';
import { NumberRangeError } from './NumberRangeError';
import { wholeNumber } from '../logic/numberInputs';
import { useLanguageCopy } from '../logic/languageContext';
import { getDispatchableHomeDeliveryPass, getHomeDeliveryPass } from '../logic/platePass';

interface VolunteerScreenProps {
  t: TranslationPack;
  donation: RelayDonation | null;
  currentUserId?: string;
  accessibleInfo?: { accessible: boolean; distanceKm: number | null; reason?: string };
  userAreaLabel?: string;
  volunteers: VolunteerCandidate[];
  forecasts: SurplusForecast[];
  pledgedForecastIds: string[];
  gpsError?: string | null;
  onToggleChecklist: (key: keyof RelayDonation['pickupChecklist'], checked: boolean) => void;
  onAcceptLeg: () => void;
  onDeclineLeg: () => void;
  onArrivedAtPickup?: () => void;
  onStartDropoffDrive?: () => void;
  onCompleteDropoff: () => void;
  onMarkMessageRead: (messageId: string) => void;
  onAcceptOutsiderDelivery?: () => void;
  onConfirmOutsiderPickup?: () => void;
  onDeclineOutsiderDelivery?: () => void;
  onCompleteOutsiderDelivery?: () => void;
  onToggleRealGps: () => void;
  onTogglePledge: (forecastId: string) => void;
  onAddForecast: (forecast: Omit<SurplusForecast, 'id' | 'pledgedVolunteers'>) => void;
  onAddVolunteer: (vol: {
    name: string;
    vehicle: VolunteerCandidate['vehicle'];
    etaMinutes: number;
    hasFoodHandlingBadge: boolean;
  }) => void;
  onGoToHub: () => void;
  onShareFood: () => void;
}

export const VolunteerScreen: React.FC<VolunteerScreenProps> = ({
  t,
  donation,
  currentUserId,
  accessibleInfo,
  userAreaLabel,
  volunteers,
  gpsError,
  onToggleChecklist,
  onAcceptLeg,
  onDeclineLeg,
  onArrivedAtPickup,
  onStartDropoffDrive,
  onCompleteDropoff,
  onAcceptOutsiderDelivery,
  onConfirmOutsiderPickup,
  onDeclineOutsiderDelivery,
  onCompleteOutsiderDelivery,
  onToggleRealGps,
  onAddVolunteer,
  onGoToHub,
  onShareFood,
}) => {
  const { copy, translate, language } = useLanguageCopy();
  const guide = relayGuide[language];
  const screenRef = useRef<HTMLDivElement | null>(null);
  const [showAddVol, setShowAddVol] = useState(false);
  const [volName, setVolName] = useState('');
  const [volVehicle, setVolVehicle] = useState<VolunteerCandidate['vehicle']>('Scooter');
  const [etaInput, setEtaInput] = useState('10');
  const volEta = wholeNumber(etaInput, 1, 45);
  const [volBadge, setVolBadge] = useState(false);
  const handleCreateVolunteer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!volName.trim() || volEta === null) return;
    onAddVolunteer({
      name: volName.trim(),
      vehicle: volVehicle,
      etaMinutes: volEta,
      hasFoodHandlingBadge: volBadge,
    });
    setVolName('');
    setVolBadge(false);
    setShowAddVol(false);
  };

  useScreenCardEffects(screenRef, [Boolean(donation), donation?.id, donation?.stage]);

  const header = (
    <>
      <div className="pr-volunteer-top-row w-full flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl lg:text-4xl font-semibold tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">
            {copy.volunteerExtra.title}
          </h1>
          <p className="text-sm lg:text-base text-[#5e554a] mt-0.5">{copy.volunteerExtra.subtitle}</p>
        </div>

        <button
          type="button"
          aria-expanded={showAddVol}
          onClick={() => {
            if (!showAddVol) setVolBadge(false);
            setShowAddVol((v) => !v);
          }}
          className="pr-btn h-11 inline-flex items-center gap-2 px-4 rounded-[10px] border border-[#1f1b16]/10 bg-[#fdfbf7] text-sm font-medium text-[#1f1b16] hover:bg-[#efe9df] shrink-0"
        >
          <UserPlus className="w-4 h-4 text-[#5c5347]" weight="regular" aria-hidden="true" />
          <span>{copy.volunteerExtra.joinHelperBtn}</span>
        </button>
      </div>

      {showAddVol && (
        <form
          onSubmit={handleCreateVolunteer}
          className="pr-card-reveal w-full rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
        >
          <div className="sm:col-span-2 lg:col-span-2">
            <label htmlFor="add-vol-name" className="block text-sm font-medium text-[#5e554a] mb-1">
              {copy.volunteerExtra.yourNameLabel}
            </label>
            <input
              id="add-vol-name"
              required
              type="text"
              value={volName}
              onChange={(e) => setVolName(e.target.value)}
              placeholder={copy.volunteerExtra.yourNamePlaceholder}
              className="w-full h-11 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-base"
            />
          </div>
          <div>
            <label htmlFor="add-vol-vehicle" className="block text-sm font-medium text-[#5e554a] mb-1">
              {copy.volunteerExtra.travelByLabel}
            </label>
            <select
              id="add-vol-vehicle"
              value={volVehicle}
              onChange={(e) => setVolVehicle(e.target.value as VolunteerCandidate['vehicle'])}
              className="w-full h-11 px-2.5 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-base"
            >
              <option value="Scooter">{translate('Scooter')}</option>
              <option value="Bicycle">{translate('Bicycle')}</option>
              <option value="Car">{translate('Car')}</option>
              <option value="Walking">{translate('Walking')}</option>
            </select>
          </div>
          <div>
            <label htmlFor="add-vol-eta" className="block text-sm font-medium text-[#5e554a] mb-1">
              {copy.volunteerExtra.etaLabel} (1–45)
            </label>
            <input
              id="add-vol-eta"
              type="text"
              inputMode="numeric"
              required
              aria-invalid={volEta === null}
              aria-describedby={volEta === null ? 'eta-error' : volEta > 20 ? 'eta-hint' : undefined}
              value={etaInput}
              onChange={(e) => setEtaInput(e.target.value)}
              className="w-full h-11 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-base font-mono"
            />
            {volEta === null ? (
              <NumberRangeError id="eta-error" min={1} max={45} />
            ) : volEta > 20 && (
              <p id="eta-hint" role="status" className="mt-1 text-sm text-[#78350f]">{copy.volunteerExtra.etaHint}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-4">
            <label className="flex items-center gap-1.5 text-sm text-[#1f1b16] min-h-[44px]">
              <input
                type="checkbox"
                checked={volBadge}
                onChange={(e) => setVolBadge(e.target.checked)}
                className="w-4 h-4 accent-[#15693b]"
              />
              <span>{translate('Safety trained')}</span>
            </label>
            <button
              type="submit"
              disabled={!volName.trim() || volEta === null}
              className="pr-btn disabled:opacity-50 h-11 px-4 rounded-[10px] bg-[#15693b] text-[#fdfbf7] text-sm font-medium ml-auto"
            >
              {copy.volunteerExtra.saveHelperBtn}
            </button>
          </div>
        </form>
      )}
    </>
  );

  if (!donation) {
    return (
      <div ref={screenRef} className="pr-role-screen pr-role-screen--volunteer w-full max-w-none space-y-4">
        {header}
        <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-8 text-center space-y-3">
          <p className="text-lg font-semibold text-[#1f1b16]">{copy.volunteerExtra.emptyTitle}</p>
          <p className="text-sm sm:text-base text-[#5e554a] max-w-md mx-auto">
            {copy.volunteerExtra.emptyBody}
          </p>
          <p className="text-xs text-[#6d6255] max-w-md mx-auto">
            {translate('Pickup tasks appear here once a donor shares surplus food.')}
          </p>
          <div className="pt-1 flex justify-center">
            <button
              type="button"
              onClick={onShareFood}
              className="pr-btn min-h-10 px-5 rounded-xl bg-[#15693b] text-[#fdfbf7] text-sm font-semibold hover:bg-[#115530] cursor-pointer"
            >
              {translate('Share surplus food')}
            </button>
          </div>
        </div>
        <RelayGuide step={{ target: 'donor', message: 'start' }} onOpen={onShareFood} />
      </div>
    );
  }

  const foodIsExpired =
    donation.stage === 'cancelled_expired' ||
    (Number.isFinite(donation.safeUntilMs) && Date.now() >= donation.safeUntilMs);

  if (foodIsExpired) {
    return (
      <div ref={screenRef} className="pr-role-screen pr-role-screen--volunteer mx-auto space-y-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">
            {copy.volunteerExtra.title}
          </h1>
          <p className="text-base text-[#5e554a] mt-1.5">{copy.volunteerExtra.subtitle}</p>
        </div>
        <section role="alert" className="rounded-2xl border border-red-300 bg-red-50 p-6 space-y-2">
          <p className="text-xl font-semibold text-red-800">{translate('Food Expired')}</p>
          <p className="text-base text-red-800">
            {donation.title} is past its safe time limit. This delivery has been automatically cancelled.
          </p>
          <p className="text-sm text-red-700">
            Safe until {donation.safeUntilLabel}. Do not collect or deliver this food.
          </p>
        </section>
      </div>
    );
  }

  const assignedVolunteer = volunteers.find((v) => v.id === donation.assignedVolunteerId) || null;
  const withinSafeTimeWindow = donation.clockState !== 'RED';
  const sealedChecked = Boolean(donation.pickupChecklist.containerSealed);
  const freshChecked = Boolean(donation.pickupChecklist.looksSmellsNormal);
  const allThreeChecked = sealedChecked && freshChecked && withinSafeTimeWindow;

  const isPlaceAccessible =
    accessibleInfo?.accessible !== false ||
    Boolean(currentUserId && (donation.volunteerUserId === currentUserId ||
      donation.outsiderDeliveryVolunteerUserId === currentUserId));

  const isExpired = donation.clockState === 'RED';
  const isSearching = donation.stage === 'searching_matches';
  const isBlocked = donation.stage === 'blocked_unsafe';
  const isEscalated = donation.stage === 'escalated_to_hub';
  const isHubAccepted = donation.hubAccepted !== false;
  const isAwaitingReceiver =
    !isHubAccepted ||
    donation.stage === 'searching_matches' ||
    donation.stage === 'awaiting_hub_allocation' ||
    donation.stage === 'awaiting_receiver';
  const isPendingHubAfterVolAccept =
    donation.stage === 'offered_to_volunteer' && donation.volunteerAccepted === true && !isHubAccepted;
  const isPickedUp =
    (donation.stage === 'picked_up' ||
      (donation.volunteerAccepted && donation.deliveryPhase === 'to_pickup')) &&
    isHubAccepted;
  const acceptedByOtherVolunteer = Boolean(
    currentUserId &&
      donation.volunteerAccepted &&
      donation.volunteerUserId &&
      donation.volunteerUserId !== currentUserId
  );
  const declinedByMe = Boolean(
    currentUserId &&
      !donation.volunteerAccepted &&
      donation.declinedVolunteerIds?.includes(`vol-user-${currentUserId}`)
  );
  const isAtOrPastHub =
    donation.stage === 'arrived_at_hub' ||
    donation.stage === 'hub_rejected' ||
    donation.stage === 'ready_for_neighbour' ||
    donation.stage === 'collected';

  const outsiderStatus = donation.outsiderDeliveryStatus;
  const deliveryPass = outsiderStatus === 'delivered'
    ? getHomeDeliveryPass(donation)
    : getDispatchableHomeDeliveryPass(donation, Date.now());
  const acceptedOutsiderByOther = Boolean(
    currentUserId &&
      (outsiderStatus === 'accepted' || outsiderStatus === 'picked_up') &&
      donation.outsiderDeliveryVolunteerUserId !== currentUserId
  );
  const pickupPointCoords = getPickupCoordinates(donation.donorName, donation.hubName);
  const hubPointCoords = getHubCoordinates(donation.hubName);
  const pickupToHubMapUrl = buildGoogleMapsEmbedUrl({
    originLat: pickupPointCoords.lat,
    originLng: pickupPointCoords.lng,
    destLat: hubPointCoords.lat,
    destLng: hubPointCoords.lng,
  });
  const pickupToHubDirectionsUrl = buildGoogleMapsDirectionsUrl({
    originLat: pickupPointCoords.lat,
    originLng: pickupPointCoords.lng,
    destLat: hubPointCoords.lat,
    destLng: hubPointCoords.lng,
  });

  const activePhase = donation.deliveryPhase || 'to_pickup';
  const isGoingToHub = activePhase === 'to_dropoff';
  const activeOriginCoords = isGoingToHub
    ? pickupPointCoords
    : donation.liveTracking
    ? { lat: donation.liveTracking.lat, lng: donation.liveTracking.lng }
    : hubPointCoords;
  const activeDestCoords = isGoingToHub ? hubPointCoords : pickupPointCoords;
  const activeDriveMapEmbedUrl = buildGoogleMapsEmbedUrl({
    originLat: activeOriginCoords.lat,
    originLng: activeOriginCoords.lng,
    destLat: activeDestCoords.lat,
    destLng: activeDestCoords.lng,
  });
  const activeDriveDirectionsUrl = buildGoogleMapsDirectionsUrl({
    originLat: activeOriginCoords.lat,
    originLng: activeOriginCoords.lng,
    destLat: activeDestCoords.lat,
    destLng: activeDestCoords.lng,
  });

  const outsiderHubCoords = getHubCoordinates(donation.hubName);
  const outsiderDestFallback = getPickupCoordinates('outsider-home', donation.hubName);
  const outsiderDestLat = donation.outsiderDeliveryLat ?? outsiderDestFallback.lat;
  const outsiderDestLng = donation.outsiderDeliveryLng ?? outsiderDestFallback.lng;
  const outsiderHeadingToHub = outsiderStatus === 'accepted';
  const outsiderRouteOrigin = donation.outsiderDeliveryTracking
    ? { lat: donation.outsiderDeliveryTracking.lat, lng: donation.outsiderDeliveryTracking.lng }
    : outsiderHubCoords;
  const outsiderRouteDestination = outsiderHeadingToHub
    ? outsiderHubCoords
    : { lat: outsiderDestLat, lng: outsiderDestLng };
  const outsiderMapEmbedUrl = buildGoogleMapsEmbedUrl({
    originLat: outsiderRouteOrigin.lat,
    originLng: outsiderRouteOrigin.lng,
    destLat: outsiderRouteDestination.lat,
    destLng: outsiderRouteDestination.lng,
  });
  const outsiderMapDirUrl = buildGoogleMapsDirectionsUrl({
    originLat: outsiderRouteOrigin.lat,
    originLng: outsiderRouteOrigin.lng,
    destLat: outsiderRouteDestination.lat,
    destLng: outsiderRouteDestination.lng,
  });

  const showOfferSplitCard =
    isPlaceAccessible &&
    !donation.volunteerAccepted &&
    !isBlocked &&
    !isEscalated &&
    !isSearching &&
    !isAtOrPastHub &&
    !isAwaitingReceiver &&
    !acceptedByOtherVolunteer &&
    !declinedByMe;

  const showActiveDriveSplitCard =
    isPickedUp &&
    !isExpired &&
    !acceptedByOtherVolunteer &&
    !isAtOrPastHub;

  return (
    <div
      ref={screenRef}
      className="pr-role-screen pr-role-screen--volunteer w-full max-w-none space-y-2.5"
    >
      {header}

      {isPlaceAccessible && !isBlocked && !isExpired && (() => {
        if (showOfferSplitCard) {
          return (
            <ActionStatusBanner
              tone="action"
              badge={translate('New offer')}
              title={translate('Pickup request waiting — tap Accept pickup to start')}
              subtitle={`${donation.donorArea} → ${donation.hubName} (${donation.portionsPosted} ${translate('meals')})`}
            />
          );
        }
        if (showActiveDriveSplitCard) {
          const msg = isGoingToHub
            ? translate('Drive to the hub and tap Complete drop-off when you arrive')
            : activePhase === 'pickup_check'
            ? translate('Check the sealed container & food condition, then tap Start delivery')
            : translate('Head to the pickup spot and tap I arrived at pickup');
          return (
            <ActionStatusBanner
              tone="action"
              badge={isGoingToHub ? translate('To Hub') : activePhase === 'pickup_check' ? translate('At pickup') : translate('To pickup')}
              title={msg}
              subtitle={`${donation.title} · ${donation.hubName}`}
            />
          );
        }
        if (outsiderStatus === 'requested') {
          return (
            <ActionStatusBanner
              tone="action"
              badge={translate('Home delivery')}
              title={translate('A neighbour requested home delivery — tap Accept below to deliver')}
            />
          );
        }
        if (isAtOrPastHub) {
          return (
            <ActionStatusBanner
              tone="done"
              badge={translate('Completed')}
              title={translate('Food delivered to the hub!')}
            />
          );
        }
        return (
          <ActionStatusBanner
            tone="waiting"
            badge={translate('Waiting')}
            title={translate('Waiting for the hub to confirm meal count before pickup opens')}
          />
        );
      })()}

      {!isAtOrPastHub && !showOfferSplitCard && !showActiveDriveSplitCard && (
        <div className="pr-volunteer-clock-wrap w-full">
          <ClockBanner
            clockState={donation.clockState}
            minutesRemaining={donation.minutesRemaining}
            safeUntilLabel={donation.safeUntilLabel}
            okLabel={t.common.safeUntil}
            compact
          />
        </div>
      )}

      {!isPlaceAccessible && (
        <div
          role="status"
          className="w-full rounded-2xl border border-[#b45309]/30 bg-[#fffbeb] p-6 space-y-3"
        >
          <p className="text-base font-semibold text-[#78350f]">
            {copy.volunteerExtra.outsideAreaTitle}
          </p>
          <p className="text-sm text-[#5e554a] leading-relaxed">
            {translate('This surplus food was posted at')} <span className="font-medium text-[#1f1b16]">{donation.hubName}</span> ({donation.donorArea})
            {accessibleInfo?.distanceKm !== null && accessibleInfo?.distanceKm !== undefined
              ? `, ${accessibleInfo.distanceKm} km from ${userAreaLabel || 'your area'}`
              : ''}
            . Notifications and delivery requests only come when places are accessible within 4.5 km.
          </p>
        </div>
      )}

      {isPlaceAccessible && deliveryPass && outsiderStatus && outsiderStatus !== 'none' && !isExpired && (
        <section className="pr-card-reveal w-full rounded-2xl border border-[#b45309]/30 bg-[#fdfbf7] overflow-hidden">
          <div className="lg:col-span-2 bg-[#1c1a18] text-[#efe9de] px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <NavigationArrow className="w-5 h-5 text-[#fbbf24] shrink-0" weight="fill" aria-hidden="true" />
              <span className="text-base font-medium">
                {outsiderStatus === 'delivered'
                  ? translate('Outsider Home Delivery Completed')
                  : outsiderStatus === 'accepted'
                  ? translate('Volunteer → Hub · Food pickup')
                  : outsiderStatus === 'picked_up'
                    ? translate('Driving Hub → Receiver Drop-off')
                    : translate('Optional Home Delivery · Hub → Receiver')}
              </span>
            </div>
            <span className="text-sm font-mono text-[#aaa398]">{deliveryPass.portions} meals</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
            <div className="lg:col-span-5 min-w-0 min-h-[260px] lg:min-h-[390px] bg-[#e7ece8] relative">
              <iframe
                title={outsiderHeadingToHub ? translate('Google Maps route to Hub pickup') : translate('Google Maps route from Hub to receiver')}
                src={outsiderMapEmbedUrl}
                className="absolute inset-0 w-full h-full min-h-[260px] border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
              <a
                href={outsiderMapDirUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute bottom-3.5 right-3.5 z-10 pr-btn h-10 px-3.5 rounded-full bg-white text-sm font-semibold text-[#174a34] shadow-md inline-flex items-center gap-2 hover:bg-[#f7f8f9]"
              >
                <NavigationArrow className="w-4 h-4" weight="fill" aria-hidden="true" />
                <span>{translate('Open Google Maps')}</span>
                <ArrowSquareOut className="w-4 h-4" weight="regular" aria-hidden="true" />
              </a>
            </div>

            <div className="lg:col-span-7 min-w-0 p-5 sm:p-6 space-y-4">
              <p className="text-sm text-[#5e554a] leading-relaxed">
                {outsiderHeadingToHub ? translate('Collect the reserved food from') : translate('Food Receiver cannot travel to collect their reserved meals. Pick up from')}{' '}
                <span className="font-medium text-[#1f1b16]">{donation.hubName}</span> {translate('and deliver to')}{' '}
                <span className="font-medium text-[#1f1b16]">
                  {donation.outsiderDeliveryArea || translate('Outsider drop-off point')}
                </span>.
              </p>

              {outsiderStatus === 'requested' && onAcceptOutsiderDelivery && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={onAcceptOutsiderDelivery}
                    className="pr-btn h-12 px-4 rounded-xl bg-[#15693b] text-[#fdfbf7] text-base font-medium hover:bg-[#115530] flex items-center justify-center gap-2"
                  >
                    <HandHeart className="w-5 h-5" weight="regular" aria-hidden="true" />
                    <span>{translate('Accept Home Delivery')}</span>
                  </button>
                  {onDeclineOutsiderDelivery && (
                    <button
                      type="button"
                      onClick={onDeclineOutsiderDelivery}
                      className="pr-btn relative z-30 pointer-events-auto h-12 px-4 rounded-xl border border-[#1f1b16]/15 bg-[#fdfbf7] text-[#1f1b16] text-base font-medium hover:bg-[#efe9df] flex items-center justify-center gap-2"
                    >
                      <XCircle className="w-5 h-5 text-[#5c5347]" weight="regular" aria-hidden="true" />
                      <span>{translate('Deny')}</span>
                    </button>
                  )}
                </div>
              )}

              {outsiderStatus === 'accepted' && acceptedOutsiderByOther && (
                <p className="text-sm text-[#5e554a]">{translate('Another volunteer already accepted this receiver delivery and is travelling to the Hub.')}</p>
              )}

              {outsiderStatus === 'accepted' && !acceptedOutsiderByOther && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-medium text-[#15693b]">{donation.outsiderDeliveryTracking?.locationLabel || translate('Travelling to Hub')}</span>
                    <span className="font-mono text-[#1f1b16]">{donation.outsiderDeliveryTracking?.etaMinutes ?? 0} min · {donation.outsiderDeliveryTracking?.distanceRemainingKm ?? 0} km</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#efe9df] overflow-hidden">
                    <div className="h-full bg-[#15693b] transition-all duration-500" style={{ width: `${donation.outsiderDeliveryTracking?.progressPct ?? 8}%` }} />
                  </div>
                  <button
                    type="button"
                    disabled={(donation.outsiderDeliveryTracking?.progressPct ?? 0) < 100}
                    onClick={onConfirmOutsiderPickup}
                    className="pr-btn h-12 w-full px-4 rounded-xl bg-[#15693b] text-[#fdfbf7] text-sm font-semibold hover:bg-[#115530] disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
                  >
                    <CheckCircle className="w-4 h-4" weight="fill" aria-hidden="true" />
                    <span>{(donation.outsiderDeliveryTracking?.progressPct ?? 0) >= 100 ? translate('Got the food · Confirm handover') : translate('Arriving at Hub…')}</span>
                  </button>
                </div>
              )}

              {outsiderStatus === 'picked_up' && acceptedOutsiderByOther && (
                <p className="text-sm text-[#5e554a]">{translate('Another volunteer already accepted this outsider home delivery.')}</p>
              )}

              {outsiderStatus === 'picked_up' && !acceptedOutsiderByOther && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-medium text-[#15693b]">
                      {donation.outsiderDeliveryTracking?.locationLabel || `Delivering from ${donation.hubName}`}
                    </span>
                    <span className="font-mono text-[#1f1b16]">
                      {donation.outsiderDeliveryTracking?.etaMinutes ?? 0} min ·{' '}
                      {donation.outsiderDeliveryTracking?.distanceRemainingKm ?? 0} km
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#efe9df] overflow-hidden">
                    <div
                      className="h-full bg-[#15693b] transition-all duration-500"
                      style={{ width: `${donation.outsiderDeliveryTracking?.progressPct ?? 15}%` }}
                    />
                  </div>
                  {onCompleteOutsiderDelivery && (
                    <button
                      type="button"
                      disabled={(donation.outsiderDeliveryTracking?.progressPct ?? 0) < 100}
                      onClick={onCompleteOutsiderDelivery}
                      className="pr-btn h-11 w-full px-4 rounded-xl border border-[#15693b]/30 bg-[#15693b]/10 text-[#15693b] text-sm font-semibold hover:bg-[#15693b]/15 disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
                    >
                      <CheckCircle className="w-4 h-4" weight="fill" aria-hidden="true" />
                      <span>{copy.volunteerExtra.markHomeDeliveredBtn} ✓</span>
                    </button>
                  )}
                </div>
              )}

              {outsiderStatus === 'delivered' && (
                <div className="rounded-xl bg-[#15693b]/10 border border-[#15693b]/25 p-3.5 text-sm font-medium text-[#15693b] flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 shrink-0" weight="fill" aria-hidden="true" />
                  <span>{translate('Delivered safely to outsider doorstep!')}</span>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {isPendingHubAfterVolAccept && !acceptedByOtherVolunteer && (
        <LiveTrackerCard
          donation={donation}
          assignedVolunteer={assignedVolunteer}
          viewerRole="volunteer"
          onToggleRealGps={onToggleRealGps}
          gpsError={gpsError ? translate(gpsError) : undefined}
        />
      )}

      {/* Active Drive & Pickup Flow: Left card holds ONLY the map; Right card holds clock, steps, details & actions */}
      {showActiveDriveSplitCard && (
        <div className="pr-volunteer-drive-split w-full grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left card: Map only */}
          <div className="pr-volunteer-drive-left lg:col-span-5 min-w-0 rounded-2xl border border-[#1f1b16]/10 bg-[#e7ece8] overflow-hidden relative h-full">
            <iframe
              title={translate(`Active route for ${donation.title}`)}
              src={activeDriveMapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="w-full h-full border-0 block"
            />
            <a
              href={activeDriveDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute bottom-3.5 right-3.5 inline-flex h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-[#174a34] shadow-md hover:bg-[#f7f8f9]"
            >
              <NavigationArrow className="h-4 w-4" weight="fill" />{translate('Open Google Maps')}<ArrowSquareOut className="h-4 w-4" weight="bold" />
            </a>
          </div>

          {/* Right card: Clock + step bar + details + actions */}
          <div className="pr-volunteer-drive-right lg:col-span-7 min-w-0 rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] overflow-hidden flex flex-col justify-between h-full">
            <div className="bg-[#123f2d] text-[#f5f2e9] px-5 py-3 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
              <div className="min-w-0">
                <p className="text-base font-semibold text-[#68d5a0] truncate">
                  {activePhase === 'to_pickup'
                    ? 'Live · Going to pickup point'
                    : activePhase === 'pickup_check'
                    ? 'Step 2 · Pickup & Safety Verification'
                    : translate('Step 3 · Driving to Hub Drop-off')}
                </p>
                <p className="text-sm text-white/80 truncate mt-0.5">
                  {donation.portionsPosted} {translate('meals')} · {donation.title}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium shrink-0">
                <span
                  className={`rounded-full px-2.5 py-1 ${
                    activePhase === 'to_pickup'
                      ? 'bg-[#68d5a0] text-[#0c281c] font-semibold'
                      : 'bg-white/15 text-white/90'
                  }`}
                >
                  1. Go to Pickup
                </span>
                <span
                  className={`rounded-full px-2.5 py-1 ${
                    activePhase === 'pickup_check'
                      ? 'bg-[#68d5a0] text-[#0c281c] font-semibold'
                      : 'bg-white/15 text-white/90'
                  }`}
                >
                  2. Safety Check
                </span>
                <span
                  className={`rounded-full px-2.5 py-1 ${
                    activePhase === 'to_dropoff'
                      ? 'bg-[#68d5a0] text-[#0c281c] font-semibold'
                      : 'bg-white/15 text-white/90'
                  }`}
                >
                  3. Go to Hub
                </span>
              </div>
            </div>

            <div className="p-4 flex-1 flex flex-col justify-between gap-2.5 min-h-0">
              <div className="pr-volunteer-clock-wrap w-full shrink-0">
                <ClockBanner
                  clockState={donation.clockState}
                  minutesRemaining={donation.minutesRemaining}
                  safeUntilLabel={donation.safeUntilLabel}
                  okLabel={t.common.safeUntil}
                  compact
                />
              </div>

              {activePhase === 'pickup_check' ? (
                <div className="space-y-2.5 flex-1 flex flex-col justify-center min-h-0">
                  <div className="space-y-0.5">
                    <h2 className="text-lg font-semibold text-[#1f1b16]">
                      Confirm food condition at {donation.donorName}
                    </h2>
                    <p className="text-sm text-[#5e554a]">
                      {guide.pickupChecks}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={sealedChecked}
                      onClick={() => onToggleChecklist('containerSealed', !sealedChecked)}
                      className="w-full flex items-center gap-3 p-2.5 rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] hover:bg-[#efe9df] text-left cursor-pointer"
                    >
                      <span
                        className={`w-5 h-5 shrink-0 rounded flex items-center justify-center text-xs font-bold border ${
                          sealedChecked
                            ? 'bg-[#15693b] border-[#15693b] text-white'
                            : 'bg-white border-[#1f1b16]/30 text-transparent'
                        }`}
                      >
                        ✓
                      </span>
                      <span className="text-base text-[#1f1b16]">{translate('Containers are properly sealed and leak-free')}</span>
                    </button>

                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={freshChecked}
                      onClick={() => onToggleChecklist('looksSmellsNormal', !freshChecked)}
                      className="w-full flex items-center gap-3 p-2.5 rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] hover:bg-[#efe9df] text-left cursor-pointer"
                    >
                      <span
                        className={`w-5 h-5 shrink-0 rounded flex items-center justify-center text-xs font-bold border ${
                          freshChecked
                            ? 'bg-[#15693b] border-[#15693b] text-white'
                            : 'bg-white border-[#1f1b16]/30 text-transparent'
                        }`}
                      >
                        ✓
                      </span>
                      <span className="text-base text-[#1f1b16]">{translate('No obvious visual or smell concerns on inspection')}</span>
                    </button>

                    <div
                      role="status"
                      className="flex items-center gap-3 p-2.5 rounded-xl border border-[#15693b]/20 bg-[#15693b]/5"
                    >
                      <span
                        className={`w-5 h-5 shrink-0 rounded-full flex items-center justify-center text-xs font-bold ${
                          withinSafeTimeWindow ? 'bg-[#15693b] text-white' : 'bg-[#dc2626] text-white'
                        }`}
                        aria-label={withinSafeTimeWindow ? translate('Within safe time window') : translate('Outside safe time window')}
                      >
                        {withinSafeTimeWindow ? '✓' : '!'}
                      </span>
                      <span className="text-base text-[#1f1b16]">
                        {withinSafeTimeWindow
                          ? `Within safe time window · Safe until ${donation.safeUntilLabel}`
                          : translate('Safe time window has passed')}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5 flex-1 flex flex-col justify-center min-h-0">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="min-w-0 rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-3">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#15693b] flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 shrink-0" />
                        <span>{translate('Pickup point')}</span>
                      </p>
                      <p className="mt-1 text-base font-semibold text-[#1f1b16] truncate">
                        {donation.donorName}
                      </p>
                      <p className="text-sm text-[#5e554a] truncate">{donation.donorArea}</p>
                    </div>

                    <div className="min-w-0 rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-3">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#123f2d]">{translate('Destination hub')}</p>
                      <p className="mt-1 text-base font-semibold text-[#1f1b16] truncate">
                        {donation.hubName}
                      </p>
                      <p className="text-sm text-[#5e554a] truncate">{donation.hubArea}</p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-3 grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                    <div className="min-w-0">
                      <span className="text-[#5e554a] block">{translate('Meals')}</span>
                      <strong className="text-base text-[#1f1b16]">{donation.portionsPosted} {translate('portions')}</strong>
                    </div>
                    <div className="min-w-0">
                      <span className="text-[#5e554a] block">{translate('Estimated route')}</span>
                      <strong className="text-base text-[#1f1b16]">
                        {donation.liveTracking?.etaMinutes ?? donation.legEtaMinutes} min ·{' '}
                        {donation.liveTracking?.distanceRemainingKm ?? donation.legDistanceKm} km
                      </strong>
                    </div>
                    <div className="min-w-0">
                      <span className="text-[#5e554a] block">{translate('GPS status')}</span>
                      <strong className="text-base text-[#15693b]">
                        {donation.liveTracking?.usingRealGps ? translate('Live phone GPS on') : gpsError ? translate('Route estimate only') : translate('Route tracker active')}
                      </strong>
                    </div>
                  </div>

                  {gpsError && (
                    <p className="text-sm text-[#b45309] bg-[#fffbeb] border border-[#b45309]/20 rounded-xl px-3 py-2">
                      {gpsError}
                    </p>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5 pt-0.5 shrink-0 relative z-10">
                {activePhase === 'to_pickup' && (
                  <>
                    <button
                      type="button"
                      onClick={onToggleRealGps}
                      className="pr-btn h-11 px-4 rounded-xl border border-[#15693b]/30 bg-[#15693b]/10 text-[#15693b] text-sm font-medium hover:bg-[#15693b]/15 inline-flex items-center justify-center gap-2"
                    >
                      <Crosshair className="w-4 h-4" weight="bold" />
                      <span>
                        {donation.liveTracking?.usingRealGps
                          ? translate('Live Phone GPS On')
                          : translate('Use Live Phone GPS')}
                      </span>
                    </button>

                    {onArrivedAtPickup && (
                      <button
                        type="button"
                        onClick={onArrivedAtPickup}
                        className="pr-btn flex-1 h-11 px-5 rounded-xl bg-[#15693b] text-[#fdfbf7] text-sm font-medium hover:bg-[#115530] inline-flex items-center justify-center gap-2"
                      >
                        <CheckCircle className="w-4 h-4" weight="fill" />
                        <span>{translate('Arrived at Donor Location')}</span>
                      </button>
                    )}
                  </>
                )}

                {activePhase === 'pickup_check' && (
                  <>
                    {!donation.donorHandedOver && (
                      <p role="status" className="w-full rounded-xl border border-[#b45309]/25 bg-[#fffbeb] px-3 py-2 text-sm text-[#78350f]">
                        {translate('Waiting for the donor to confirm Handed over before pickup can begin.')}
                      </p>
                    )}
                    <button
                    type="button"
                    disabled={!allThreeChecked || !donation.donorHandedOver}
                    onClick={(event) => {
                      event.stopPropagation();
                      if (!allThreeChecked) return;
                      onStartDropoffDrive?.();
                    }}
                    className={`pr-btn pointer-events-auto w-full h-11 px-5 rounded-xl text-base font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      allThreeChecked && donation.donorHandedOver
                        ? 'bg-[#15693b] text-[#fdfbf7] hover:bg-[#115530]'
                        : 'bg-[#1f1b16]/10 text-[#5e554a] cursor-not-allowed'
                    }`}
                  >
                    <span>{translate('Start Drive to')} {donation.hubName}</span>
                    <ArrowRight className="w-5 h-5" weight="bold" aria-hidden="true" />
                  </button>
                  </>
                )}

                {activePhase === 'to_dropoff' && (
                  <button
                    type="button"
                    onClick={onCompleteDropoff}
                    className="pr-btn w-full h-11 px-5 rounded-xl bg-[#15693b] text-[#fdfbf7] text-base font-medium hover:bg-[#115530] inline-flex items-center justify-center gap-2"
                  >
                    <CheckCircle className="w-5 h-5" weight="fill" aria-hidden="true" />
                    <span>{translate('Complete Hub Drop-off')}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {acceptedByOtherVolunteer && !isAtOrPastHub && (
        <div className="w-full rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-2">
          <p className="text-lg font-medium text-[#1f1b16]">
            {translate('Delivery accepted by ')}{assignedVolunteer?.name || translate('another volunteer')}
          </p>
          <p className="text-base text-[#5e554a]">{translate('Another volunteer in the network already accepted this delivery ride and is handling pickup and drop-off.')}</p>
        </div>
      )}

      {isPlaceAccessible && isAwaitingReceiver && !isAtOrPastHub && (
        <div className="pr-volunteer-map-layout w-full">
          <NearbyDispatchMap
            mode={donation.hubAccepted === true ? 'volunteers' : 'hubs'}
            anchor={
              donation.hubAccepted === true
                ? getHubCoordinates(donation.hubName)
                : getPickupCoordinates(donation.donorName, donation.hubName)
            }
            placeLabel={donation.hubAccepted === true ? donation.hubArea : donation.donorArea}
            donationTitle={donation.title}
          />
          <div role="status" className="pr-volunteer-map-details rounded-2xl border border-[#b45309]/25 bg-[#fdfbf7] p-5">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-full bg-[#b45309]/15 text-[#a14d0a] flex items-center justify-center shrink-0">
                <BellRinging className="w-5 h-5" weight="fill" aria-hidden="true" />
              </span>
              <div className="min-w-0 space-y-1">
                <p className="text-base font-semibold text-[#78350f]">
                  {copy.volunteerExtra.waitingForHubNote}
                </p>
                <p className="text-lg font-semibold text-[#1f1b16]">
                  {donation.title}
                </p>
                <p className="text-sm text-[#5e554a]">
                  {donation.portionsPosted} meals · From {donation.donorName}
                </p>
              </div>
            </div>
            <div className="mt-5 border-t border-[#1f1b16]/10 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#8a6a3a]">{translate('Delivery details')}</p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-[#746b60]">{translate('Pickup area')}</p>
                  <p className="mt-1 truncate text-base font-semibold text-[#1f1b16]">{donation.donorArea}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-[#746b60]">{translate('Destination hub')}</p>
                  <p className="mt-1 truncate text-base font-semibold text-[#1f1b16]">{donation.hubName}</p>
                  <p className="truncate text-sm text-[#746b60]">{donation.hubArea}</p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[#5e554a]">
                {donation.hubName} is checking its meal requirements. The delivery request will appear here once the Hub accepts.
              </p>
            </div>
          </div>
        </div>
      )}

      {donation.stage === 'hub_rejected' && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-900">{guide.rejected}</p>
      )}
      {isAtOrPastHub && donation.stage !== 'hub_rejected' && !(outsiderStatus === 'requested' || outsiderStatus === 'accepted' || outsiderStatus === 'picked_up') && (
        <div className="w-full rounded-2xl border border-[#15693b]/25 bg-[#fdfbf7] p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#15693b]/10 text-[#15693b] flex items-center justify-center mx-auto">
            <CheckCircle className="w-7 h-7" weight="fill" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-2xl font-medium text-[#1f1b16]">
              {donation.volunteerUserId === currentUserId
                ? translate('Delivered! Ready for your next delivery') : guide.atHub}
            </h2>
            <p className="text-base text-[#5e554a] max-w-md mx-auto">
              {donation.title} · {donation.hubName}
            </p>
          </div>
        </div>
      )}

      {isBlocked && (
        <div className="w-full rounded-2xl border border-[#dc2626]/20 bg-[#fef2f2] p-6 text-[#7f1d1d] space-y-1">
          <p className="text-base font-medium flex items-center gap-2">
            <ShieldWarning className="w-5 h-5 text-[#dc2626]" weight="regular" />{translate('Food stopped by safety check')}</p>
          <p className="text-base">{translate('This food was not safe to share, so no trip is needed.')}</p>
        </div>
      )}

      {isEscalated && (
        <div className="w-full rounded-2xl border border-[#b45309]/20 bg-[#fffbeb] p-6 text-[#78350f] space-y-3">
          <p className="text-base font-medium flex items-center gap-2">
            <ShieldWarning className="w-5 h-5 text-[#b45309]" weight="regular" />{translate('Sent directly to Hub Helper')}</p>
          <p className="text-base leading-relaxed">
            Everyone was busy right now — no worries!{' '}
            <span className="font-medium">{donation.hubName}</span> {translate('will pick it up directly.')}
          </p>
          <button
            type="button"
            onClick={onGoToHub}
            className="pr-btn h-11 px-4 rounded-[10px] bg-[#a14d0a] text-[#fdfbf7] text-base font-medium hover:bg-[#853e08]"
          >{translate('Go to Hub view →')}</button>
        </div>
      )}

      {declinedByMe && !isAtOrPastHub && (
        <div
          role="status"
          className="w-full rounded-2xl border border-[#b45309]/25 bg-[#fff8e7] px-5 py-4 text-[#76520b]"
        >
          <p className="text-base font-semibold">{translate('Delivery declined')}</p>
          <p className="mt-1 text-sm">
            {translate('You declined this delivery. It is now available to other nearby helpers, and there is no penalty.')}
          </p>
        </div>
      )}

      {showOfferSplitCard && (
        <div className="pr-volunteer-offer-split w-full max-w-none grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left column: Map only */}
          <div className="pr-volunteer-offer-map-col lg:col-span-5 min-w-0 rounded-2xl border border-[#1f1b16]/10 bg-[#e7ece8] overflow-hidden relative h-full">
            <iframe
              title={translate(`Route from ${donation.donorName} to ${donation.hubName}`)}
              src={pickupToHubMapUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="w-full h-full border-0 block"
            />
            <a
              href={pickupToHubDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute bottom-3.5 right-3.5 inline-flex h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-[#174a34] shadow-md hover:bg-[#f7f8f9]"
            >
              <NavigationArrow className="h-4 w-4" weight="fill" />{translate('Open directions')}<ArrowSquareOut className="h-4 w-4" weight="bold" />
            </a>
          </div>

          {/* Right column: All other details in a full-height matching card */}
          <div className="pr-volunteer-offer-details-card lg:col-span-7 min-w-0 rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] overflow-hidden flex flex-col justify-between h-full">
            <div className="bg-[#123f2d] text-[#f5f2e9] px-5 py-3 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <p className="text-lg sm:text-xl font-semibold text-[#68d5a0] truncate">
                  {donation.portionsPosted} meals · {donation.title}
                </p>
                <p className="text-sm text-white/80 mt-0.5 truncate">{translate('Pickup and hub drop-off details')}</p>
              </div>
              <span className="rounded-full bg-white/15 px-3.5 py-1 text-sm font-medium text-white shrink-0">
                {donation.foodCategory}
              </span>
            </div>

            <div className="p-4 flex-1 flex flex-col justify-between gap-2.5 min-h-0">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-h-0">
                <div className="flex min-w-0 items-center gap-3 rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#15693b] text-sm font-bold text-white">
                    1
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#15693b]">{translate('Pickup point')}</p>
                    <p className="mt-0.5 truncate text-base font-semibold text-[#1f1b16]">
                      {donation.donorName}
                    </p>
                    <p className="truncate text-sm text-[#5e554a]">{donation.donorArea}</p>
                  </div>
                </div>

                <div className="flex min-w-0 items-center gap-3 rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#123f2d] text-sm font-bold text-white">
                    2
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#15693b]">{translate('Hub drop-off')}</p>
                    <p className="mt-0.5 truncate text-base font-semibold text-[#1f1b16]">
                      {donation.hubName}
                    </p>
                    <p className="truncate text-sm text-[#5e554a]">{donation.hubArea}</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#15693b]/20 bg-[#15693b]/5 px-4 py-2.5 text-sm sm:text-base shrink-0">
                <span className="inline-flex items-center gap-2 font-medium text-[#1f1b16]">
                  <Clock className="h-4 w-4 text-[#15693b] shrink-0" />
                  {donation.legEtaMinutes} min · {donation.legDistanceKm} km estimated route
                </span>
                <span className="font-semibold text-[#15693b]">
                  {t.common.safeUntil} {donation.deliverByLabel}
                </span>
              </div>

              <div className="rounded-xl border border-[#d6a83d]/40 bg-[#fff8e7] px-3.5 py-2 shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#76520b]">{translate('Earn care points')}</p>
                  <p className="text-base font-bold text-[#15693b]">Up to 20 pts</p>
                </div>
                <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                  <div className="rounded-lg bg-white/80 px-3 py-1.5 min-w-0">
                    <strong className="text-lg text-[#15693b]">+5</strong>
                    <span className="ml-1.5 text-[#1f1b16]">{translate('when you accept')}</span>
                  </div>
                  <div className="rounded-lg bg-white/80 px-3 py-1.5 min-w-0">
                    <strong className="text-lg text-[#15693b]">+15</strong>
                    <span className="ml-1.5 text-[#1f1b16]">{translate('after successful hub delivery')}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-h-0">
                <div className="min-w-0 rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-3 flex flex-col justify-center">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#5e554a]">{translate('Portion allocation')}</p>
                  <div className="mt-1.5 flex items-center justify-between gap-2 text-base">
                    <span className="text-[#5e554a]">{translate('For hub')}</span>
                    <strong className="text-[#1f1b16]">{donation.hubOwnPortions ?? 0} meals</strong>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2 text-base">
                    <span className="text-[#5e554a]">{translate('For neighbours')}</span>
                    <strong className="text-[#1f1b16]">{donation.outsiderPortionsAvailable ?? 0} meals</strong>
                  </div>
                </div>

                <div className="min-w-0 rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-3 flex flex-col justify-center">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#5e554a]">{translate('Food requirements')}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {donation.dietaryTags.length > 0 ? (
                      donation.dietaryTags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-white px-3 py-1 text-sm font-medium text-[#15693b] ring-1 ring-[#1f1b16]/10"
                        >
                          {tag.replace(/_/g, ' ')}
                        </span>
                      ))
                    ) : (
                      <span className="text-sm text-[#5e554a]">{translate('No special dietary tags listed')}</span>
                    )}
                  </div>
                </div>
              </div>

         {!isExpired && (
                <div className="flex flex-col sm:flex-row gap-3 pt-1 shrink-0">
                  <button
                    type="button"
                    onClick={onAcceptLeg}
                    className="pr-btn flex-1 h-12 px-5 rounded-xl bg-[#15693b] text-[#fdfbf7] !text-base !font-semibold hover:bg-[#115530] inline-flex items-center justify-center gap-2"
                  >
                    <HandHeart className="w-5 h-5 shrink-0" weight="regular" aria-hidden="true" />
                    <span>{translate('Accept Pickup & Delivery')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onDeclineLeg}
                    className="pr-btn relative z-30 pointer-events-auto h-12 px-5 rounded-xl border border-[#1f1b16]/15 bg-[#fdfbf7] text-[#1f1b16] !text-base !font-semibold hover:bg-[#efe9df] inline-flex items-center justify-center gap-2"
                  >
                    <XCircle className="w-5 h-5 text-[#5c5347] shrink-0" weight="regular" aria-hidden="true" />
                    <span>{translate('Decline')}</span>
                  </button>
                </div>
              )}

            </div>
          </div>
        </div>
      )}
    </div>
  );
};