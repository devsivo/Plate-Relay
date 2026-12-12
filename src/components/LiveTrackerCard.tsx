import React, { useMemo } from 'react';
import {
  Broadcast,
  Clock,
  Crosshair,
  MapPin,
  NavigationArrow,
  UserCheck,
} from '@phosphor-icons/react';
import type { RelayDonation, VolunteerCandidate } from '../types';
import { formatTimeOffsetFromNow } from '../logic/safetyAndMatching';
import { useLanguageCopy } from '../logic/languageContext';
import { buildGoogleMapsEmbedUrl, getHubCoordinates } from '../logic/location';

interface LiveTrackerCardProps {
  donation: RelayDonation;
  assignedVolunteer: VolunteerCandidate | null;
  viewerRole: 'donor' | 'volunteer' | 'neighbour' | 'hub';
  onToggleRealGps?: () => void;
  gpsError?: string | null;
  mapOnly?: boolean;
}

export const LiveTrackerCard: React.FC<LiveTrackerCardProps> = ({
  donation,
  assignedVolunteer,
  viewerRole,
  onToggleRealGps,
  gpsError,
  mapOnly = false,
}) => {
  const { copy, translate } = useLanguageCopy();
  const tracking = donation.liveTracking;
  const receiver = donation.matchedReceiver;
  const isSearching = donation.stage === 'searching_matches';
  const isHubAccepted = donation.hubAccepted !== false;
  const isVolunteerAccepted =
    donation.volunteerAccepted === true || donation.stage === 'picked_up';
  const receiverDone = Boolean(donation.receiverDecision && donation.receiverDecision !== 'pending');
  const isPickedUp =
    donation.stage === 'picked_up' && isHubAccepted && Boolean(tracking?.active);
  const isVolunteerEnRoute = Boolean(isVolunteerAccepted && tracking?.active);
  const isArrivedOrReady =
    donation.stage === 'arrived_at_hub' ||
    donation.stage === 'ready_for_neighbour' ||
    donation.stage === 'collected';

  const hubCoords = getHubCoordinates(donation.hubName);
  const mapDestination = {
    lat: tracking?.dropoffLat ?? hubCoords.lat,
    lng: tracking?.dropoffLng ?? hubCoords.lng,
  };

  // Stabilize iframe src/key across tiny GPS ticks so the embed doesn't reload or shift.
  const stableOriginLat = tracking ? Number(tracking.lat.toFixed(2)) : 0;
  const stableOriginLng = tracking ? Number(tracking.lng.toFixed(2)) : 0;
  const stableDestLat = Number(mapDestination.lat.toFixed(2));
  const stableDestLng = Number(mapDestination.lng.toFixed(2));

  const liveRouteMapUrl = useMemo(() => {
    if (!tracking) return '';
    return buildGoogleMapsEmbedUrl({
      originLat: stableOriginLat,
      originLng: stableOriginLng,
      destLat: stableDestLat,
      destLng: stableDestLng,
    });
  }, [tracking, stableOriginLat, stableOriginLng, stableDestLat, stableDestLng]);

  if (donation.stage === 'blocked_unsafe' || donation.stage === 'hub_rejected') {
    return null;
  }

  if (isSearching || (!isPickedUp && !isArrivedOrReady && !isVolunteerEnRoute)) {
    const outsiderAvailable = donation.outsiderPortionsAvailable ?? donation.portionsPosted;
    const recLabel =
      !isHubAccepted
        ? translate('Notified after Hub checks in own portions')
        : outsiderAvailable === 0
        ? translate('All portions reserved for Hub use')
        : donation.receiverDecision === 'accepted_full'
        ? `Accepted all available (${donation.requestedPortions || outsiderAvailable} meals)`
        : donation.receiverDecision === 'accepted_small'
        ? `Accepted small portion (${donation.requestedPortions || 1} meals)`
        : `Reviewing ${outsiderAvailable} remaining meals`;

    return (
      <div className="rounded-2xl border border-[#b45309]/25 bg-[#fdfbf7] p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-medium text-[#78350f]">
            <Clock className="w-4 h-4 text-[#a14d0a] shrink-0" weight="fill" aria-hidden="true" />
            <span>{copy.widgets.trackerPending}</span>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-[#b45309]/10 text-[#78350f] text-[11px] font-medium">
            {copy.widgets.startsAfterAccept}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div
            className={`rounded-xl border p-3 ${
              isHubAccepted
                ? 'border-[#15693b]/25 bg-[#15693b]/5 text-[#15693b]'
                : 'border-[#1f1b16]/10 bg-[#f7f4ee] text-[#5e554a]'
            }`}
          >
            <p className="font-medium">{translate('1. Hub Allocation')}</p>
            <p className="mt-0.5 leading-snug">
              {isHubAccepted
                ? `Kept ${donation.hubOwnPortions ?? 0} · ${outsiderAvailable} for outsiders`
                : `Waiting for ${donation.hubName} to check in own portions`}
            </p>
          </div>

          <div
            className={`rounded-xl border p-3 ${
              receiverDone || (isHubAccepted && outsiderAvailable === 0)
                ? 'border-[#15693b]/25 bg-[#15693b]/5 text-[#15693b]'
                : 'border-[#1f1b16]/10 bg-[#f7f4ee] text-[#5e554a]'
            }`}
          >
            <p className="font-medium">{translate('2. Outsiders (Receiver)')}</p>
            <p className="mt-0.5 leading-snug">{recLabel}</p>
          </div>

          <div
            className={`rounded-xl border p-3 ${
              isVolunteerAccepted
                ? 'border-[#15693b]/25 bg-[#15693b]/5 text-[#15693b]'
                : 'border-[#1f1b16]/10 bg-[#f7f4ee] text-[#5e554a]'
            }`}
          >
            <p className="font-medium">{translate('3. Nearby Volunteer')}</p>
            <p className="mt-0.5 leading-snug">
              {!isHubAccepted || (!receiverDone && outsiderAvailable > 0)
                ? translate('Waiting for Hub & Outsider check')
                : isVolunteerAccepted
                ? translate(`${assignedVolunteer?.name || 'Volunteer'} accepted ride`)
                : translate(`Offer sent to ${assignedVolunteer?.name || 'nearby volunteers'}`)}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const etaMinutes = tracking ? tracking.etaMinutes : donation.legEtaMinutes;
  const estimatedArrivalLabel = formatTimeOffsetFromNow(etaMinutes);
  const progressPct = isArrivedOrReady
    ? 100
    : tracking
    ? tracking.progressPct
    : 0;
  const liveLocationMapsUrl = tracking?.usingRealGps
    ? `https://www.google.com/maps/search/?api=1&query=${tracking.lat},${tracking.lng}`
    : null;
  const hubDirectionsMapsUrl =
    tracking?.usingRealGps &&
    typeof tracking.dropoffLat === 'number' &&
    typeof tracking.dropoffLng === 'number'
      ? `https://www.google.com/maps/dir/?api=1&origin=${tracking.lat},${tracking.lng}&destination=${tracking.dropoffLat},${tracking.dropoffLng}&travelmode=driving`
      : null;

  if (mapOnly && isVolunteerEnRoute && !isArrivedOrReady && tracking) {
    return (
      <div className="pr-donor-live-map h-full min-h-[420px] w-full max-w-full min-w-0 flex flex-col rounded-2xl border border-[#1f1b16]/15 bg-[#1c1a18] text-[#efe9de] overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-[#efe9de]/10 shrink-0 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <Broadcast
              className={`w-4 h-4 shrink-0 ${isPickedUp ? 'text-[#4cc38a] animate-pulse' : 'text-[#4cc38a]'}`}
              weight="regular"
            />
            <span className="text-xs font-medium text-[#4cc38a] truncate">
              {isPickedUp
                ? donation.deliveryPhase === 'to_pickup'
                  ? copy.widgets.liveToPickup
                  : donation.deliveryPhase === 'pickup_check'
                  ? copy.widgets.atPickupAi
                  : copy.widgets.liveToHub
                : translate('Volunteer accepted · awaiting pickup')}
            </span>
          </div>
          {tracking?.lastUpdatedLabel && (
            <span className="text-xs font-mono text-[#aaa398] shrink-0">
              Updated {tracking.lastUpdatedLabel}
            </span>
          )}
        </div>

        <div className="pr-donor-live-map__viewport relative flex-1 min-h-[320px] w-full max-w-full min-w-0 overflow-hidden bg-[#e8ece8]">
          <iframe
            key={`${stableOriginLat},${stableOriginLng}-${stableDestLat},${stableDestLng}`}
            title={translate(`Volunteer route to ${donation.hubName}`)}
            src={liveRouteMapUrl}
            className="absolute inset-0 w-full h-full border-0"
            loading="eager"
            referrerPolicy="no-referrer-when-downgrade"
          />
          <div className="pointer-events-none absolute bottom-3 left-3 z-10 flex items-center gap-2 rounded-full bg-[#1c1a18]/95 px-3 py-1.5 text-xs font-semibold text-white shadow-lg">
            <span
              className={`h-2 w-2 rounded-full ${
                tracking.usingRealGps ? 'bg-[#4cc38a] animate-pulse' : 'bg-[#f0b35b]'
              }`}
            />
            {tracking.usingRealGps ? translate('Volunteer live location') : translate('Estimated route · GPS not shared')}
          </div>
          <a
            href={
              tracking.usingRealGps && liveLocationMapsUrl
                ? liveLocationMapsUrl
                : hubDirectionsMapsUrl || '#'
            }
            target="_blank"
            rel="noopener noreferrer"
            className="absolute bottom-3 right-3 z-10 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#1f1b16] shadow-lg"
          >
            Open in Google Maps
          </a>
        </div>

        <div className="grid grid-cols-3 gap-2 p-3 text-center bg-[#262421] shrink-0">
          <div>
            <p className="text-[10px] uppercase tracking-wide text-[#aaa398]">{translate('Distance left')}</p>
            <p className="mt-0.5 text-sm font-semibold text-[#efe9de] tabular-nums">
              {tracking.usingRealGps
                ? `${tracking.distanceRemainingKm.toFixed(1)} km`
                : `~${tracking.distanceRemainingKm.toFixed(1)} km`}
            </p>
          </div>
          <div className="border-x border-[#efe9de]/10">
            <p className="text-[10px] uppercase tracking-wide text-[#aaa398]">{translate('Estimated arrival')}</p>
            <p className="mt-0.5 text-sm font-semibold text-[#4cc38a] tabular-nums">
              {tracking.etaMinutes <= 0 ? translate('Arriving') : `${tracking.etaMinutes} min`}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wide text-[#aaa398]">{translate('Last update')}</p>
            <p className="mt-0.5 text-sm font-semibold text-[#efe9de]">
              {translate(tracking.lastUpdatedLabel || 'Just now')}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`pr-card-reveal pr-live-tracker-card rounded-2xl border border-[#1f1b16]/15 bg-[#1c1a18] text-[#efe9de] p-5 space-y-4 ${viewerRole === 'donor' ? 'pr-live-tracker-card--donor' : viewerRole === 'hub' ? 'pr-live-tracker-card--hub' : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Broadcast
            className={`w-4 h-4 ${
              isPickedUp ? 'text-[#4cc38a] animate-pulse' : 'text-[#4cc38a]'
            }`}
            weight="regular"
          />
          <span className="text-xs font-medium text-[#4cc38a]">
            {isPickedUp
              ? donation.deliveryPhase === 'to_pickup'
                ? copy.widgets.liveToPickup
                : donation.deliveryPhase === 'pickup_check'
                ? copy.widgets.atPickupAi
                : copy.widgets.liveToHub
              : isArrivedOrReady
              ? copy.widgets.reachedHub
              : isVolunteerEnRoute
              ? translate('Volunteer accepted · awaiting pickup')
              : copy.widgets.waitingVolunteer}
          </span>
        </div>

        {tracking?.lastUpdatedLabel && (
          <span className="text-xs font-mono text-[#aaa398]">
            Updated {tracking.lastUpdatedLabel}
          </span>
        )}
      </div>

      {isVolunteerEnRoute && !isArrivedOrReady && tracking && (
        <div className={`pr-live-tracker-map overflow-hidden rounded-xl border border-[#efe9de]/15 bg-[#262421] ${viewerRole === 'donor' ? 'pr-live-tracker-map--donor' : viewerRole === 'hub' ? 'pr-live-tracker-map--hub' : ''}`}>
          <div className="pr-live-tracker-map__viewport relative h-[220px] sm:h-[280px] bg-[#e8ece8]">
            <iframe
              key={`${stableOriginLat},${stableOriginLng}-${stableDestLat},${stableDestLng}`}
              title={translate(`Volunteer route to ${donation.hubName}`)}
              src={liveRouteMapUrl}
              className="absolute inset-0 w-full h-full border-0"
              loading="eager"
              referrerPolicy="no-referrer-when-downgrade"
            />
            <div className="pointer-events-none absolute bottom-3 left-3 z-10 flex items-center gap-2 rounded-full bg-[#1c1a18]/95 px-3 py-1.5 text-xs font-semibold text-white shadow-lg">
              <span
                className={`h-2 w-2 rounded-full ${
                  tracking.usingRealGps ? 'bg-[#4cc38a] animate-pulse' : 'bg-[#f0b35b]'
                }`}
              />
              {tracking.usingRealGps ? translate('Volunteer live location') : translate('Estimated route · GPS not shared')}
            </div>
            <a
              href={
                tracking.usingRealGps && liveLocationMapsUrl
                  ? liveLocationMapsUrl
                  : hubDirectionsMapsUrl || '#'
              }
              target="_blank"
              rel="noopener noreferrer"
              className="absolute bottom-3 right-3 z-10 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#1f1b16] shadow-lg"
            >
              Open in Google Maps
            </a>
          </div>
          <div className="grid grid-cols-3 gap-2 p-3 text-center">
            <div>
              <p className="text-[10px] uppercase tracking-wide text-[#aaa398]">{translate('Distance left')}</p>
              <p className="mt-1 text-sm font-semibold text-[#efe9de] tabular-nums">
                {tracking.usingRealGps
                  ? `${tracking.distanceRemainingKm.toFixed(1)} km`
                  : `~${tracking.distanceRemainingKm.toFixed(1)} km`}
              </p>
            </div>
            <div className="border-x border-[#efe9de]/10">
              <p className="text-[10px] uppercase tracking-wide text-[#aaa398]">{translate('Estimated arrival')}</p>
              <p className="mt-1 text-sm font-semibold text-[#4cc38a] tabular-nums">
                {tracking.etaMinutes <= 0 ? translate('Arriving') : `${tracking.etaMinutes} min`}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wide text-[#aaa398]">{translate('Last update')}</p>
              <p className="mt-1 text-sm font-semibold text-[#efe9de]">
                {tracking.lastUpdatedLabel || translate('Just now')}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl bg-[#262421] border border-[#efe9de]/10 p-3.5 space-y-1">
          <span className="text-[#aaa398] flex items-center gap-1.5">
            <NavigationArrow className="w-3.5 h-3.5 text-[#4cc38a]" weight="regular" />
            Helper delivering food
          </span>
          <p className="font-medium text-sm text-[#efe9de]">
            {assignedVolunteer
              ? `${assignedVolunteer.name} (${assignedVolunteer.vehicle})`
              : translate('Hub helper picking up')}
          </p>
          <p className="text-[#aaa398]">
            {isVolunteerEnRoute && tracking
              ? tracking.locationLabel
              : isArrivedOrReady
              ? `At ${donation.hubName}`
              : `About ${donation.legEtaMinutes} min ride`}
          </p>
        </div>

        <div className="rounded-xl bg-[#262421] border border-[#efe9de]/10 p-3.5 space-y-1">
          <span className="text-[#aaa398] flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5 text-[#4cc38a]" weight="regular" />
            Person receiving meal
          </span>
          <p className="font-medium text-sm text-[#efe9de]">
            {receiver ? receiver.alias : donation.neighbourCodeAlias}
          </p>
          <p className="text-[#aaa398]">
            {receiver
              ? `${receiver.distanceFromHubMeters} m from Hub`
              : `${donation.hubDistanceMeters} m from ${donation.hubName}`}
          </p>
        </div>
      </div>

      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between text-xs text-[#aaa398]">
          <span>{donation.donorName}</span>
          <span>{donation.hubName}</span>
        </div>
        <div
          className="relative h-2.5 rounded-full bg-[#262421] overflow-hidden"
          role="progressbar"
          aria-label={translate('Food delivery progress')}
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-[#4cc38a] transition-[width] duration-700"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="flex items-center gap-1.5 text-[#efe9de]">
            <MapPin className="w-3.5 h-3.5 text-[#4cc38a]" weight="regular" />
            {isVolunteerEnRoute && tracking
              ? `${tracking.distanceRemainingKm} km left`
              : isArrivedOrReady
              ? `Arrived at ${donation.hubName}`
              : `${donation.legDistanceKm} km trip`}
          </span>

          <span className="flex items-center gap-1.5 font-mono tabular-nums font-medium text-[#4cc38a]">
            <Clock className="w-3.5 h-3.5" weight="regular" />
            {isArrivedOrReady
              ? viewerRole === 'neighbour'
                ? translate('At Hub now!')
                : translate('Arrived!')
              : `Arrives in ~${etaMinutes} min (${estimatedArrivalLabel})`}
          </span>
        </div>
      </div>

      {(viewerRole === 'donor' || viewerRole === 'hub') && isVolunteerEnRoute && (
        <div className="pt-3 border-t border-[#efe9de]/10 space-y-2">
          <p className="text-xs text-[#aaa398]">
            {tracking?.usingRealGps
              ? translate('Volunteer has shared their live GPS location.')
              : translate('Showing the estimated route until the volunteer device provides GPS.')}
          </p>
          {liveLocationMapsUrl && (
            <div className="flex flex-wrap gap-2">
              <a
                href={liveLocationMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 px-3 rounded-lg bg-[#15693b] text-[#fdfbf7] text-xs font-medium inline-flex items-center gap-2 hover:bg-[#115530]"
              >
                <MapPin className="w-4 h-4" weight="regular" aria-hidden="true" />
                View volunteer on Google Maps
              </a>
              {hubDirectionsMapsUrl && (
                <a
                  href={hubDirectionsMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 px-3 rounded-lg border border-[#efe9de]/20 text-[#efe9de] text-xs font-medium inline-flex items-center gap-2 hover:bg-[#322f2b]"
                >
                  <NavigationArrow className="w-4 h-4" weight="regular" aria-hidden="true" />
                  Directions to hub
                </a>
              )}
            </div>
          )}
        </div>
      )}

      {viewerRole === 'volunteer' && isVolunteerEnRoute && !isArrivedOrReady && onToggleRealGps && (
        <div className="pt-2 border-t border-[#efe9de]/10 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-[#aaa398]">
            {tracking?.usingRealGps
              ? translate('Your live phone location is being shared')
              : translate('Live GPS is unavailable; route estimate is shown')}
          </span>
          <button
            type="button"
            onClick={onToggleRealGps}
            className={`h-9 px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              tracking?.usingRealGps
                ? 'bg-[#15693b] text-[#fdfbf7]'
                : 'bg-[#262421] border border-[#efe9de]/20 text-[#efe9de] hover:bg-[#322f2b]'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" weight="regular" />
            <span>{tracking?.usingRealGps ? translate('Live GPS On') : translate('Share Phone GPS')}</span>
          </button>
          {gpsError && <p className="w-full text-[11px] text-[#f87171]">{translate(gpsError)}</p>}
        </div>
      )}
    </div>
  );
};