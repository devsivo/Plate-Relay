import type { RelayDonation } from '../types';

export interface NeighbourhoodHubOption {
  area: string;
  hubName: string;
  lat: number;
  lng: number;
  defaultDistanceMeters: number;
}

export const MORATUWA_HUB_AREAS: NeighbourhoodHubOption[] = [
  {
    area: 'University of Moratuwa · Katubedda',
    hubName: 'University of Moratuwa Community Hub',
    lat: 6.79719,
    lng: 79.90109,
    defaultDistanceMeters: 500,
  },
];

export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function getHubCoordinates(hubName: string): { lat: number; lng: number } {
  const found = MORATUWA_HUB_AREAS.find((h) => h.hubName === hubName);
  return found ? { lat: found.lat, lng: found.lng } : { lat: 6.79719, lng: 79.90109 };
}

export function getPickupCoordinates(donorName: string, hubName: string): { lat: number; lng: number } {
  const hub = getHubCoordinates(hubName);
  let hash = 0;
  for (let i = 0; i < donorName.length; i += 1) hash = (hash * 31 + donorName.charCodeAt(i)) | 0;
  const latOffset = ((Math.abs(hash) % 7) + 4) * 0.0014 * (hash % 2 === 0 ? 1 : -1);
  const lngOffset = (((Math.abs(hash >> 3) % 7) + 4) * 0.0014) * ((hash >> 1) % 2 === 0 ? -1 : 1);
  return { lat: Number((hub.lat + latOffset).toFixed(5)), lng: Number((hub.lng + lngOffset).toFixed(5)) };
}

export function getDonationPickupCoordinates(donation: Pick<RelayDonation, 'donorName' | 'hubName' | 'donorLat' | 'donorLng'>) {
  const hub = getDonationHubCoordinates(donation);
  if (typeof donation.donorLat === 'number' && Number.isFinite(donation.donorLat) &&
      typeof donation.donorLng === 'number' && Number.isFinite(donation.donorLng)) {
    const sameAsHub = Math.abs(donation.donorLat - hub.lat) < 0.00005 &&
      Math.abs(donation.donorLng - hub.lng) < 0.00005;
    if (!sameAsHub) return { lat: donation.donorLat, lng: donation.donorLng };
  }
  return getPickupCoordinates(donation.donorName, donation.hubName);
}

export function getDonationHubCoordinates(donation: Pick<RelayDonation, 'hubName' | 'hubLat' | 'hubLng'>) {
  if (typeof donation.hubLat === 'number' && typeof donation.hubLng === 'number') {
    return { lat: donation.hubLat, lng: donation.hubLng };
  }
  return getHubCoordinates(donation.hubName);
}

export function buildGoogleMapsLocationUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`;
}

export function buildGoogleMapsDirectionsUrl(params: { originLat?: number; originLng?: number; destLat: number; destLng: number }): string {
  const { originLat, originLng, destLat, destLng } = params;
  const origin = originLat !== undefined && originLng !== undefined ? `&origin=${originLat},${originLng}` : '';
  return `https://www.google.com/maps/dir/?api=1${origin}&destination=${destLat},${destLng}&travelmode=driving`;
}

export function buildGoogleMapsEmbedUrl(params: { originLat?: number; originLng?: number; destLat: number; destLng: number }): string {
  const { originLat, originLng, destLat, destLng } = params;
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_EMBED_API_KEY?.trim();
  const hasOrigin = originLat !== undefined && Number.isFinite(originLat) &&
    originLng !== undefined && Number.isFinite(originLng);

  if (apiKey) {
    const query = new URLSearchParams({
      key: apiKey,
      origin: hasOrigin ? `${originLat},${originLng}` : `${destLat},${destLng}`,
      destination: `${destLat},${destLng}`,
      mode: 'driving',
    });
    return `https://www.google.com/maps/embed/v1/directions?${query.toString()}`;
  }

  const points = hasOrigin
    ? [{ lat: originLat, lng: originLng }, { lat: destLat, lng: destLng }]
    : [{ lat: destLat, lng: destLng }];
  const minLat = Math.min(...points.map((point) => point.lat));
  const maxLat = Math.max(...points.map((point) => point.lat));
  const minLng = Math.min(...points.map((point) => point.lng));
  const maxLng = Math.max(...points.map((point) => point.lng));
  const latPadding = Math.max((maxLat - minLat) * 0.3, 0.006);
  const lngPadding = Math.max((maxLng - minLng) * 0.3, 0.006);
  const bbox = [minLng - lngPadding, minLat - latPadding, maxLng + lngPadding, maxLat + latPadding]
    .map((value) => value.toFixed(6)).join('%2C');
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${destLat}%2C${destLng}`;
}

export function hasLocationArrived(donation: {
  stage: string;
  deliveryPhase?: string;
  liveTracking?: { progressPct: number; distanceRemainingKm: number };
}): boolean {
  if (donation.stage === 'arrived_at_hub' || donation.stage === 'ready_for_neighbour' || donation.stage === 'collected') return true;
  if (!donation.liveTracking) return false;
  if (donation.deliveryPhase === 'to_pickup' || donation.deliveryPhase === 'pickup_check') return false;
  return donation.liveTracking.progressPct >= 95 || donation.liveTracking.distanceRemainingKm <= 0.15;
}

export interface ResolvedLocation {
  areaLabel: string;
  hubName: string;
  distanceMeters: number;
  source: 'gps' | 'manual';
  lat?: number;
  lng?: number;
  accuracyMeters?: number;
}

export const MAX_ACCESSIBLE_METERS = 4500;

export function resolveLocationCoords(place: { lat?: number; lng?: number; hubName?: string; areaLabel?: string }): { lat: number; lng: number } | null {
  if (typeof place.lat === 'number' && Number.isFinite(place.lat) && typeof place.lng === 'number' && Number.isFinite(place.lng)) {
    return { lat: place.lat, lng: place.lng };
  }
  const hubNorm = (place.hubName || '').trim().toLowerCase();
  const areaNorm = (place.areaLabel || '').trim().toLowerCase();
  const areaSuffix = areaNorm.includes('·') ? areaNorm.split('·').pop()?.trim() || areaNorm : areaNorm;
  for (const h of MORATUWA_HUB_AREAS) {
    const hHub = h.hubName.toLowerCase();
    const hArea = h.area.toLowerCase();
    const hSuffix = hArea.split('·')[1]?.trim() || hArea;
    const hubMatches = Boolean(hubNorm && (hHub === hubNorm || hHub.includes(hubNorm) || hubNorm.includes(hHub)));
    const areaMatches = Boolean(areaNorm && (
      hArea === areaNorm || hArea.includes(areaNorm) || areaNorm.includes(hSuffix) ||
      (areaSuffix && (hSuffix.includes(areaSuffix) || areaSuffix.includes(hSuffix)))
    ));
    if (hubMatches || areaMatches) return { lat: h.lat, lng: h.lng };
  }
  return null;
}

export function checkPlacesAccessible(
  placeA: { lat?: number; lng?: number; hubName?: string; areaLabel?: string },
  placeB: { lat?: number; lng?: number; hubName?: string; areaLabel?: string },
  maxMeters = MAX_ACCESSIBLE_METERS,
): { accessible: boolean; distanceKm: number | null; reason?: string } {
  const hubA = (placeA.hubName || '').trim().toLowerCase();
  const hubB = (placeB.hubName || '').trim().toLowerCase();
  const areaA = (placeA.areaLabel || '').trim().toLowerCase();
  const areaB = (placeB.areaLabel || '').trim().toLowerCase();
  if ((hubA && hubB && hubA === hubB) || (areaA && areaB && areaA === areaB)) return { accessible: true, distanceKm: 0 };
  const coordsA = resolveLocationCoords(placeA);
  const coordsB = resolveLocationCoords(placeB);
  if (coordsA && coordsB) {
    const meters = haversineMeters(coordsA.lat, coordsA.lng, coordsB.lat, coordsB.lng);
    const distanceKm = Number((meters / 1000).toFixed(1));
    const accessible = meters <= maxMeters;
    return { accessible, distanceKm, reason: accessible ? undefined : `${distanceKm} km apart (outside ${Number((maxMeters / 1000).toFixed(1))} km accessible zone)` };
  }
  const textMatch = Boolean((areaA && areaB && (areaA.includes(areaB) || areaB.includes(areaA))) || (hubA && hubB && (hubA.includes(hubB) || hubB.includes(hubA))));
  return { accessible: textMatch, distanceKm: null, reason: textMatch ? undefined : `Different area (${placeA.areaLabel || placeA.hubName || 'Remote'} vs ${placeB.areaLabel || placeB.hubName || 'Local'})` };
}

export function resolveNearestHub(lat: number, lng: number): NeighbourhoodHubOption & { distanceMeters: number } {
  let best = MORATUWA_HUB_AREAS[0];
  let bestDist = Infinity;
  for (const item of MORATUWA_HUB_AREAS) {
    const d = haversineMeters(lat, lng, item.lat, item.lng);
    if (d < bestDist) { bestDist = d; best = item; }
  }
  return { ...best, distanceMeters: Math.round(bestDist) };
}

export async function detectBrowserLocation(lowDataMode: boolean): Promise<ResolvedLocation> {
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    throw new Error('Location detection is not supported on this browser.');
  }
  if (typeof window !== 'undefined' && !window.isSecureContext) {
    throw new Error('GPS requires a secure HTTPS connection (or localhost).');
  }

  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 20000,
      maximumAge: 0,
    });
  });

  const { latitude, longitude, accuracy } = position.coords;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    throw new Error('The device returned invalid GPS coordinates.');
  }

  const nearest = resolveNearestHub(latitude, longitude);
  let areaLabel = nearest.distanceMeters <= 25000 ? nearest.area : 'Detected location';
  let hubName = nearest.distanceMeters <= 25000 ? nearest.hubName : 'Nearest Local Community Hub';

  if (!lowDataMode && navigator.onLine) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=16&addressdetails=1`,
        { signal: controller.signal, headers: { Accept: 'application/json' } },
      );
      if (res.ok) {
        const data = await res.json() as {
          name?: string;
          address?: {
            neighbourhood?: string;
            suburb?: string;
            quarter?: string;
            village?: string;
            town?: string;
            city?: string;
            municipality?: string;
            county?: string;
            state_district?: string;
          };
        };
        const address = data.address;
        const placeName =
          address?.neighbourhood ||
          address?.suburb ||
          address?.quarter ||
          address?.village ||
          address?.town ||
          address?.city ||
          address?.municipality ||
          address?.county ||
          address?.state_district ||
          data.name;
        if (placeName) areaLabel = placeName;
      }
    } catch {
    } finally {
      window.clearTimeout(timer);
    }
  }

  return {
    areaLabel,
    hubName,
    distanceMeters: nearest.distanceMeters,
    source: 'gps',
    lat: latitude,
    lng: longitude,
    accuracyMeters: accuracy,
  };
}

export function resolveManualLocation(input: string): ResolvedLocation {
  const cleaned = input.trim();
  const lower = cleaned.toLowerCase();
  // An empty suffix would match every address after the first two areas.
  const matched = MORATUWA_HUB_AREAS.find(h => h.area.toLowerCase() === lower || h.hubName.toLowerCase() === lower)
    ?? MORATUWA_HUB_AREAS.find(h => {
      const suffix = h.area.split('·')[1]?.trim().toLowerCase();
      return lower && (h.area.toLowerCase().includes(lower) || h.hubName.toLowerCase().includes(lower) ||
        (suffix && lower.includes(suffix)));
    });
  if (matched) return { areaLabel: matched.area, hubName: matched.hubName, distanceMeters: matched.defaultDistanceMeters, source: 'manual', lat: matched.lat, lng: matched.lng };
  return { areaLabel: cleaned, hubName: `${cleaned} Community Hub`, distanceMeters: 650, source: 'manual' };
}
