export interface NeighbourhoodHubOption {
  area: string;
  hubName: string;
  lat: number;
  lng: number;
  defaultDistanceMeters: number;
}

export const COLOMBO_HUB_AREAS: NeighbourhoodHubOption[] = [
  {
    area: 'Colombo 03 · Kollupitiya',
    hubName: 'Kollupitiya Community Hall',
    lat: 6.9106,
    lng: 79.8518,
    defaultDistanceMeters: 600,
  },
  {
    area: 'Colombo 04 · Bambalapitiya',
    hubName: 'Bambalapitiya Community Centre',
    lat: 6.8935,
    lng: 79.8553,
    defaultDistanceMeters: 520,
  },
  {
    area: 'Colombo 05 · Havelock Town',
    hubName: 'Havelock Neighbourhood Kitchen',
    lat: 6.8834,
    lng: 79.8691,
    defaultDistanceMeters: 740,
  },
  {
    area: 'Colombo 06 · Wellawatte',
    hubName: 'Wellawatte Community Hub',
    lat: 6.8741,
    lng: 79.8612,
    defaultDistanceMeters: 480,
  },
  {
    area: 'Colombo 07 · Cinnamon Gardens',
    hubName: 'Viharamahadevi Parish Hall',
    lat: 6.9125,
    lng: 79.8648,
    defaultDistanceMeters: 650,
  },
  {
    area: 'Colombo 10 · Maradana',
    hubName: 'Maradana Civic Hub',
    lat: 6.9296,
    lng: 79.8669,
    defaultDistanceMeters: 550,
  },
  {
    area: 'Dehiwala',
    hubName: 'Dehiwala Community Hall',
    lat: 6.8511,
    lng: 79.8659,
    defaultDistanceMeters: 680,
  },
];

export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function getHubCoordinates(hubName: string): { lat: number; lng: number } {
  const found = COLOMBO_HUB_AREAS.find((h) => h.hubName === hubName);
  return found ? { lat: found.lat, lng: found.lng } : { lat: 6.9106, lng: 79.8518 };
}

/**
 * Computes a realistic pickup coordinate near the hub/donor area so
 * Google Maps draws an actual street route from Pickup -> Delivery Hub.
 */
export function getPickupCoordinates(
  donorName: string,
  hubName: string
): { lat: number; lng: number } {
  const hub = getHubCoordinates(hubName);
  let hash = 0;
  for (let i = 0; i < donorName.length; i += 1) {
    hash = (hash * 31 + donorName.charCodeAt(i)) | 0;
  }
  const latOffset = ((Math.abs(hash) % 7) + 4) * 0.0014 * (hash % 2 === 0 ? 1 : -1);
  const lngOffset = (((Math.abs(hash >> 3) % 7) + 4) * 0.0014) * ((hash >> 1) % 2 === 0 ? -1 : 1);
  return {
    lat: Number((hub.lat + latOffset).toFixed(5)),
    lng: Number((hub.lng + lngOffset).toFixed(5)),
  };
}

export function buildGoogleMapsDirectionsUrl(params: {
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
}): string {
  const { originLat, originLng, destLat, destLng } = params;
  return `https://www.google.com/maps/dir/?api=1&origin=${originLat},${originLng}&destination=${destLat},${destLng}&travelmode=driving`;
}

export function buildGoogleMapsEmbedUrl(params: {
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
}): string {
  const { originLat, originLng, destLat, destLng } = params;
  return `https://maps.google.com/maps?saddr=${originLat},${originLng}&daddr=${destLat},${destLng}&output=embed`;
}

/**
 * Returns true once the batch has arrived at the destination Hub
 * either by stage transition or tracked live location proximity during drop-off drive.
 */
export function hasLocationArrived(donation: {
  stage: string;
  deliveryPhase?: string;
  liveTracking?: {
    progressPct: number;
    distanceRemainingKm: number;
  };
}): boolean {
  if (
    donation.stage === 'arrived_at_hub' ||
    donation.stage === 'ready_for_neighbour' ||
    donation.stage === 'collected'
  ) {
    return true;
  }
  if (!donation.liveTracking) return false;
  // Driving to pickup or inspecting at pickup hasn't reached delivery Hub yet
  if (donation.deliveryPhase === 'to_pickup' || donation.deliveryPhase === 'pickup_check') {
    return false;
  }
  return (
    donation.liveTracking.progressPct >= 95 ||
    donation.liveTracking.distanceRemainingKm <= 0.15
  );
}

export interface ResolvedLocation {
  areaLabel: string;
  hubName: string;
  distanceMeters: number;
  source: 'gps' | 'manual';
}

export function resolveNearestHub(lat: number, lng: number): NeighbourhoodHubOption & { distanceMeters: number } {
  let best = COLOMBO_HUB_AREAS[0];
  let bestDist = Infinity;
  for (const item of COLOMBO_HUB_AREAS) {
    const d = haversineMeters(lat, lng, item.lat, item.lng);
    if (d < bestDist) {
      bestDist = d;
      best = item;
    }
  }
  return {
    ...best,
    distanceMeters: Math.max(150, Math.round(bestDist / 10) * 10),
  };
}

/**
 * Attempts browser geolocation and resolves a readable area name + nearest hub.
 * Uses local Colombo centroids immediately and optionally refines the suburb name via OpenStreetMap if online.
 */
export async function detectBrowserLocation(lowDataMode: boolean): Promise<ResolvedLocation> {
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    throw new Error('Location detection is not supported on this browser.');
  }

  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,
      timeout: 7000,
      maximumAge: 120000,
    });
  });

  const { latitude, longitude } = position.coords;
  const nearest = resolveNearestHub(latitude, longitude);

  // If far outside Colombo (> 25 km), label coordinates or try lightweight reverse geocode when online & not in low-data mode
  let areaLabel = nearest.area;
  let hubName = nearest.hubName;
  let distanceMeters = nearest.distanceMeters;

  if (nearest.distanceMeters > 25000) {
    areaLabel = `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`;
    hubName = 'Nearest Local Community Hub';
    distanceMeters = 800;

    if (!lowDataMode && navigator.onLine) {
      try {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 2500);
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,
          { signal: controller.signal }
        );
        window.clearTimeout(timer);
        if (res.ok) {
          const data = (await res.json()) as {
            address?: {
              suburb?: string;
              neighbourhood?: string;
              city?: string;
              town?: string;
              village?: string;
            };
          };
          const addr = data.address;
          const place =
            addr?.suburb || addr?.neighbourhood || addr?.town || addr?.city || addr?.village;
          if (place) {
            areaLabel = place;
            hubName = `${place} Community Hub`;
          }
        }
      } catch {
        // Offline or blocked — keep coordinate label gracefully
      }
    }
  }

  return {
    areaLabel,
    hubName,
    distanceMeters,
    source: 'gps',
  };
}

export function resolveManualLocation(input: string): ResolvedLocation {
  const cleaned = input.trim();
  const lower = cleaned.toLowerCase();
  const matched = COLOMBO_HUB_AREAS.find(
    (h) =>
      h.area.toLowerCase().includes(lower) ||
      h.hubName.toLowerCase().includes(lower) ||
      lower.includes(h.area.split('·')[1]?.trim().toLowerCase() || '')
  );

  if (matched) {
    return {
      areaLabel: matched.area,
      hubName: matched.hubName,
      distanceMeters: matched.defaultDistanceMeters,
      source: 'manual',
    };
  }

  return {
    areaLabel: cleaned,
    hubName: `${cleaned} Community Hub`,
    distanceMeters: 650,
    source: 'manual',
  };
}
