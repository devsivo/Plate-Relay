import React, { useRef, useState } from 'react';
import {
  MapPin,
  Clock,
  CheckCircle,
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
  NavigationArrow,
  ArrowSquareOut,
} from '@phosphor-icons/react';
import type { RelayDonation, SurplusForecast, VolunteerCandidate } from '../types';
import type { TranslationPack } from '../data/translations';
import { ClockBanner } from './ClockBanner';
import { LiveTrackerCard } from './LiveTrackerCard';
import { UberMapDriveCard } from './UberMapDriveCard';
import { NearbyDispatchMap } from './NearbyDispatchMap';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  getHubCoordinates,
  getPickupCoordinates,
} from '../logic/location';
import { useScreenCardEffects } from '../logic/useScreenCardEffects';
import { useLanguageCopy } from '../logic/languageContext';

interface VolunteerScreenProps {
  t: TranslationPack;
  donation: RelayDonation | null;
  currentUserId?: string;
  accessibleInfo?: { accessible: boolean; distanceKm: number | null; reason?: string };
  userAreaLabel?: string;
  onOpenLocationModal?: () => void;
  volunteers: VolunteerCandidate[];
  forecasts: SurplusForecast[];
  pledgedForecastIds: string[];
  gpsError?: string | null;
  onToggleChecklist: (key: keyof RelayDonation['pickupChecklist']) => void;
  onAcceptLeg: () => void;
  onDeclineLeg: () => void;
  onArrivedAtPickup?: () => void;
  onStartDropoffDrive?: () => void;
  onCompleteDropoff: () => void;
  onMarkMessageRead: (messageId: string) => void;
  onAcceptOutsiderDelivery?: () => void;
  onDeclineOutsiderDelivery?: () => void;
  onCompleteOutsiderDelivery?: () => void;
  onMarkOutsiderMessageRead?: (messageId: string) => void;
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
}

export const VolunteerScreen: React.FC<VolunteerScreenProps> = ({
  t,
  donation,
  currentUserId,
  accessibleInfo,
  userAreaLabel,
  onOpenLocationModal,
  volunteers,
  forecasts,
  pledgedForecastIds,
  gpsError,
  onToggleChecklist,
  onAcceptLeg,
  onDeclineLeg,
  onArrivedAtPickup,
  onStartDropoffDrive,
  onCompleteDropoff,
  onAcceptOutsiderDelivery,
  onDeclineOutsiderDelivery,
  onCompleteOutsiderDelivery,
  onMarkOutsiderMessageRead,
  onToggleRealGps,
  onTogglePledge,
  onAddForecast,
  onAddVolunteer,
  onGoToDonor,
  onGoToHub,
}) => {
  const { copy } = useLanguageCopy();
  const screenRef = useRef<HTMLDivElement | null>(null);
  const [showExtras, setShowExtras] = useState(false);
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
      likelyPortions: 'Likely 10–15 meals',
      basisNote: 'Scheduled window',
    });
    setFcDonor('');
    setFcWindow('');
    setFcItem('');
    setShowAddForecast(false);
  };

  useScreenCardEffects(screenRef, [Boolean(donation), donation?.id, donation?.stage]);

  if (!donation) {
    return (
      <div ref={screenRef} className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-medium tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">
            {copy.volunteerExtra.title}
          </h1>
          <p className="text-sm text-[#5e554a] mt-1.5">{copy.volunteerExtra.subtitle}</p>
        </div>

        <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-8 text-center space-y-4">
          <p className="text-base font-medium text-[#1f1b16]">{copy.volunteerExtra.emptyTitle}</p>
          <p className="text-sm text-[#5e554a] max-w-md mx-auto">
            {copy.volunteerExtra.emptyBody}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onGoToDonor}
              className="pr-btn h-11 px-5 rounded-[10px] bg-[#15693b] text-[#fdfbf7] text-sm font-medium hover:bg-[#115530]"
            >
              {copy.volunteerExtra.shareInsteadBtn}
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

  const canAcceptLeg = allThreeChecked;

  const isPlaceAccessible =
    accessibleInfo?.accessible !== false ||
    Boolean(currentUserId && donation.volunteerUserId === currentUserId);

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
  const isOffered = donation.stage === 'offered_to_volunteer' && isHubAccepted;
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
      donation.declinedVolunteerIds.includes(`vol-user-${currentUserId}`)
  );
  const isAtOrPastHub =
    donation.stage === 'arrived_at_hub' ||
    donation.stage === 'hub_rejected' ||
    donation.stage === 'ready_for_neighbour' ||
    donation.stage === 'collected';

  const outsiderMessages = donation.outsiderDeliveryMessages || [];
  const latestOutsiderMessage = outsiderMessages[outsiderMessages.length - 1] || null;
  const outsiderStatus = donation.outsiderDeliveryStatus;
  const acceptedOutsiderByOther = Boolean(
    currentUserId &&
      outsiderStatus === 'picked_up' &&
      donation.outsiderDeliveryVolunteerUserId &&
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
  const outsiderHubCoords = getHubCoordinates(donation.hubName);
  const outsiderDestFallback = getPickupCoordinates('outsider-home', donation.hubName);
  const outsiderDestLat = donation.outsiderDeliveryLat ?? outsiderDestFallback.lat;
  const outsiderDestLng = donation.outsiderDeliveryLng ?? outsiderDestFallback.lng;
  const outsiderMapEmbedUrl = buildGoogleMapsEmbedUrl({
    originLat: donation.outsiderDeliveryTracking?.lat ?? outsiderHubCoords.lat,
    originLng: donation.outsiderDeliveryTracking?.lng ?? outsiderHubCoords.lng,
    destLat: outsiderDestLat,
    destLng: outsiderDestLng,
  });
  const outsiderMapDirUrl = buildGoogleMapsDirectionsUrl({
    originLat: donation.outsiderDeliveryTracking?.lat ?? outsiderHubCoords.lat,
    originLng: donation.outsiderDeliveryTracking?.lng ?? outsiderHubCoords.lng,
    destLat: outsiderDestLat,
    destLng: outsiderDestLng,
  });

  return (
    <div ref={screenRef} className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-medium tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">
            {copy.volunteerExtra.title}
          </h1>
          <p className="text-sm text-[#5e554a] mt-1.5">{copy.volunteerExtra.subtitle}</p>
        </div>

        <button
          type="button"
          aria-expanded={showAddVol}
          onClick={() => setShowAddVol((v) => !v)}
          className="pr-btn h-10 inline-flex items-center gap-2 px-3.5 rounded-[10px] border border-[#1f1b16]/10 bg-[#fdfbf7] text-xs font-medium text-[#1f1b16] hover:bg-[#efe9df]"
        >
          <UserPlus className="w-4 h-4 text-[#5c5347]" weight="regular" aria-hidden="true" />
          <span>{copy.volunteerExtra.joinHelperBtn}</span>
        </button>
      </div>

      {showAddVol && (
        <form
          onSubmit={handleCreateVolunteer}
          className="pr-card-reveal rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
        >
          <div className="sm:col-span-2 lg:col-span-2">
            <label htmlFor="add-vol-name" className="block text-xs font-medium text-[#5e554a] mb-1">
              {copy.volunteerExtra.yourNameLabel}
            </label>
            <input
              id="add-vol-name"
              type="text"
              value={volName}
              onChange={(e) => setVolName(e.target.value)}
              placeholder={copy.volunteerExtra.yourNamePlaceholder}
              className="w-full h-11 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] text-sm"
            />
          </div>
          <div>
            <label htmlFor="add-vol-vehicle" className="block text-xs font-medium text-[#5e554a] mb-1">
              {copy.volunteerExtra.travelByLabel}
            </label>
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
            <label htmlFor="add-vol-eta" className="block text-xs font-medium text-[#5e554a] mb-1">
              Minutes away
            </label>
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
              <span>Safety trained</span>
            </label>
            <button
              type="submit"
              className="pr-btn h-11 px-4 rounded-[10px] bg-[#15693b] text-[#fdfbf7] text-xs font-medium ml-auto"
            >
              {copy.volunteerExtra.saveHelperBtn}
            </button>
          </div>
        </form>
      )}

      {!isAtOrPastHub && (
        <ClockBanner
          clockState={donation.clockState}
          minutesRemaining={donation.minutesRemaining}
          safeUntilLabel={donation.safeUntilLabel}
          okLabel={t.common.safeUntil}
          compact
        />
      )}

      {!isPlaceAccessible && (
        <div
          role="status"
          className="rounded-2xl border border-[#b45309]/30 bg-[#fffbeb] p-6 space-y-3"
        >
          <p className="text-sm font-semibold text-[#78350f]">
            {copy.volunteerExtra.outsideAreaTitle}
          </p>
          <p className="text-xs text-[#5e554a] leading-relaxed">
            This surplus food was posted at <span className="font-medium text-[#1f1b16]">{donation.hubName}</span> ({donation.donorArea})
            {accessibleInfo?.distanceKm !== null && accessibleInfo?.distanceKm !== undefined
              ? `, ${accessibleInfo.distanceKm} km from ${userAreaLabel || 'your area'}`
              : ''}
            . Notifications and delivery requests only come when places are accessible within 4.5 km.
          </p>
          {onOpenLocationModal && (
            <button
              type="button"
              onClick={onOpenLocationModal}
              className="pr-btn h-10 px-4 rounded-xl border border-[#b45309]/30 bg-[#fdfbf7] text-xs font-medium text-[#78350f] hover:bg-[#fef3c7]"
            >
              {copy.volunteerExtra.switchLocationBtn}
            </button>
          )}
        </div>
      )}

      {isPlaceAccessible && latestOutsiderMessage && outsiderStatus && outsiderStatus !== 'none' && (
        <div
          className={`rounded-2xl border p-4 flex flex-wrap items-start justify-between gap-3 ${
            latestOutsiderMessage.read
              ? 'border-[#b45309]/20 bg-[#fdfbf7]'
              : 'border-[#b45309]/45 bg-[#fffbeb]'
          }`}
          role="status"
        >
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <span className="w-10 h-10 rounded-full bg-[#b45309] text-[#fdfbf7] flex items-center justify-center shrink-0">
              <BellRinging className="w-5 h-5" weight="fill" aria-hidden="true" />
            </span>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[#a14d0a]">
                  {latestOutsiderMessage.read
                    ? 'Outsider home delivery alert'
                    : 'New outsider delivery alert!'}
                </span>
                <span className="text-xs text-[#5c5347] font-mono">
                  {latestOutsiderMessage.timestamp}
                </span>
              </div>
              <p className="text-sm font-medium text-[#1f1b16]">{latestOutsiderMessage.title}</p>
              <p className="text-xs text-[#5e554a] leading-relaxed">{latestOutsiderMessage.body}</p>
            </div>
          </div>
          {!latestOutsiderMessage.read && onMarkOutsiderMessageRead && (
            <button
              type="button"
              onClick={() => onMarkOutsiderMessageRead(latestOutsiderMessage.id)}
              className="h-9 px-3 rounded-lg border border-[#b45309]/25 bg-[#fdfbf7] text-xs font-medium text-[#a14d0a] shrink-0"
            >
              Got it
            </button>
          )}
        </div>
      )}

      {isPlaceAccessible && outsiderStatus && outsiderStatus !== 'none' && !isExpired && (
        <div className="pr-card-reveal rounded-2xl border border-[#b45309]/30 bg-[#fdfbf7] overflow-hidden">
          <div className="bg-[#1c1a18] text-[#efe9de] px-6 py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <NavigationArrow className="w-4 h-4 text-[#fbbf24]" weight="fill" aria-hidden="true" />
              <span className="text-sm font-medium">
                {outsiderStatus === 'delivered'
                  ? 'Outsider Home Delivery Completed'
                  : outsiderStatus === 'picked_up'
                  ? 'Driving Hub → Outsider Drop-off'
                  : 'Optional Home Delivery · Hub → Outsider'}
              </span>
            </div>
            <span className="text-xs font-mono text-[#aaa398]">
              {donation.requestedPortions || donation.outsiderPortionsAvailable || donation.portionsPosted}{' '}
              meals
            </span>
          </div>

          <div className="p-6 space-y-4">
            <p className="text-xs text-[#5e554a] leading-relaxed">
              Food Receiver cannot travel to collect their reserved meals. Pick up from{' '}
              <span className="font-medium text-[#1f1b16]">{donation.hubName}</span> and deliver to{' '}
              <span className="font-medium text-[#1f1b16]">
                {donation.outsiderDeliveryArea || 'Outsider drop-off point'}
              </span>
              .
            </p>

            {outsiderStatus === 'requested' && onAcceptOutsiderDelivery && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={onAcceptOutsiderDelivery}
                  className="pr-btn h-12 px-5 rounded-xl bg-[#15693b] text-[#fdfbf7] text-sm font-medium hover:bg-[#115530] flex items-center justify-center gap-2"
                >
                  <HandHeart className="w-5 h-5" weight="regular" aria-hidden="true" />
                  <span>Accept Home Delivery</span>
                </button>
                {onDeclineOutsiderDelivery && (
                  <button
                    type="button"
                    onClick={onDeclineOutsiderDelivery}
                    className="pr-btn h-12 px-5 rounded-xl border border-[#1f1b16]/15 bg-[#fdfbf7] text-[#1f1b16] text-sm font-medium hover:bg-[#efe9df] flex items-center justify-center gap-2"
                  >
                    <XCircle className="w-5 h-5 text-[#5c5347]" weight="regular" aria-hidden="true" />
                    <span>Deny</span>
                  </button>
                )}
              </div>
            )}

            {outsiderStatus === 'picked_up' && acceptedOutsiderByOther && (
              <p className="text-xs text-[#5e554a]">
                Another volunteer already accepted this outsider home delivery.
              </p>
            )}

            {outsiderStatus === 'picked_up' && !acceptedOutsiderByOther && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#15693b]">
                    {donation.outsiderDeliveryTracking?.locationLabel ||
                      `Delivering from ${donation.hubName}`}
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

                <div className="rounded-xl overflow-hidden border border-[#1f1b16]/15 bg-[#efe9df]">
                  <iframe
                    title="Google Maps route from Hub to Outsider"
                    src={outsiderMapEmbedUrl}
                    className="w-full h-56 border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={outsiderMapDirUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pr-btn h-11 px-4 rounded-xl bg-[#15693b] text-[#fdfbf7] text-xs font-medium inline-flex items-center gap-2 hover:bg-[#115530]"
                  >
                    <NavigationArrow className="w-4 h-4" weight="fill" aria-hidden="true" />
                    <span>Open Google Maps ({donation.hubName} → Outsider)</span>
                    <ArrowSquareOut className="w-4 h-4" weight="regular" aria-hidden="true" />
                  </a>

                  {onCompleteOutsiderDelivery && (
                    <button
                      type="button"
                      onClick={onCompleteOutsiderDelivery}
                      className="pr-btn h-11 px-4 rounded-xl border border-[#15693b]/30 bg-[#15693b]/10 text-[#15693b] text-xs font-medium hover:bg-[#15693b]/15 inline-flex items-center gap-2"
                    >
                      <CheckCircle className="w-4 h-4" weight="fill" aria-hidden="true" />
                      <span>{copy.volunteerExtra.markHomeDeliveredBtn} ✓</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {outsiderStatus === 'delivered' && (
              <div className="rounded-xl bg-[#15693b]/10 border border-[#15693b]/25 p-3 text-xs font-medium text-[#15693b] flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0" weight="fill" aria-hidden="true" />
                <span>Delivered safely to outsider doorstep!</span>
              </div>
            )}
          </div>
        </div>
      )}

      {(isPendingHubAfterVolAccept && !acceptedByOtherVolunteer) && (
        <LiveTrackerCard
          donation={donation}
          assignedVolunteer={assignedVolunteer}
          viewerRole="volunteer"
          onToggleRealGps={onToggleRealGps}
          gpsError={gpsError}
        />
      )}

      {isPickedUp &&
        !isExpired &&
        !acceptedByOtherVolunteer &&
        donation.deliveryPhase !== 'pickup_check' && (
          <UberMapDriveCard
            donation={donation}
            phase={donation.deliveryPhase || 'to_pickup'}
            onToggleRealGps={onToggleRealGps}
            gpsError={gpsError}
          />
        )}

      {acceptedByOtherVolunteer && !isAtOrPastHub && (
        <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-2">
          <p className="text-base font-medium text-[#1f1b16]">
            Delivery accepted by {assignedVolunteer?.name || 'another volunteer'}
          </p>
          <p className="text-sm text-[#5e554a]">
            Another volunteer in the network already accepted this delivery ride and is handling pickup and drop-off.
          </p>
        </div>
      )}

      {isPlaceAccessible && isAwaitingReceiver && !isAtOrPastHub && (
        <div
          role="status"
          className="rounded-2xl border border-[#b45309]/25 bg-[#fdfbf7] p-6 space-y-3"
        >
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-full bg-[#b45309]/15 text-[#a14d0a] flex items-center justify-center shrink-0">
              <BellRinging className="w-5 h-5" weight="fill" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <p className="text-sm font-medium text-[#78350f]">
                {copy.volunteerExtra.waitingForHubNote}
              </p>
              <p className="text-sm text-[#1f1b16]">
                <span className="font-medium">{donation.title}</span> ({donation.portionsPosted} meals from{' '}
                {donation.donorName})
              </p>
              <p className="text-xs text-[#5e554a] leading-relaxed">
                {donation.hubName} is checking how many meals it needs for its own first. As soon as the Hub accepts, your Hub delivery ride request will appear right here!
              </p>
            </div>
          </div>
          <NearbyDispatchMap
            mode={donation.hubAccepted === true ? 'volunteers' : 'hubs'}
            anchor={donation.hubAccepted === true ? getHubCoordinates(donation.hubName) : getPickupCoordinates(donation.donorName, donation.hubName)}
            placeLabel={donation.hubAccepted === true ? donation.hubArea : donation.donorArea}
            donationTitle={donation.title}
          />
        </div>
      )}

      {isAtOrPastHub && (
        <div className="rounded-2xl border border-[#15693b]/25 bg-[#fdfbf7] p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#15693b]/10 text-[#15693b] flex items-center justify-center mx-auto">
            <CheckCircle className="w-7 h-7" weight="fill" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-medium text-[#1f1b16]">
              Delivered! Ready for your next delivery
            </h2>
            <p className="text-sm text-[#5e554a] max-w-md mx-auto">
              You delivered {donation.title} safely to {donation.hubName}. New pickup alerts will appear here right away when more food is shared.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onGoToHub}
              className="pr-btn h-11 px-5 rounded-[10px] bg-[#15693b] text-[#fdfbf7] text-sm font-medium hover:bg-[#115530]"
            >
              Open Hub view →
            </button>
            <button
              type="button"
              onClick={onGoToDonor}
              className="pr-btn h-11 px-5 rounded-[10px] border border-[#1f1b16]/15 bg-[#fdfbf7] text-[#1f1b16] text-sm font-medium hover:bg-[#efe9df]"
            >
              Share food instead
            </button>
          </div>
        </div>
      )}

      {isBlocked && (
        <div className="rounded-2xl border border-[#dc2626]/20 bg-[#fef2f2] p-6 text-[#7f1d1d] space-y-1">
          <p className="text-sm font-medium flex items-center gap-2">
            <ShieldWarning className="w-4 h-4 text-[#dc2626]" weight="regular" />
            Food stopped by safety check
          </p>
          <p className="text-sm">This food was not safe to share, so no trip is needed.</p>
        </div>
      )}

      {isEscalated && (
        <div className="rounded-2xl border border-[#b45309]/20 bg-[#fffbeb] p-6 text-[#78350f] space-y-3">
          <p className="text-sm font-medium flex items-center gap-2">
            <ShieldWarning className="w-4 h-4 text-[#b45309]" weight="regular" />
            Sent directly to Hub Helper
          </p>
          <p className="text-sm leading-relaxed">
            Everyone was busy right now — no worries!{' '}
            <span className="font-medium">{donation.hubName}</span> will pick it up directly.
          </p>
          <button
            type="button"
            onClick={onGoToHub}
            className="pr-btn h-11 px-4 rounded-[10px] bg-[#a14d0a] text-[#fdfbf7] text-sm font-medium hover:bg-[#853e08]"
          >
            Go to Hub view →
          </button>
        </div>
      )}

      {isPlaceAccessible &&
        !donation.volunteerAccepted &&
        !isBlocked &&
        !isEscalated &&
        !isSearching &&
        !isAtOrPastHub &&
        !isAwaitingReceiver &&
        !acceptedByOtherVolunteer && (
        <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] overflow-hidden">
          {/* Detailed pickup-to-hub delivery card */}
          <div className="overflow-hidden bg-[#123f2d] text-[#f5f2e9]">
            <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#68d5a0]">
                  {donation.portionsPosted} meals · {donation.title}
                </p>
                <p className="mt-1 text-[11px] text-white/65">
                  Pickup and hub drop-off details
                </p>
              </div>
              <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium text-white/85">
                {donation.foodCategory}
              </span>
            </div>

            <div className="relative h-48 w-full border-y border-white/10 bg-[#e7ece8] sm:h-56">
              <iframe
                title={`Route from ${donation.donorName} to ${donation.hubName}`}
                src={pickupToHubMapUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="absolute inset-0 h-full w-full border-0"
              />
              <a
                href={pickupToHubDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute bottom-3 right-3 inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-xs font-semibold text-[#174a34] shadow-lg"
              >
                <NavigationArrow className="h-4 w-4" weight="fill" />
                Open directions
                <ArrowSquareOut className="h-3.5 w-3.5" weight="bold" />
              </a>
            </div>

            <div className="grid grid-cols-1 gap-4 px-5 py-4 sm:grid-cols-2 sm:px-6">
              <div className="flex min-w-0 gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1b7048] text-xs font-bold">1</span>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#79d7a8]">Pickup point</p>
                  <p className="mt-1 truncate text-sm font-semibold">{donation.donorName}</p>
                  <p className="mt-0.5 truncate text-xs text-white/65">{donation.donorArea}</p>
                </div>
              </div>
              <div className="flex min-w-0 gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-[#174a34]">2</span>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#79d7a8]">Hub drop-off</p>
                  <p className="mt-1 truncate text-sm font-semibold">{donation.hubName}</p>
                  <p className="mt-0.5 truncate text-xs text-white/65">{donation.hubArea}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-3 text-xs sm:px-6">
              <span className="inline-flex items-center gap-2 font-medium text-white/85">
                <Clock className="h-4 w-4 text-[#68d5a0]" />
                {donation.legEtaMinutes} min · {donation.legDistanceKm} km estimated route
              </span>
              <span className="font-semibold text-[#68d5a0]">Safe until {donation.deliverByLabel}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 sm:p-6">
            <div className="rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#756b5e]">Portion allocation</p>
              <div className="mt-2 flex items-center justify-between gap-3 text-sm">
                <span className="text-[#5e554a]">For hub</span>
                <strong className="text-[#1f1b16]">{donation.hubOwnPortions ?? 0} meals</strong>
              </div>
              <div className="mt-1 flex items-center justify-between gap-3 text-sm">
                <span className="text-[#5e554a]">For neighbours</span>
                <strong className="text-[#1f1b16]">{donation.outsiderPortionsAvailable ?? 0} meals</strong>
              </div>
            </div>
            <div className="rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#756b5e]">Food requirements</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {donation.dietaryTags.length > 0 ? donation.dietaryTags.map((tag) => (
                  <span key={tag} className="rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-[#355b46] ring-1 ring-[#1f1b16]/10">
                    {tag.replace(/_/g, ' ')}
                  </span>
                )) : (
                  <span className="text-xs text-[#5e554a]">No special dietary tags listed</span>
                )}
              </div>
            </div>
          </div>

          <div className="p-6 space-y-5">
            {isOffered && !isExpired && isPendingHubAfterVolAccept && (
              <div className="rounded-xl border border-[#b45309]/25 bg-[#fffbeb] p-4 space-y-3">
                <p className="text-sm font-medium text-[#78350f]">
                  Ride accepted · Waiting for Hub approval
                </p>
                <p className="text-xs text-[#5e554a] leading-relaxed">
                  You passed the AI food check and accepted this ride. Live delivery tracking will start as soon as <span className="font-medium text-[#1f1b16]">{donation.hubName}</span> accepts the batch.
                </p>
                <button
                  type="button"
                  onClick={onGoToHub}
                  className="pr-btn h-10 px-4 rounded-[10px] border border-[#15693b]/25 bg-[#fdfbf7] text-[#15693b] text-xs font-medium hover:bg-[#efe9df]"
                >
                  Open Hub view →
                </button>
              </div>
            )}

            {isOffered && !isExpired && !isPendingHubAfterVolAccept && declinedByMe && (
              <div role="status" className="rounded-xl border border-[#1f1b16]/15 bg-[#efe9df] p-4 text-xs text-[#5e554a]">
                You declined this delivery (zero penalty). It stays open for other nearby volunteers in the relay network.
              </div>
            )}

            {isOffered && !isExpired && !isPendingHubAfterVolAccept && !declinedByMe && (
              <div className="space-y-3">
                <p className="text-xs text-[#5e554a]">
                  Accept this delivery to start Google Maps navigation to{' '}
                  <span className="font-medium text-[#1f1b16]">{donation.donorName}</span> (pickup)
                  and then{' '}
                  <span className="font-medium text-[#1f1b16]">{donation.hubName}</span> (delivery).
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={onAcceptLeg}
                    className="pr-btn h-14 px-5 rounded-xl text-sm font-medium flex items-center justify-center gap-2 bg-[#15693b] text-[#fdfbf7] hover:bg-[#115530]"
                  >
                    <HandHeart className="w-5 h-5" weight="regular" aria-hidden="true" />
                    <span>{copy.volunteerExtra.acceptRideBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onDeclineLeg}
                    className="pr-btn h-14 px-5 rounded-xl border border-[#1f1b16]/15 bg-[#fdfbf7] text-[#1f1b16] text-sm font-medium hover:bg-[#efe9df] flex items-center justify-center gap-2"
                  >
                    <XCircle className="w-5 h-5 text-[#5c5347]" weight="regular" aria-hidden="true" />
                    <span>{copy.volunteerExtra.declineRideBtn}</span>
                  </button>
                </div>
              </div>
            )}

            {isExpired && !isAtOrPastHub && (
              <div role="alert" className="rounded-lg bg-[#fef2f2] border border-[#dc2626]/20 p-3 text-xs text-[#7f1d1d]">
                Time ran out on the Safe-Until Clock — do not pick up or deliver this batch.
              </div>
            )}

            {isPickedUp && !isExpired && (
              <div className="space-y-4">
                {(donation.deliveryPhase || 'to_pickup') === 'to_pickup' && (
                  <div className="space-y-3">
                    <div className="rounded-xl bg-[#efe9df] border border-[#1f1b16]/10 p-4 text-sm text-[#1f1b16] flex items-center gap-2.5">
                      <MapPin className="w-5 h-5 text-[#15693b] shrink-0" weight="regular" aria-hidden="true" />
                      <span>
                        Drive to pickup point at{' '}
                        <span className="font-medium">{donation.donorName}</span>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={onArrivedAtPickup}
                      className="pr-btn w-full h-14 px-5 rounded-xl bg-[#15693b] text-[#fdfbf7] text-base font-medium hover:bg-[#115530] flex items-center justify-center gap-2"
                    >
                      <span>{copy.volunteerExtra.arrivedPickupBtn}</span>
                      <ArrowRight className="w-5 h-5" weight="regular" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {donation.deliveryPhase === 'pickup_check' && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-[#1f1b16]">
                        {copy.volunteerExtra.stepPickupTitle}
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
                          <label
                            key={item.key}
                            className={`h-12 w-full flex items-center gap-3 px-4 rounded-[10px] border text-left text-sm transition-colors cursor-pointer ${
                              checked
                                ? 'border-[#15693b]/35 bg-[#15693b]/5 text-[#1f1b16]'
                                : 'border-[#1f1b16]/10 bg-[#f7f4ee] text-[#1f1b16] hover:bg-[#efe9df]'
                            } ${isAtOrPastHub || isExpired ? 'opacity-60 cursor-not-allowed' : ''}`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={isAtOrPastHub || isExpired}
                              onChange={() => onToggleChecklist(item.key)}
                              className="h-5 w-5 shrink-0 accent-[#15693b] cursor-pointer disabled:cursor-not-allowed"
                            />
                            <span>{item.label}</span>
                          </label>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      disabled={!canAcceptLeg || !donation.donorHandedOver || Boolean(donation.volunteerPickedUp)}
                      onClick={onStartDropoffDrive}
                      className={`pr-btn w-full h-14 px-5 rounded-xl text-base font-medium flex items-center justify-center gap-2 ${
                        canAcceptLeg
                          ? 'bg-[#15693b] text-[#fdfbf7] hover:bg-[#115530]'
                          : 'bg-[#efe9df] text-[#5c5347] cursor-not-allowed'
                      }`}
                    >
                      <span>{donation.volunteerPickedUp ? 'Picked up ✓' : 'Picked up'}</span>
                      <ArrowRight className="w-5 h-5" weight="regular" aria-hidden="true" />
                    </button>
                    {(!canAcceptLeg || !donation.donorHandedOver) && (
                      <p className="text-xs text-[#5e554a] text-center">
                        Wait for the donor to confirm handover, then tick all 3 pickup checks to enable Picked up.
                      </p>
                    )}
                  </div>
                )}

                {donation.deliveryPhase === 'to_dropoff' && (
                  <div className="space-y-3">
                    <div className="rounded-xl bg-[#efe9df] border border-[#1f1b16]/10 p-4 text-sm text-[#1f1b16] flex items-center gap-2.5">
                      <MapPin className="w-5 h-5 text-[#15693b] shrink-0" weight="regular" aria-hidden="true" />
                      <span>
                        Drive food to delivery point{' '}
                        <span className="font-medium">{donation.hubName}</span>
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={isExpired || Boolean(donation.volunteerHandedOff)}
                      onClick={onCompleteDropoff}
                      className={`pr-btn w-full h-14 px-5 rounded-xl text-base font-medium flex items-center justify-center gap-2 ${
                        !isExpired
                          ? 'bg-[#15693b] text-[#fdfbf7] hover:bg-[#115530]'
                          : 'bg-[#efe9df] text-[#5c5347] cursor-not-allowed'
                      }`}
                    >
                      <span>{donation.volunteerHandedOff ? 'Handed off ✓' : 'Handed off'}</span>
                      <ArrowRight className="w-5 h-5" weight="regular" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {isAtOrPastHub && (
              <div className="space-y-3">
                <p className="rounded-xl bg-[#efe9df] p-4 text-sm text-[#1f1b16]">
                  Great job! Delivered to {donation.hubName}. Your volunteer hours update when the Hub Helper confirms.
                </p>
                <button
                  type="button"
                  onClick={onGoToHub}
                  className="pr-btn w-full h-11 px-4 rounded-[10px] border border-[#15693b]/25 bg-[#15693b]/10 text-[#15693b] text-sm font-medium hover:bg-[#15693b]/15"
                >
                  Open Hub view →
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {isPlaceAccessible &&
        donation.volunteerAccepted &&
        !acceptedByOtherVolunteer &&
        !isBlocked &&
        !isEscalated &&
        !isSearching &&
        !isAtOrPastHub && (
          (donation.deliveryPhase === 'pickup_check' || donation.deliveryPhase === 'to_dropoff') && (
          <section aria-label="Delivery location" className="grid grid-cols-1 gap-3">
            {donation.deliveryPhase === 'pickup_check' && (
              <article className="rounded-2xl border border-[#15693b]/20 bg-[#fdfbf7] p-5 space-y-3">
                <div className="flex items-center gap-2 text-[#15693b]">
                  <MapPin className="h-5 w-5" weight="fill" aria-hidden="true" />
                  <p className="text-xs font-semibold uppercase tracking-wider">Pickup location</p>
                </div>
                <div className="space-y-1">
                  <p className="text-base font-semibold text-[#1f1b16]">{donation.donorName}</p>
                  <p className="text-sm text-[#5e554a]">{donation.donorArea}</p>
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${pickupPointCoords.lat},${pickupPointCoords.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#15693b] px-4 text-xs font-semibold text-white hover:bg-[#115530]"
                >
                  <NavigationArrow className="h-4 w-4" weight="fill" aria-hidden="true" />
                  Open pickup in Maps
                  <ArrowSquareOut className="h-3.5 w-3.5" weight="bold" aria-hidden="true" />
                </a>
              </article>
            )}
            {donation.deliveryPhase === 'to_dropoff' && (
              <article className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-5 space-y-3">
                <div className="flex items-center gap-2 text-[#15693b]">
                  <MapPin className="h-5 w-5" weight="fill" aria-hidden="true" />
                  <p className="text-xs font-semibold uppercase tracking-wider">Hub drop-off location</p>
                </div>
                <div className="space-y-1">
                  <p className="text-base font-semibold text-[#1f1b16]">{donation.hubName}</p>
                  <p className="text-sm text-[#5e554a]">{donation.hubArea}</p>
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${hubPointCoords.lat},${hubPointCoords.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#15693b] px-4 text-xs font-semibold text-white hover:bg-[#115530]"
                >
                  <NavigationArrow className="h-4 w-4" weight="fill" aria-hidden="true" />
                  Open Hub in Maps
                  <ArrowSquareOut className="h-3.5 w-3.5" weight="bold" aria-hidden="true" />
                </a>
              </article>
            )}
          </section>
          )
        )}

      {/* Collapsible Secondary Info: Other Helpers & Upcoming Schedule */}
      <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-5">
        <button
          type="button"
          aria-expanded={showExtras}
          onClick={() => setShowExtras((v) => !v)}
          className="w-full flex items-center justify-between text-sm font-medium text-[#1f1b16]"
        >
          <span>{copy.volunteerExtra.extrasToggle}</span>
          {showExtras ? (
            <CaretUp className="w-4 h-4 text-[#5c5347]" weight="regular" aria-hidden="true" />
          ) : (
            <CaretDown className="w-4 h-4 text-[#5c5347]" weight="regular" aria-hidden="true" />
          )}
        </button>

        {showExtras && (
          <div className="mt-4 pt-4 border-t border-[#1f1b16]/10 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <h3 className="text-xs font-medium text-[#5e554a]">Who gets asked first</h3>
              {volunteers.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-[#f7f4ee] border border-[#1f1b16]/10"
                >
                  <span className="font-medium text-[#1f1b16]">
                    {v.name} ({v.etaMinutes}m)
                  </span>
                  <span className={`font-mono ${v.eligible ? 'text-[#15693b]' : 'text-[#5c5347]'}`}>
                    {v.eligible ? copy.volunteerExtra.readyLabel : v.ineligibleReason}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-medium text-[#5e554a] flex items-center gap-1.5">
                  <CalendarCheck className="w-4 h-4" weight="regular" aria-hidden="true" />
                  <span>Expected food later</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddForecast((v) => !v)}
                  className="h-8 px-2.5 rounded-lg bg-[#efe9df] text-xs font-medium text-[#1f1b16] inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" weight="regular" aria-hidden="true" />
                  <span>Add</span>
                </button>
              </div>

              {showAddForecast && (
                <form onSubmit={handleCreateForecast} className="p-3 rounded-xl bg-[#f7f4ee] border border-[#1f1b16]/10 space-y-2">
                  <input
                    type="text"
                    value={fcDonor}
                    onChange={(e) => setFcDonor(e.target.value)}
                    placeholder="Kitchen name"
                    aria-label="Kitchen name"
                    className="w-full h-9 px-3 rounded-lg border border-[#1f1b16]/15 bg-[#fdfbf7] text-xs"
                  />
                  <input
                    type="text"
                    value={fcWindow}
                    onChange={(e) => setFcWindow(e.target.value)}
                    placeholder="When (e.g. Fridays 8 pm)"
                    aria-label="Expected time"
                    className="w-full h-9 px-3 rounded-lg border border-[#1f1b16]/15 bg-[#fdfbf7] text-xs"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={fcItem}
                      onChange={(e) => setFcItem(e.target.value)}
                      placeholder="Food item"
                      aria-label="Food item"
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

              {forecasts.length === 0 ? (
                <p className="text-xs text-[#5e554a]">{copy.volunteerExtra.noForecasts}</p>
              ) : (
                forecasts.map((fc) => {
                  const pledged = pledgedForecastIds.includes(fc.id);
                  return (
                    <div
                      key={fc.id}
                      className="p-3 rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#1f1b16]">{fc.donorName}</p>
                        <p className="text-[11px] text-[#5e554a]">{fc.typicalWindow}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onTogglePledge(fc.id)}
                        className={`pr-btn shrink-0 h-9 px-3 rounded-lg text-xs font-medium border ${
                          pledged
                            ? 'bg-[#15693b] text-[#fdfbf7] border-[#15693b]'
                            : 'bg-[#fdfbf7] text-[#1f1b16] border-[#1f1b16]/15'
                        }`}
                      >
                        {pledged ? copy.volunteerExtra.canHelpActive : copy.volunteerExtra.canHelpBtn}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
