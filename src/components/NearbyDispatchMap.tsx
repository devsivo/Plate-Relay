import React from 'react';
import { Clock, MapPin, NavigationArrow, Users } from '@phosphor-icons/react';
import { getHubCoordinates, getPickupCoordinates } from '../logic/location';

type NearbyDispatchMapProps = {
  mode: 'hubs' | 'volunteers';
  anchor: { lat: number; lng: number };
  placeLabel: string;
  donationTitle: string;
};

const DEMO_HUBS = [
  { name: 'Kollupitiya Community Hall', area: 'Colombo 03', distance: '0.6 km', eta: '3 min', x: '48%', y: '39%' },
  { name: 'Bambalapitiya Community Centre', area: 'Colombo 04', distance: '1.4 km', eta: '6 min', x: '25%', y: '58%' },
  { name: 'Havelock Neighbourhood Kitchen', area: 'Colombo 05', distance: '2.1 km', eta: '8 min', x: '72%', y: '25%' },
];

const DEMO_VOLUNTEERS = [
  { name: 'Kasun', vehicle: 'Scooter', distance: '0.4 km', eta: '2 min', x: '27%', y: '30%' },
  { name: 'Amaya', vehicle: 'Bicycle', distance: '0.8 km', eta: '4 min', x: '68%', y: '44%' },
  { name: 'Nimal', vehicle: 'Motorbike', distance: '1.2 km', eta: '5 min', x: '42%', y: '68%' },
];

export const NearbyDispatchMap: React.FC<NearbyDispatchMapProps> = ({
  mode,
  anchor,
  placeLabel,
  donationTitle,
}) => {
  const isHubMode = mode === 'hubs';
  const items = isHubMode ? DEMO_HUBS : DEMO_VOLUNTEERS;
  const mapUrl = `https://maps.google.com/maps?q=${anchor.lat},${anchor.lng}&z=14&output=embed`;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${anchor.lat},${anchor.lng}`;

  return (
    <section className="overflow-hidden rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] shadow-sm" aria-label={isHubMode ? 'Nearby hub map' : 'Nearby volunteer map'}>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#1f1b16]">
            {isHubMode ? 'Finding nearby hubs' : 'Finding nearby volunteers'}
          </p>
          <p className="mt-0.5 truncate text-xs text-[#6b6257]">
            {isHubMode ? 'Choose a hub for' : 'Matching a delivery volunteer for'} {donationTitle}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-[#fff1d6] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#8a520d]">
          Demo map
        </span>
      </div>

      <div className="relative h-[250px] overflow-hidden bg-[#e8ece8] sm:h-[310px]">
        <iframe
          title={isHubMode ? 'Map around the donation pickup' : 'Map around the accepted hub'}
          src={mapUrl}
          className="absolute inset-0 h-full w-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-[#17221b]/10" />
        <div className="pointer-events-none absolute left-[49%] top-[48%] z-10 -translate-x-1/2 -translate-y-1/2">
          <span className="relative flex h-8 w-8 items-center justify-center rounded-full border-[3px] border-white bg-[#1c1a18] text-white shadow-lg">
            <MapPin size={15} weight="fill" />
            <span className="absolute -inset-2 animate-ping rounded-full border border-[#15693b]/60" />
          </span>
        </div>
        {items.map((item, index) => (
          <div key={item.name} className="absolute z-20 -translate-x-1/2 -translate-y-1/2" style={{ left: item.x, top: item.y }}>
            <div className="flex items-center gap-1.5 rounded-full border border-white bg-white px-2 py-1 shadow-lg">
              <span className={`flex h-6 w-6 items-center justify-center rounded-full text-white ${isHubMode ? 'bg-[#15693b]' : 'bg-[#252a31]'}`}>
                {isHubMode ? <MapPin size={13} weight="fill" /> : <Users size={13} weight="fill" />}
              </span>
              <span className="text-[10px] font-bold tabular-nums text-[#1f1b16]">{item.eta}</span>
            </div>
            <span className="mx-auto mt-1 block h-2.5 w-2.5 rotate-45 border-b border-r border-white bg-white shadow" />
          </div>
        ))}
        <div className="absolute bottom-3 left-3 rounded-lg bg-white/95 px-3 py-2 shadow-md backdrop-blur">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#777064]">Pickup area</p>
          <p className="max-w-[190px] truncate text-xs font-semibold text-[#1f1b16]">{placeLabel}</p>
        </div>
        <a href={mapsUrl} target="_blank" rel="noreferrer" className="absolute bottom-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#1f1b16] shadow-md" aria-label="Open this area in Google Maps">
          <NavigationArrow size={18} weight="fill" />
        </a>
      </div>

      <div className="space-y-1 p-3">
        {items.map((item, index) => (
          <div key={item.name} className="flex items-center gap-3 rounded-xl px-2 py-2.5">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${isHubMode ? 'bg-[#e7f2e4] text-[#15693b]' : 'bg-[#e9edf4] text-[#26374d]'}`}>
              {isHubMode ? <MapPin size={17} weight="fill" /> : <Users size={17} weight="fill" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[#1f1b16]">{item.name}</p>
              <p className="truncate text-xs text-[#746b60]">{('area' in item ? item.area : item.vehicle)}</p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-xs font-semibold tabular-nums text-[#1f1b16]">{item.distance}</p>
              <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-[#15693b]"><Clock size={12} /> {item.eta}</p>
            </div>
          </div>
        ))}
      </div>
      <p className="border-t border-[#1f1b16]/10 bg-[#f6f3ec] px-4 py-2.5 text-[10px] leading-relaxed text-[#746b60]">
        Illustrative nearby {isHubMode ? 'hub' : 'volunteer'} locations and ETAs for the demo. These are not live availability or real people.
      </p>
    </section>
  );
};
