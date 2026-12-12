import React from 'react';
import {
  ArrowSquareOut,
  CheckCircle,
  Clock,
  Crosshair,
  MapPin,
  NavigationArrow,
} from '@phosphor-icons/react';
import type { DeliveryLegPhase, RelayDonation } from '../types';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  getHubCoordinates,
  getPickupCoordinates,
} from '../logic/location';
import { useLanguageCopy } from '../logic/languageContext';

interface UberMapDriveCardProps {
  donation: RelayDonation;
  phase: DeliveryLegPhase;
  onToggleRealGps?: () => void;
  onArrivedAtPickup?: () => void;
  gpsError?: string | null;
}

export const UberMapDriveCard: React.FC<UberMapDriveCardProps> = ({
  donation,
  phase,
  onToggleRealGps,
  onArrivedAtPickup,
  gpsError,
}) => {
  const { copy, translate } = useLanguageCopy();
  const tracking = donation.liveTracking;
  const hubCoords = getHubCoordinates(donation.hubName);
  const pickupCoords =
    tracking?.pickupLat && tracking?.pickupLng
      ? { lat: tracking.pickupLat, lng: tracking.pickupLng }
      : getPickupCoordinates(donation.donorName, donation.hubName);
  const dropoffCoords =
    tracking?.dropoffLat && tracking?.dropoffLng
      ? { lat: tracking.dropoffLat, lng: tracking.dropoffLng }
      : hubCoords;

  const isToPickup = phase === 'to_pickup';
  const isAtPickupCheck = phase === 'pickup_check';

  const currentLat = tracking?.lat ?? pickupCoords.lat - 0.006;
  const currentLng = tracking?.lng ?? pickupCoords.lng - 0.005;

  const destCoords = isToPickup || isAtPickupCheck ? pickupCoords : dropoffCoords;
  const originLat = isToPickup ? currentLat : pickupCoords.lat;
  const originLng = isToPickup ? currentLng : pickupCoords.lng;

  const embedUrl = buildGoogleMapsEmbedUrl({
    originLat,
    originLng,
    destLat: destCoords.lat,
    destLng: destCoords.lng,
  });

  const directionsUrl = buildGoogleMapsDirectionsUrl({
    originLat: tracking?.usingRealGps ? currentLat : originLat,
    originLng: tracking?.usingRealGps ? currentLng : originLng,
    destLat: destCoords.lat,
    destLng: destCoords.lng,
  });

  const steps: { id: DeliveryLegPhase; label: string }[] = [
    { id: 'to_pickup', label: copy.widgets.step1DrivePickup },
    { id: 'pickup_check', label: copy.widgets.step2AiCheck },
    { id: 'to_dropoff', label: copy.widgets.step3DriveDropoff },
  ];

  const destinationTitle =
    isToPickup || isAtPickupCheck ? donation.donorName : donation.hubName;
  const destinationSubtitle =
    isToPickup || isAtPickupCheck
      ? `Pickup point · ${donation.donorArea}`
      : `Delivery point · ${donation.hubArea}`;

  return (
    <div className="pr-card-reveal rounded-2xl border border-[#1f1b16]/15 bg-[#1c1a18] text-[#efe9de] overflow-hidden">
      {/* Top 3-session bar */}
      <div className="px-5 pt-4 pb-3 border-b border-[#efe9de]/10 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4cc38a]">
            <NavigationArrow className="w-4 h-4" weight="fill" aria-hidden="true" />
            <span>
              {isToPickup
                ? copy.widgets.liveToPickup
                : isAtPickupCheck
                ? copy.widgets.atPickupAi
                : copy.widgets.liveToHub}
            </span>
          </span>

          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#15693b] text-[#fdfbf7] text-xs font-medium hover:bg-[#115530]"
          >
            <span>{copy.widgets.openMaps}</span>
            <ArrowSquareOut className="w-3.5 h-3.5" weight="bold" aria-hidden="true" />
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {steps.map((s) => {
            const active = phase === s.id;
            const passed =
              (s.id === 'to_pickup' && phase !== 'to_pickup') ||
              (s.id === 'pickup_check' && phase === 'to_dropoff');
            return (
              <div
                key={s.id}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-center border ${
                  active
                    ? 'bg-[#15693b]/25 border-[#4cc38a]/50 text-[#4cc38a]'
                    : passed
                    ? 'bg-[#262421] border-[#4cc38a]/25 text-[#efe9de]'
                    : 'bg-[#262421] border-[#efe9de]/10 text-[#aaa398]'
                }`}
              >
                {passed ? '✓ ' : ''}
                {s.label}
              </div>
            );
          })}
        </div>
      </div>

      {/* Embedded Interactive Google Map */}
      {!isAtPickupCheck && (
        <div className="relative bg-[#262421] h-52 sm:h-64 md:h-72 w-full border-b border-[#efe9de]/10">
          <iframe
            title={`Google Maps route to ${destinationTitle}`}
            src={embedUrl}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="w-full h-full border-0"
          />
        </div>
      )}

      {/* Destination Info & GPS Controls */}
      <div className="p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs text-[#aaa398] flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#4cc38a]" weight="regular" aria-hidden="true" />
            <span>{destinationSubtitle}</span>
          </p>
          <p className="text-base font-medium text-[#efe9de]">{destinationTitle}</p>
          {tracking && !isAtPickupCheck && (
            <p className="text-xs text-[#4cc38a] font-mono tabular-nums flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" weight="regular" aria-hidden="true" />
              <span>
                {tracking.distanceRemainingKm} km · ~{tracking.etaMinutes} min ·{' '}
                {tracking.locationLabel}
              </span>
            </p>
          )}
        </div>

        {!isAtPickupCheck && (
          <div className="flex flex-col items-end gap-2">
            <div className="flex flex-wrap items-center justify-end gap-2">
              {onToggleRealGps && (
                <button
                  type="button"
                  onClick={onToggleRealGps}
                  className={`h-9 px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                    tracking?.usingRealGps
                      ? 'bg-[#15693b] text-[#fdfbf7]'
                      : 'bg-[#262421] border border-[#efe9de]/20 text-[#efe9de] hover:bg-[#322f2b]'
                  }`}
                >
                  <Crosshair className="w-3.5 h-3.5" weight="regular" aria-hidden="true" />
                  <span>{tracking?.usingRealGps ? translate('Live GPS On') : translate('Use Phone GPS')}</span>
                </button>
              )}

              {isToPickup && onArrivedAtPickup && (
                <button
                  type="button"
                  onClick={onArrivedAtPickup}
                  className="h-9 px-3.5 rounded-lg bg-[#15693b] text-[#fdfbf7] text-xs font-semibold hover:bg-[#115530] inline-flex items-center gap-1.5 transition-colors"
                >
                  <CheckCircle className="w-4 h-4" weight="fill" aria-hidden="true" />
                  <span>{translate('Arrived at Donor Location')}</span>
                </button>
              )}
            </div>
            {gpsError && <p className="text-[11px] text-[#f87171]">{gpsError}</p>}
          </div>
        )}
      </div>
    </div>
  );
};