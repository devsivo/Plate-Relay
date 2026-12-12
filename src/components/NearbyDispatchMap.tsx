import React from 'react';
import { MapPin, NavigationArrow, Users } from '@phosphor-icons/react';
import { useLanguageCopy } from '../logic/languageContext';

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
  const { translate } = useLanguageCopy();
  const isHubMode = mode === 'hubs';
  const mockMarkers = isHubMode
    ? [
        { label: 'Hub 1', left: '22%', top: '28%' },
        { label: 'Hub 2', left: '69%', top: '22%' },
        { label: 'Hub 3', left: '54%', top: '61%' },
        { label: 'Hub 4', left: '82%', top: '72%' },
        { label: 'Hub 5', left: '31%', top: '78%' },
      ]
    : [
        { label: 'Volunteer 1', left: '24%', top: '30%' },
        { label: 'Volunteer 2', left: '70%', top: '24%' },
        { label: 'Volunteer 3', left: '53%', top: '64%' },
        { label: 'Volunteer 4', left: '81%', top: '73%' },
      ];
  const mapUrl = `https://maps.google.com/maps?q=${anchor.lat},${anchor.lng}&z=14&output=embed`;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${anchor.lat},${anchor.lng}`;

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
        <span className="shrink-0 rounded-full bg-[#e7f2e4] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#15693b]">
          Mock locations
        </span>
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
        <a href={mapsUrl} target="_blank" rel="noreferrer" className="absolute bottom-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#1f1b16] shadow-md" aria-label={translate("Open this area in Google Maps")}>
          <NavigationArrow size={18} weight="fill" />
        </a>
        <div className="pointer-events-none absolute inset-0" aria-label={translate(isHubMode ? 'Mock nearby hub markers' : 'Mock nearby volunteer markers')}>
          {mockMarkers.map((marker) => (
            <div
              key={translate(marker.label)}
              className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1"
              style={{ left: marker.left, top: marker.top }}
            >
              <span className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-white shadow-lg ${isHubMode ? 'bg-[#16834a]' : 'bg-[#315b9a]'}`}>
                {isHubMode ? <MapPin size={16} weight="fill" className="text-white" /> : <Users size={16} weight="fill" className="text-white" />}
              </span>
              <span className="rounded-md bg-white/95 px-1.5 py-0.5 text-[9px] font-semibold text-[#1f1b16] shadow">{translate(marker.label)}</span>
            </div>
          ))}
        </div>
      </div>



      <p className="border-t border-[#1f1b16]/10 bg-[#f6f3ec] px-4 py-2.5 text-[10px] leading-relaxed text-[#746b60]">
        {isHubMode
          ? translate('Illustrative hub markers only. These sample positions are for layout preview and do not represent live hub locations.')
          : translate('Illustrative volunteer markers only. These sample positions are for layout preview and do not represent real volunteer locations.')}
      </p>
    </section>
  );
};
