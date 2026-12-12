import React from 'react';
import { MapPin, NavigationArrow, Users } from '@phosphor-icons/react';
import { COLOMBO_HUB_AREAS, haversineMeters } from '../logic/location';

type NearbyDispatchMapProps = {
  mode: 'hubs' | 'volunteers';
  anchor: { lat: number; lng: number };
  placeLabel: string;
  donationTitle: string;
};

export const NearbyDispatchMap: React.FC<NearbyDispatchMapProps> = ({
  mode,
  anchor,
  placeLabel,
  donationTitle,
}) => {
  const isHubMode = mode === 'hubs';
  const nearbyHubs = COLOMBO_HUB_AREAS
    .map((hub) => ({
      ...hub,
      distanceMeters: haversineMeters(anchor.lat, anchor.lng, hub.lat, hub.lng),
    }))
    .sort((a, b) => a.distanceMeters - b.distanceMeters)
    .slice(0, 5);
  const mapUrl = `https://maps.google.com/maps?q=${anchor.lat},${anchor.lng}&z=14&output=embed`;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${anchor.lat},${anchor.lng}`;

  return (
    <section className="pr-nearby-dispatch-map overflow-hidden rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] shadow-sm" aria-label={isHubMode ? 'Nearby hub map' : 'Nearby volunteer map'}>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#1f1b16]">
            {isHubMode ? 'Finding nearby hubs' : 'Finding nearby volunteers'}
          </p>
          <p className="mt-0.5 truncate text-xs text-[#6b6257]">
            {isHubMode ? 'Nearby mapped hubs for' : 'Volunteer search around'} {donationTitle}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-[#e7f2e4] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#15693b]">
          Live map
        </span>
      </div>

      <div className="pr-nearby-dispatch-map__viewport relative h-[250px] overflow-hidden bg-[#e8ece8] sm:h-[310px]">
        <iframe
          title={isHubMode ? 'Map around the donation pickup' : 'Map around the accepted hub'}
          src={mapUrl}
          className="absolute inset-0 h-full w-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
        <div className="absolute bottom-3 left-3 rounded-lg bg-white/95 px-3 py-2 shadow-md backdrop-blur">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#777064]">Search area</p>
          <p className="max-w-[190px] truncate text-xs font-semibold text-[#1f1b16]">{placeLabel}</p>
        </div>
        <a href={mapsUrl} target="_blank" rel="noreferrer" className="absolute bottom-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#1f1b16] shadow-md" aria-label="Open this area in Google Maps">
          <NavigationArrow size={18} weight="fill" />
        </a>
      </div>

      {isHubMode ? (
        <div className="pr-nearby-dispatch-map__list space-y-1 p-3">
          {nearbyHubs.map((hub) => {
            const distanceKm = (hub.distanceMeters / 1000).toFixed(1);
            const hubMapUrl = `https://www.google.com/maps/search/?api=1&query=${hub.lat},${hub.lng}`;
            return (
              <a
                key={hub.hubName}
                href={hubMapUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-[#f3f0e9]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e7f2e4] text-[#15693b]">
                  <MapPin size={17} weight="fill" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-[#1f1b16]">{hub.hubName}</span>
                  <span className="block truncate text-xs text-[#746b60]">{hub.area}</span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-xs font-semibold tabular-nums text-[#1f1b16]">{distanceKm} km</span>
                  <span className="mt-0.5 block text-[11px] text-[#15693b]">View location ↗</span>
                </span>
              </a>
            );
          })}
        </div>
      ) : (
        <div className="flex items-start gap-3 p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e9edf4] text-[#26374d]">
            <Users size={17} weight="fill" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#1f1b16]">Waiting for volunteer location</p>
            <p className="mt-1 text-xs leading-relaxed text-[#746b60]">
              Volunteer pins will appear here when volunteers share their live GPS location. No sample or guessed positions are shown.
            </p>
          </div>
        </div>
      )}

      <p className="border-t border-[#1f1b16]/10 bg-[#f6f3ec] px-4 py-2.5 text-[10px] leading-relaxed text-[#746b60]">
        {isHubMode
          ? 'Hub pins and distances use the saved coordinates for each listed hub. Select a hub to open its exact map location.'
          : 'The map is centred on the delivery area. Volunteer positions are shown only when real GPS coordinates are available.'}
      </p>
    </section>
  );
};
