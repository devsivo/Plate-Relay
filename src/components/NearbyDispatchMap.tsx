import React from 'react';
import { MapPin, NavigationArrow, Users } from '@phosphor-icons/react';
import { useLanguageCopy } from '../logic/languageContext';

type NearbyDispatchMapProps = {
  mode: 'hubs' | 'volunteers';
  anchor: { lat: number; lng: number };
  placeLabel: string;
  donationTitle: string;
  hasVolunteers?: boolean;
};

type MapMarker = {
  label: string;
  lat: number;
  lng: number;
};

// Illustrative Moratuwa hub pins are kept on the inland/eastern side
// of the coastal map area so none are plotted offshore. These are demo
// markers only, not verified operating community hubs.
const MORATUWA_SAMPLE_POINTS = [
  { label: 'University of Moratuwa demo hub', lat: 6.79719, lng: 79.90109 },
  { label: 'Katubedda demo hub', lat: 6.7982, lng: 79.9048 },
  { label: 'Moratuwa community demo hub', lat: 6.7958, lng: 79.9070 },
];

const isNearMoratuwaSamples = (anchor: { lat: number; lng: number }) =>
  MORATUWA_SAMPLE_POINTS.some((point) => {
    const latKm = (point.lat - anchor.lat) * 111;
    const lngKm = (point.lng - anchor.lng) * 111 * Math.cos((anchor.lat * Math.PI) / 180);
    return Math.hypot(latKm, lngKm) <= 4.5;
  });

export const NearbyDispatchMap: React.FC<NearbyDispatchMapProps> = ({
  mode,
  anchor,
  placeLabel,
  hasVolunteers = true,
}) => {
  const { translate } = useLanguageCopy();
  const isHubMode = mode === 'hubs';
  const showSamplePoints = isHubMode && isNearMoratuwaSamples(anchor);
  // Keep illustrative volunteers east (inland) of the Moratuwa coastal
  // anchor. The previous offsets placed some markers west of the shoreline,
  // making them appear in the sea on the map.
  const volunteerDemoPoints: MapMarker[] = [
    { label: 'Demo volunteer 1', lat: anchor.lat + 0.0016, lng: anchor.lng + 0.0045 },
    { label: 'Demo volunteer 2', lat: anchor.lat, lng: anchor.lng + 0.0065 },
    { label: 'Demo volunteer 3', lat: anchor.lat - 0.0016, lng: anchor.lng + 0.0085 },
  ];
  const markers = isHubMode
    ? showSamplePoints ? MORATUWA_SAMPLE_POINTS : []
    : hasVolunteers ? volunteerDemoPoints : [];

  const bounds = [
    { lat: anchor.lat, lng: anchor.lng },
    ...markers.map(({ lat, lng }) => ({ lat, lng })),
  ];
  const minLat = Math.min(...bounds.map((point) => point.lat));
  const maxLat = Math.max(...bounds.map((point) => point.lat));
  const minLng = Math.min(...bounds.map((point) => point.lng));
  const maxLng = Math.max(...bounds.map((point) => point.lng));
  const centerLat = (minLat + maxLat) / 2;
  const centerLng = (minLng + maxLng) / 2;
  const mapPadding = isHubMode ? 0.018 : 0.008;
  const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${(centerLng - mapPadding).toFixed(6)}%2C${(centerLat - mapPadding).toFixed(6)}%2C${(centerLng + mapPadding).toFixed(6)}%2C${(centerLat + mapPadding).toFixed(6)}&layer=mapnik&marker=${anchor.lat}%2C${anchor.lng}`;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${anchor.lat},${anchor.lng}`;

  const latRange = Math.max(maxLat - minLat, 0.012);
  const lngRange = Math.max(maxLng - minLng, 0.012);
  const positionedMarkers = markers.map((marker) => ({
    ...marker,
    left: `${12 + ((marker.lng - minLng) / lngRange) * 76}%`,
    top: `${12 + ((maxLat - marker.lat) / latRange) * 76}%`,
  }));

  return (
    <section className="pr-nearby-dispatch-map overflow-hidden rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] shadow-sm" aria-label={translate(isHubMode ? 'Nearby hub map' : 'Nearby volunteer map')}>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#1f1b16]">
            {translate(isHubMode ? 'Finding nearby hubs' : 'Finding nearby volunteers')}
          </p>
          
        </div>
      </div>

      <div className="pr-nearby-dispatch-map__viewport relative h-[250px] overflow-hidden bg-[#e8ece8] sm:h-[310px]">
        <iframe
          title={translate(isHubMode ? 'Map around the donation pickup' : 'Map around the accepted hub')}
          src={mapUrl}
          className="absolute inset-0 h-full w-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />

        <div className="pr-nearby-scan-layer pointer-events-none absolute inset-0 z-[1]" aria-hidden="true">
          <div className="pr-nearby-scan-radar">
            <span className="pr-nearby-scan-ring pr-nearby-scan-ring--one" />
            <span className="pr-nearby-scan-ring pr-nearby-scan-ring--two" />
            <span className="pr-nearby-scan-ring pr-nearby-scan-ring--three" />
            <span className="pr-nearby-scan-sweep" />
            <span className="pr-nearby-scan-origin" />
          </div>
        </div>

        <div className="absolute left-3 top-3 z-[3] flex h-8 w-8 items-center justify-center rounded-full border border-white/70 bg-[#123b29]/90 shadow-lg backdrop-blur" aria-hidden="true">
          <span className="pr-nearby-scan-live-dot" />
        </div>

        <div className="absolute bottom-3 left-3 max-w-[calc(100%-5rem)] z-[3] rounded-lg bg-white/95 px-3 py-2 shadow-md backdrop-blur">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#777064]">{translate('Search area')}</p>
          <p className="max-w-[190px] truncate text-xs font-semibold text-[#1f1b16]">{placeLabel}</p>
        </div>
        <a href={mapsUrl} target="_blank" rel="noreferrer" className="absolute bottom-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#1f1b16] shadow-md" aria-label={translate('Open this area in Google Maps')}>
          <NavigationArrow size={18} weight="fill" />
        </a>

        {positionedMarkers.length > 0 && (
          <div className="pointer-events-none absolute inset-x-8 top-4 bottom-16 z-[2]" aria-label={translate('Illustrative mapped landmark sample points')}>
            {positionedMarkers.map((marker) => (
              <div
                key={marker.label}
                className="pr-nearby-map-marker absolute w-max max-w-28 text-center flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1"
                style={{ left: marker.left, top: marker.top }}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#16834a] shadow-lg">
                  {isHubMode ? <MapPin size={16} weight="fill" className="text-white" /> : <Users size={16} weight="fill" className="text-white" />}
                </span>
                <span className="rounded-md bg-white/95 px-1.5 py-0.5 text-[9px] font-semibold text-[#1f1b16] shadow">{translate(marker.label)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="border-t border-[#1f1b16]/10 bg-[#f6f3ec] px-4 py-2.5 text-[10px] leading-relaxed text-[#746b60]">
        {isHubMode
          ? showSamplePoints
            ? translate('The University of Moratuwa marker is a demo hub location only, not a verified operating food hub.')
            : translate('No sample hub markers are available for this area. Live hub locations appear when verified data is connected.')
          : translate('Demo-only volunteer markers show example nearby positions for this screen. They are simulated and are not real volunteers or live GPS tracking.')}
      </p>
    </section>
  );
};
