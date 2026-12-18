import { ActionStatusBanner, RelayGuide } from './RelayGuide';
import { relayGuide } from '../data/relayGuide';
import React, { useRef, useState } from 'react';
import {
  MapPin,
  Clock,
  CheckCircle,
  ArrowsLeftRight,
  CaretDown,
  CaretUp,
  NavigationArrow,
  Crosshair,
} from '@phosphor-icons/react';
import type { DietaryTag, RelayDonation, VolunteerCandidate } from '../types';
import type { TranslationPack } from '../data/translations';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  getHubCoordinates,
  hasLocationArrived,
} from '../logic/location';
import { LiveTrackerCard } from './LiveTrackerCard';
import { useScreenCardEffects } from '../logic/useScreenCardEffects';
import { NumberRangeError } from './NumberRangeError';
import { wholeNumber } from '../logic/numberInputs';
import { useLanguageCopy } from '../logic/languageContext';
import { canReserve } from '../logic/relayTasks';
import { getAvailableReceiverPortions, getHomeDeliveryPass, getReceiverPlatePass, isOpenPlatePass, isWithCourier } from '../logic/platePass';

interface NeighbourScreenProps {
  t: TranslationPack;
  donation: RelayDonation | null;
  currentUserId?: string;
  accessibleInfo?: { accessible: boolean; distanceKm: number | null; reason?: string };
  userAreaLabel?: string;
  assignedVolunteer: VolunteerCandidate | null;
  neighbourDietaryPrefs: DietaryTag[];
  onClearDietaryPrefs: () => void;
  onToggleDietaryPref: (tag: DietaryTag) => void;
  onMarkOnMyWay: () => void;
  onAcceptPortion?: (decision: 'accepted_full' | 'accepted_small', customSmallPortions?: number) => void;
  onRequestOutsiderDelivery?: (coords?: { lat?: number; lng?: number; areaNote?: string }) => void;
  onPassItOn: () => void;
  onShareFood?: () => void;
}

const ALL_DIETARY: DietaryTag[] = ['Veg', 'Non-Veg', 'Halal', 'No Beef', 'No Pork', 'Dairy-Free'];

export const NeighbourScreen: React.FC<NeighbourScreenProps> = ({
  t,
  donation,
  currentUserId,
  accessibleInfo,
  userAreaLabel,
  assignedVolunteer,
  neighbourDietaryPrefs,
  onClearDietaryPrefs,
  onToggleDietaryPref,
  onMarkOnMyWay,
  onAcceptPortion,
  onRequestOutsiderDelivery,
  onPassItOn,
  onShareFood,
}) => {
  const { copy, translate, language } = useLanguageCopy();
  const guide = relayGuide[language];
  const screenRef = useRef<HTMLDivElement | null>(null);
  const focusAfterReservation = useRef<string | null>(null);
  const [showDietFilter, setShowDietFilter] = useState(false);
  const [mealQuantity, setMealQuantity] = useState({ donationId: '', input: '1' });
  const [outsiderCoords, setOutsiderCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [deliveryAreaNote, setDeliveryAreaNote] = useState('');
  const [showDeliveryForm, setShowDeliveryForm] = useState(false);
  const [outsiderGpsStatus, setOutsiderGpsStatus] = useState<string | null>(null);

  useScreenCardEffects(screenRef, [Boolean(donation), donation?.id, donation?.stage, donation?.receiverDecision]);

  if (!donation) {
    return (
      <div ref={screenRef} className="pr-role-screen pr-role-screen--receiver mx-auto space-y-6">
        <h1 className="text-3xl font-medium tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">
          {copy.neighbourExtra.title}
        </h1>
        <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-8 text-center space-y-4">
          <p className="text-lg font-semibold text-[#1f1b16]">{copy.neighbourExtra.emptyTitle}</p>
          <p className="text-sm text-[#5e554a] max-w-md mx-auto">
            {copy.neighbourExtra.emptyBody}
          </p>
          <p className="text-xs text-[#6d6255] max-w-md mx-auto">
            {translate('Meals appear here as soon as a donor shares food and a local hub confirms arrival.')}
          </p>
          {onShareFood && (
            <div className="pt-1 flex justify-center">
              <button
                type="button"
                onClick={onShareFood}
                className="pr-btn min-h-10 px-5 rounded-xl bg-[#15693b] text-[#fdfbf7] text-sm font-semibold hover:bg-[#115530] cursor-pointer"
              >
                {translate('Share surplus food')}
              </button>
            </div>
          )}
        </div>
        {onShareFood && <RelayGuide step={{ target: 'donor', message: 'start' }} onOpen={onShareFood} />}
      </div>
    );
  }

  const receiverAcceptedExpiredFood = Boolean(
    (currentUserId && donation.acceptedReceiverUserId === currentUserId) ||
      (currentUserId && donation.receiverClaims?.some((claim) => claim.userId === currentUserId))
  );

  if (donation.stage === 'cancelled_expired' && receiverAcceptedExpiredFood) {
    return (
      <div ref={screenRef} className="pr-role-screen pr-role-screen--receiver mx-auto space-y-6">
        <h1 className="text-3xl font-medium tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">{copy.neighbourExtra.title}</h1>
        <section role="alert" className="rounded-2xl border border-red-300 bg-red-50 p-6 space-y-2">
          <p className="text-lg font-semibold text-red-800">{translate('Food Expired')}</p>
          <p className="text-sm text-red-800">{donation.title} {translate('Food expired at')} {donation.safeUntilLabel}. {translate('This delivery has been automatically cancelled and is no longer available for collection.')}</p>
        </section>
      </div>
    );
  }

  const isUnavailable =
    donation.stage === 'blocked_unsafe' ||
    donation.stage === 'hub_rejected' ||
    donation.clockState === 'RED';

  const isAwaitingHub =
    donation.stage === 'draft' ||
    donation.stage === 'searching_matches' ||
    donation.stage === 'awaiting_hub_allocation' ||
    donation.stage === 'awaiting_receiver' ||
    donation.stage === 'offered_to_volunteer' ||
    donation.stage === 'escalated_to_hub' ||
    donation.stage === 'picked_up' ||
    donation.stage === 'arrived_at_hub';

  const isWaitingForHubAllocation =
    donation.hubAccepted === false ||
    donation.stage === 'searching_matches' ||
    donation.stage === 'awaiting_hub_allocation';
  const outsiderAvailable = donation.outsiderPortionsAvailable ?? donation.portionsPosted;
  const isAllReservedForHub = !isWaitingForHubAllocation && outsiderAvailable <= 0;
  const claims = donation.receiverClaims || [];
  const myClaim = currentUserId
    ? claims.find((c) => c.userId === currentUserId) || null
    : null;
  const legacyClaimedByOther = Boolean(
    claims.length === 0 &&
      donation.neighbourStatus !== 'passed_on' &&
      currentUserId &&
      donation.acceptedReceiverUserId &&
      donation.acceptedReceiverUserId !== currentUserId &&
      donation.stage !== 'collected'
  );
  const remainingOutsiderMeals = getAvailableReceiverPortions(donation);
  const myPass = getReceiverPlatePass(donation, currentUserId);
  const claimedByOther =
    legacyClaimedByOther ||
    (!myClaim && !myPass && remainingOutsiderMeals <= 0 && donation.stage !== 'collected');
  const isReceiverPending = currentUserId && canReserve(donation, currentUserId);
  const countInput = mealQuantity.donationId === donation.id ? mealQuantity.input : '1';
  const count = wholeNumber(countInput, 1, remainingOutsiderMeals);
  const legacyReservation =
    claims.length === 0 &&
    donation.neighbourStatus !== 'passed_on' &&
    currentUserId &&
    donation.acceptedReceiverUserId === currentUserId;
  const hasReservation = Boolean(myClaim || myPass || legacyReservation);
  const reservedPortions = myPass?.portions ?? myClaim?.portions;
  const pickupComplete = donation.stage === 'collected' || myPass?.status === 'collected';
  const onMyWay = myPass?.status === 'on_the_way';
  const deliveryPass = getHomeDeliveryPass(donation);
  const deliveryIsOpen = deliveryPass && (
    (isOpenPlatePass(deliveryPass) && (donation.outsiderDeliveryStatus === 'requested' || donation.outsiderDeliveryStatus === 'accepted' || donation.outsiderDeliveryStatus === 'picked_up')) ||
    donation.outsiderDeliveryStatus === 'delivered'
  );
  const ownDeliveryStatus = deliveryIsOpen && deliveryPass.code === myPass?.code ? donation.outsiderDeliveryStatus : undefined;
  const withCourier = myPass && isWithCourier(donation, myPass);
  const canRequestDelivery = myPass && isOpenPlatePass(myPass) && !deliveryIsOpen;
  const reservationAdjustment = donation.hubReservationAdjustments?.find(
    (item) => item.userId === currentUserId && (item.approvedPortions === 0 ? !hasReservation : myPass?.portions === item.approvedPortions)
  );

  const locationArrived = hasLocationArrived(donation);
  const matchesDietaryPrefs = neighbourDietaryPrefs.every((pref) =>
    donation.dietaryTags.includes(pref)
  );

  const hubCoords = getHubCoordinates(donation.hubName);
  const hubEmbedUrl = buildGoogleMapsEmbedUrl({
    originLat: outsiderCoords?.lat,
    originLng: outsiderCoords?.lng,
    destLat: hubCoords.lat,
    destLng: hubCoords.lng,
  });
  const hubDirectionsUrl = buildGoogleMapsDirectionsUrl({
    originLat: outsiderCoords?.lat,
    originLng: outsiderCoords?.lng,
    destLat: hubCoords.lat,
    destLng: hubCoords.lng,
  });

  const handleUseMyGps = () => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setOutsiderGpsStatus('GPS is not supported in this browser.');
      return;
    }
    setOutsiderGpsStatus('Detecting your location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setOutsiderCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setOutsiderGpsStatus('Location added.');
      },
      () => {
        setOutsiderGpsStatus('Could not find your location. You can keep going without it.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const focusMealStatus = (heading: HTMLHeadingElement | null) => {
    if (!heading || !hasReservation || focusAfterReservation.current !== donation.id) return;
    focusAfterReservation.current = null;
    heading.focus();
  };

  const locationButton = (
    <button
      type="button"
      onClick={handleUseMyGps}
      className="pr-btn flex min-h-11 items-center gap-2 rounded-lg border border-[#1f1b16]/15 px-3 text-sm hover:bg-[#efe9df]"
    >
      <Crosshair className="size-4 text-[#15693b]" aria-hidden="true" />
      {copy.neighbourExtra.useLocation}
    </button>
  );

  const pickupOptions = (
    <div className="space-y-4">
      {!withCourier && (
        <details className="rounded-xl border border-[#1f1b16]/15 px-4">
          <summary className="cursor-pointer py-3 text-sm font-medium">
            {copy.neighbourExtra.previewMap}
          </summary>
          <div className="space-y-3 pb-4">
            <iframe
              title={copy.neighbourExtra.mapRouteToHub}
              src={hubEmbedUrl}
              className="h-52 w-full rounded-lg border-0"
              loading="lazy"
            />
            {locationButton}
          </div>
        </details>
      )}
      {(ownDeliveryStatus || canRequestDelivery) && (
        <div className="pt-3 border-t border-[#1f1b16]/15 space-y-3">
          {!ownDeliveryStatus ? (
            <>
              {onRequestOutsiderDelivery && !showDeliveryForm && (
                <button
                  type="button"
                  onClick={() => setShowDeliveryForm(true)}
                  className="pr-btn min-h-11 rounded-lg border border-[#1f1b16]/15 px-3 text-sm font-medium hover:bg-[#efe9df]"
                >
                  {copy.neighbourExtra.needDeliveryBtn}
                </button>
              )}

              {showDeliveryForm && onRequestOutsiderDelivery && (
                <div className="rounded-xl border border-[#b45309]/25 bg-[#fffbeb] p-4 space-y-3">
                  <label htmlFor="outsider-delivery-note" className="block text-xs font-medium text-[#78350f]">
                    {copy.neighbourExtra.needDeliveryBtn}
                  </label>
                  <input
                    id="outsider-delivery-note"
                    type="text"
                    value={deliveryAreaNote}
                    onChange={(e) => setDeliveryAreaNote(e.target.value)}
                    placeholder={copy.neighbourExtra.areaNotePlaceholder}
                    className="w-full h-10 px-3 rounded-lg border border-[#1f1b16]/15 bg-[#fdfbf7] text-xs text-[#1f1b16]"
                  />
                  {locationButton}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onRequestOutsiderDelivery({
                          lat: outsiderCoords?.lat,
                          lng: outsiderCoords?.lng,
                          areaNote: deliveryAreaNote,
                        });
                        setShowDeliveryForm(false);
                      }}
                      className="pr-btn h-10 px-4 rounded-xl bg-[#b45309] text-[#fdfbf7] text-xs font-medium hover:bg-[#92400e]"
                    >
                      {copy.neighbourExtra.sendDeliveryReqBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDeliveryForm(false)}
                      className="h-10 px-3 rounded-xl border border-[#1f1b16]/15 bg-[#fdfbf7] text-xs text-[#5e554a]"
                    >{translate('Cancel')}</button>
                  </div>
                </div>
              )}
            </>
          ) : ownDeliveryStatus === 'requested' ? (
            <div role="status" className="rounded-xl border border-[#b45309]/30 bg-[#fffbeb] p-3.5 space-y-1">
              <p className="text-xs font-medium text-[#78350f]">{translate('Volunteer home delivery requested!')}</p>
              <p className="text-xs text-[#5e554a]">
                Nearby volunteers received a separate alert to deliver your meal from {donation.hubName} to{' '}
                <span className="font-medium text-[#1f1b16]">
                  {donation.outsiderDeliveryArea || translate('your location')}
                </span>
                .
              </p>
            </div>
          ) : ownDeliveryStatus === 'accepted' ? (
            <div role="status" className="rounded-xl border border-[#b45309]/25 bg-[#fffbeb] p-3.5 space-y-1">
              <p className="text-xs font-medium text-[#78350f]">{translate('Volunteer accepted your request')}</p>
              <p className="text-xs text-[#5e554a]">{translate('Your volunteer is travelling to')} {donation.hubName} {translate('to collect your food. You will see delivery tracking once the handover is confirmed.')}</p>
            </div>
          ) : ownDeliveryStatus === 'picked_up' ? (
            <div role="status" className="rounded-xl border border-[#15693b]/30 bg-[#15693b]/8 p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[#15693b]">
                  {translate('Volunteer delivering to you')} ({donation.outsiderDeliveryTracking?.locationLabel || translate('On the way')})
                </span>
                <span className="font-mono text-[#1f1b16]">
                  {donation.outsiderDeliveryTracking?.etaMinutes ?? 0} min ·{' '}
                  {donation.outsiderDeliveryTracking?.distanceRemainingKm ?? 0} km
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#efe9df] overflow-hidden">
                <div
                  className="h-full bg-[#15693b] transition-all duration-500"
                  style={{ width: `${donation.outsiderDeliveryTracking?.progressPct ?? 15}%` }}
                />
              </div>
            </div>
          ) : (
            <div role="status" className="rounded-xl border border-[#15693b]/25 bg-[#15693b]/10 p-3 text-xs font-medium text-[#15693b] flex items-center gap-2">
              <CheckCircle className="w-4 h-4 shrink-0" weight="fill" aria-hidden="true" />
              <span>{translate('Your meals have been delivered to your doorstep!')}</span>
            </div>
          )}
        </div>
      )}
      {outsiderGpsStatus && <p role="status" className="text-sm text-[#5e554a]">{translate(outsiderGpsStatus)}</p>}
    </div>
  );

  return (
    <div ref={screenRef} className="pr-role-screen pr-role-screen--receiver mx-auto space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-medium tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">
            {copy.neighbourExtra.title}
          </h1>
        </div>

        <button
          type="button"
          aria-expanded={showDietFilter}
          onClick={() => setShowDietFilter((v) => !v)}
          className="min-h-11 px-3.5 rounded-[10px] border border-[#1f1b16]/15 bg-[#fdfbf7] text-sm font-medium text-[#1f1b16] inline-flex items-center gap-1.5"
        >
          <span>
            {copy.neighbourExtra.foodPrefsBtn}
            {neighbourDietaryPrefs.length > 0 ? ` (${neighbourDietaryPrefs.length})` : ''}
          </span>
          {showDietFilter ? (
            <CaretUp className="w-3.5 h-3.5" weight="regular" aria-hidden="true" />
          ) : (
            <CaretDown className="w-3.5 h-3.5" weight="regular" aria-hidden="true" />
          )}
        </button>
      </div>

      {!isUnavailable && !pickupComplete && (() => {
        if (hasReservation) {
          return (
            <ActionStatusBanner
              tone="done"
              badge={translate('Reserved')}
              title={
                withCourier
                  ? translate('Your meal is on the way with a volunteer!')
                  : translate('Your Plate Pass is ready — show it at the hub to collect')
              }
              subtitle={`${donation.title} · ${donation.hubName}`}
            />
          );
        }
        if (isReceiverPending && !isWaitingForHubAllocation) {
          return (
            <ActionStatusBanner
              tone="action"
              badge={translate('Available')}
              title={translate('Meals available near you — choose portions below and tap Reserve')}
              subtitle={`${remainingOutsiderMeals} ${translate('meals left')} · ${donation.hubName}`}
            />
          );
        }
        if (isAwaitingHub || isWaitingForHubAllocation) {
          return (
            <ActionStatusBanner
              tone="waiting"
              badge={translate('Preparing')}
              title={translate('Food is on its way to the hub — check back in a few minutes')}
              subtitle={`${donation.title} · ${donation.hubName}`}
            />
          );
        }
        return null;
      })()}

      {showDietFilter && (
        <div className="pr-card-reveal rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <span id="neighbour-dietary-label" className="text-xs font-medium text-[#5e554a]">
            {copy.neighbourExtra.onlyShowWith}
          </span>
          <div className="flex flex-wrap gap-2" role="group" aria-labelledby="neighbour-dietary-label">
            {ALL_DIETARY.map((tag) => {
              const active = neighbourDietaryPrefs.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggleDietaryPref(tag)}
                  className={`min-h-[38px] px-3 rounded-md text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-[#15693b] text-[#fdfbf7] border-[#15693b]'
                      : 'bg-[#f7f4ee] text-[#5e554a] border-[#1f1b16]/10 hover:bg-[#efe9df]'
                  }`}
                >
                  {active ? '✓ ' : ''}
                  {copy.donorExtra.dietary[tag]}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {donation.photoDataUrl && (
        <figure className="overflow-hidden rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7]">
          <img
            src={donation.photoDataUrl}
            alt={`Photo of ${donation.title}`}
            className="block max-h-[180px] w-full object-contain sm:max-h-[300px]"
            loading="lazy"
          />
          <figcaption className="px-4 py-2.5 text-xs font-medium text-[#5e554a]">
            Food photo · {donation.title}
          </figcaption>
        </figure>
      )}

      {reservationAdjustment && !isUnavailable && (
        <p role="status" className="rounded-xl border border-[#b45309]/25 bg-[#fffbeb] p-4 text-sm text-[#78350f]">
          {copy.neighbourExtra.reservationAdjusted
            .replace('{requested}', String(reservationAdjustment.requestedPortions))
            .replace('{approved}', String(reservationAdjustment.approvedPortions))}
        </p>
      )}

      {pickupComplete ? (
        <div className="rounded-2xl border border-[#1f1b16]/15 bg-[#fdfbf7] p-5 space-y-3">
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <CheckCircle className="size-5 text-[#15693b]" aria-hidden="true" />
            {hasReservation ? copy.neighbourExtra.collectedTitle : copy.neighbourExtra.allPickedUp}
          </h2>
          <p className="text-sm text-[#5e554a]">{donation.title}</p>
        </div>
      ) : accessibleInfo?.accessible === false && !hasReservation ? (
        <div className="max-w-2xl mx-auto rounded-2xl border border-[#b45309]/25 bg-[#fffbeb] p-7 text-center space-y-3">
          <p className="text-base font-medium text-[#78350f]">{translate('This meal is too far away')}</p>
          <p className="text-sm text-[#5e554a] max-w-md mx-auto">
            <span className="font-medium text-[#1f1b16]">{donation.hubName}</span> ({donation.hubArea})
            {accessibleInfo.distanceKm !== null ? ` is ${accessibleInfo.distanceKm} km from ` : ' is far from '}
            {userAreaLabel || 'your area'}. You can choose another meal or change your area.
          </p>
        </div>
      ) : isUnavailable ? (
        <div className="rounded-2xl border border-[#b45309]/20 bg-[#fffbeb] p-6 text-sm text-[#78350f] space-y-1">
          <p className="font-medium">{translate('No meal available right now')}</p>
          <p className="text-xs">
            {donation.clockState === 'RED'
              ? translate('The Safe-Until Clock finished, so reservations are closed.')
              : translate('This food did not pass safety checks, so it was not shared.')}
          </p>
        </div>
      ) : isWaitingForHubAllocation ? (
        <div className="max-w-2xl mx-auto rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-7 text-center space-y-3">
          <p className="text-base font-medium text-[#1f1b16]">
            {copy.neighbourExtra.checkingAvailability}
          </p>
          <p className="text-sm text-[#5e554a]">
            {copy.neighbourExtra.checkingAvailabilityBody}
          </p>
        </div>
      ) : isAllReservedForHub ? (
        <div className="max-w-2xl mx-auto rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-7 text-center space-y-2">
          <p className="text-base font-medium text-[#1f1b16]">
            {translate('All meals reserved for ')}{donation.hubName}
          </p>
          <p className="text-sm text-[#5e554a]">
            {translate('The Hub needed all ')}{donation.portionsPosted} {translate('meals from this batch for its own use. You will be notified when the next food share has leftover meals for outsiders.')}
          </p>
        </div>
      ) : claimedByOther ? (
        <div className="max-w-2xl mx-auto rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-7 text-center space-y-2">
          <p className="text-base font-medium text-[#1f1b16]">{translate('All meals are reserved')}</p>
          <p className="text-sm text-[#5e554a]">{translate('Check another meal or come back when more food is shared.')}</p>
        </div>
      ) : !matchesDietaryPrefs && !hasReservation ? (
        <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-2">
          <p className="text-base font-medium text-[#1f1b16]">{translate('This meal does not match your food preferences')}</p>
          <p className="text-sm text-[#5e554a]">
            {guide.missingTags} · {neighbourDietaryPrefs.filter(tag => !donation.dietaryTags.includes(tag))
              .map(tag => copy.donorExtra.dietary[tag]).join(', ')}
          </p>
          <button type="button" onClick={onClearDietaryPrefs} className="min-h-11 font-semibold underline underline-offset-4">
            {guide.clear}
          </button>
        </div>
      ) : isReceiverPending && !hasReservation && onAcceptPortion ? (
        <section aria-labelledby="reserve-meal-title" className="rounded-2xl border border-[#1f1b16]/15 bg-[#fdfbf7] p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <h2 id="reserve-meal-title" className="break-words text-2xl font-semibold leading-tight">{donation.title}</h2>
              <p className="flex items-start gap-1.5 text-sm text-[#5e554a]">
                <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{donation.hubName} · {donation.hubDistanceMeters} m</span>
              </p>
              <p className="text-sm text-[#15693b]">
                {remainingOutsiderMeals} {copy.donorExtra.mealsWord} {copy.neighbourExtra.mealsLeft} · {donation.minutesRemaining} {copy.neighbourExtra.minLeft}
              </p>
            </div>
          </div>

          <div role="note" className="rounded-xl border border-[#b45309]/25 bg-[#fffbeb] p-3 text-sm text-[#78350f] space-y-1">
            <p className="font-semibold">{translate('Food safety reminder')}</p>
            <p>{translate('Check the food condition before eating. The app timer and AI photo screening are guidance only and cannot guarantee food safety.')}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-[#5e554a]">
            <p><span className="font-semibold text-[#1f1b16]">{translate('Cooked at')}:</span> {donation.cookedAtLabel}</p>
            <p><span className="font-semibold text-[#1f1b16]">{translate('Safe until')}:</span> {donation.safeUntilLabel}</p>
          </div>

          {donation.dietaryTags.length > 0 && (
            <ul className="flex flex-wrap gap-2 text-sm text-[#5e554a]">
              {donation.dietaryTags.map((tag) => (
                <li key={tag} className="rounded-md bg-[#efe9df] px-2 py-1">{copy.donorExtra.dietary[tag]}</li>
              ))}
            </ul>
          )}

          <div className={`grid gap-3 ${remainingOutsiderMeals > 1 || count === null ? 'sm:grid-cols-[minmax(0,1fr)_auto]' : 'grid-cols-1'} sm:items-end`}>
            {(remainingOutsiderMeals > 1 || count === null) && (
              <div>
                <label htmlFor="reserve-quantity" className="block text-sm font-medium mb-1">
                  {copy.neighbourExtra.howManyMeals} (1–{remainingOutsiderMeals})
                </label>
                <input
                  id="reserve-quantity"
                  type="text"
                  inputMode="numeric"
                  required
                  aria-invalid={count === null}
                  aria-describedby={count === null ? 'reserve-quantity-error' : undefined}
                  value={countInput}
                  onChange={(event) => setMealQuantity({ donationId: donation.id, input: event.target.value })}
                  className="block min-h-11 w-24 rounded-lg border border-[#1f1b16]/15 bg-[#fdfbf7] px-3 text-base"
                />
                {count === null && <NumberRangeError id="reserve-quantity-error" min={1} max={remainingOutsiderMeals} />}
              </div>
            )}
            <button
              type="button"
              disabled={count === null}
              onClick={() => {
                if (count === null) return;
                focusAfterReservation.current = donation.id;
                onAcceptPortion(count === remainingOutsiderMeals ? 'accepted_full' : 'accepted_small', count);
              }}
              className="pr-btn min-h-12 w-full sm:w-auto whitespace-nowrap rounded-xl bg-[#15693b] px-4 text-base font-semibold text-[#fdfbf7] hover:bg-[#115530] disabled:opacity-50"
            >
              {count === null
                ? copy.neighbourExtra.reserveBtn
                : count === 1
                  ? copy.neighbourExtra.claimMealsBtn
                  : copy.neighbourExtra.reserveMultiple.replace('{count}', String(count))}
            </button>
          </div>
          {donation.aiSummary && <p className="text-sm text-[#5e554a]">{donation.aiSummary}</p>}
        </section>
      ) : isAwaitingHub ? (
        <section aria-labelledby="waiting-meal-title" className="rounded-2xl border border-[#1f1b16]/15 bg-[#fdfbf7] p-5 sm:p-6 space-y-4">
          <div role="status" className="space-y-2">
            <h2
              id="waiting-meal-title"
              tabIndex={-1}
              ref={focusMealStatus}
              className="text-xl font-semibold"
            >
              {hasReservation ? copy.neighbourExtra.reservedTitle : copy.neighbourExtra.waitingForPickup}
            </h2>
            <p className="text-sm font-medium">
              {donation.title}{reservedPortions ? ` · ${reservedPortions} ${copy.donorExtra.mealsWord}` : ''}
            </p>
            {(locationArrived || donation.stage === 'picked_up') && (
              <p className="text-sm font-medium text-[#15693b]">
                {locationArrived ? copy.neighbourExtra.atHubForChecks : copy.neighbourExtra.onTheWayToHub}
              </p>
            )}
            <p className="text-sm text-[#5e554a]">{copy.neighbourExtra.waitingForPickupBody}</p>
          </div>

          {donation.stage !== 'draft' && donation.stage !== 'arrived_at_hub' && (
            <details className="rounded-xl border border-[#1f1b16]/15 px-4">
              <summary className="cursor-pointer py-3 text-sm font-medium">{copy.neighbourExtra.viewTracking}</summary>
              <div className="pb-4">
                <LiveTrackerCard donation={donation} assignedVolunteer={assignedVolunteer} viewerRole="neighbour" />
              </div>
            </details>
          )}
        </section>
      ) : (
        <section aria-labelledby="pickup-meal-title" className="rounded-2xl border border-[#1f1b16]/15 bg-[#fdfbf7] p-5 sm:p-6 space-y-4">
          <div role="status" className="space-y-2">
            <h2
              id="pickup-meal-title"
              tabIndex={-1}
              ref={focusMealStatus}
              className="text-xl font-semibold text-[#15693b]"
            >
              {withCourier ? guide.courier : copy.neighbourExtra.readyForPickup}
            </h2>
            <p className="text-2xl font-semibold leading-tight">{donation.title}</p>
            {reservedPortions && <p className="text-sm">{reservedPortions} {language === 'en' && reservedPortions === 1 ? 'meal' : copy.donorExtra.mealsWord}</p>}
            <p className="flex items-start gap-2 text-sm text-[#5e554a]">
              <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{donation.hubName} · {donation.hubDistanceMeters} m</span>
            </p>
            <p className="flex items-start gap-2 text-sm font-medium">
              <Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{translate('Cooked at')} {donation.cookedAtLabel} · {copy.neighbourExtra.beforeTime} {donation.safeUntilLabel}</span>
            </p>
            {donation.dietaryTags.length > 0 && (
              <ul className="flex flex-wrap gap-2 text-xs text-[#5e554a]">
                {donation.dietaryTags.map((tag) => <li key={tag} className="rounded-md bg-[#efe9df] px-2 py-1">{copy.donorExtra.dietary[tag]}</li>)}
              </ul>
            )}
            <p role="note" className="rounded-xl border border-[#b45309]/25 bg-[#fffbeb] p-3 text-xs text-[#78350f]">
              {translate('Food safety reminder')}: {translate('The app timer and AI photo screening are guidance only and cannot guarantee food safety. Check the food condition before eating.')}
            </p>
          </div>

          {myPass && isOpenPlatePass(myPass) && !withCourier && (
            <details className="rounded-xl border border-[#15693b]/30 bg-[#eff7ed] px-4">
              <summary className="cursor-pointer py-3 font-semibold">{guide.showPass}</summary>
              <p className="pb-3 text-2xl font-bold tracking-widest tabular-nums">{myPass.code}</p>
            </details>
          )}
          {!withCourier && (
            <a
              href={hubDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="pr-btn flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#15693b] px-4 text-base font-semibold text-[#fdfbf7] hover:bg-[#115530]"
            >
              <NavigationArrow className="size-5" aria-hidden="true" />
              {copy.neighbourExtra.getDirections}
            </a>
          )}
          {hasReservation && !withCourier && (
            <div className="flex flex-wrap items-center gap-2">
              {onMyWay ? (
                <p role="status" className="flex items-center gap-2 px-3 py-2 text-sm text-[#15693b]">
                  <CheckCircle className="size-4 shrink-0" aria-hidden="true" />
                  {copy.neighbourExtra.pickupConnected}
                </p>
              ) : myPass && (
                <button
                  type="button"
                  onClick={onMarkOnMyWay}
                  className="pr-btn min-h-11 rounded-lg border border-[#1f1b16]/15 px-3 text-sm font-medium hover:bg-[#efe9df]"
                >
                  {t.neighbour.onMyWayBtn}
                </button>
              )}
              <button
                type="button"
                onClick={onPassItOn}
                className="pr-btn inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium hover:bg-[#efe9df]"
              >
                <ArrowsLeftRight className="size-4 shrink-0" aria-hidden="true" />
                {copy.neighbourExtra.passItOnBtn}
              </button>
            </div>
          )}

          {pickupOptions}
        </section>
      )}
    </div>
  );
};
