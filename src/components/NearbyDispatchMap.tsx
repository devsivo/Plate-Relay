import React from 'react';
import { MapPin, NavigationArrow, Users } from '@phosphor-icons/react';
import { useLanguageCopy } from '../logic/languageContext';

type NearbyDispatchMapProps = {
  mode: 'hubs' | 'volunteers';
  anchor: { lat: number; lng: number };
  placeLabel: string;
  donationTitle: string;
};

type MapMarker = {
  label: string;
  lat: number;
  lng: number;
};

// Real, mapped public landmarks in central Colombo. These are only used as
// visual sample points; they are not partner hubs or volunteer GPS positions.
const COLOMBO_SAMPLE_POINTS: MapMarker[] = [
  { label: 'Sample 1', lat: 6.91639, lng: 79.85639 }, // Gangaramaya Temple
  { label: 'Sample 2', lat: 6.9147, lng: 79.8617 }, // Viharamahadevi Park
  { label: 'Sample 3', lat: 6.9167, lng: 79.8567 }, // Seema Malaka area
  { label: 'Sample 4', lat: 6.92468, lng: 79.84466 }, // Galle Face Green
  { label: 'Sample 5', lat: 6.92014, lng: 79.85436 }, // Nawaloka / Gangarama area
];

const isNearColomboSamples = (anchor: { lat: number; lng: number }) =>
  COLOMBO_SAMPLE_POINTS.some((point) => {
    const latKm = (point.lat - anchor.lat) * 111;
    const lngKm = (point.lng - anchor.lng) * 111 * Math.cos((anchor.lat * Math.PI) / 180);
    return Math.hypot(latKm, lngKm) <= 4.5;
  });

export const NearbyDispatchMap: React.FC<NearbyDispatchMapProps> = ({
  mode,
  anchor,
  placeLabel,
  donationTitle,
}) => {
  const { translate } = useLanguageCopy();
  const isHubMode = mode === 'hubs';
  const showSamplePoints = isHubMode && isNearColomboSamples(anchor);
  // Clearly-labelled demo-only volunteer pins are positioned around the selected
  // hub so the helper desk map is populated during demonstrations. They are not
  // real people, live GPS positions, or dispatchable volunteers.
  const volunteerDemoPoints: MapMarker[] = [
    { label: 'Demo volunteer 1', lat: anchor.lat + 0.0021, lng: anchor.lng + 0.0017 },
    { label: 'Demo volunteer 2', lat: anchor.lat - 0.0018, lng: anchor.lng + 0.0025 },
    { label: 'Demo volunteer 3', lat: anchor.lat + 0.0012, lng: anchor.lng - 0.0022 },
  ];
  const markers = isHubMode
    ? showSamplePoints ? COLOMBO_SAMPLE_POINTS : []
    : volunteerDemoPoints;

  // Fit the pickup point and all sample landmarks into one map view.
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
  const mapUrl = `https://maps.google.com/maps?q=${centerLat},${centerLng}&z=${isHubMode ? 13 : 15}&output=embed`;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${anchor.lat},${anchor.lng}`;

  // Place pins using their actual latitude/longitude within the fitted area.
  // Padding keeps edge markers and labels inside the map viewport.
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
          <p className="mt-0.5 truncate text-xs text-[#6b6257]">
            {translate(isHubMode ? 'Nearby mapped hubs for' : 'Volunteer search around')} {donationTitle}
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

        <div className="absolute bottom-3 left-3 rounded-lg bg-white/95 px-3 py-2 shadow-md backdrop-blur">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#777064]">{translate('Search area')}</p>
          <p className="max-w-[190px] truncate text-xs font-semibold text-[#1f1b16]">{placeLabel}</p>
        </div>
        <a href={mapsUrl} target="_blank" rel="noreferrer" className="absolute bottom-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#1f1b16] shadow-md" aria-label={translate('Open this area in Google Maps')}>
          <NavigationArrow size={18} weight="fill" />
        </a>

        {positionedMarkers.length > 0 && (
          <div className="pointer-events-none absolute inset-0" aria-label={translate('Illustrative mapped landmark sample points')}>
            {positionedMarkers.map((marker) => (
              <div
                key={marker.label}
                className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1"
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
            ? translate('Sample markers use real Colombo landmark coordinates for map layout only. They are not live hub locations or confirmed partners.')
            : translate('No sample hub markers are available for this area. Live hub locations appear when verified data is connected.')
          : translate('Demo-only volunteer markers show example nearby positions for this screen. They are simulated and are not real volunteers or live GPS tracking.')}
      </p>
    </section>
  );
};
