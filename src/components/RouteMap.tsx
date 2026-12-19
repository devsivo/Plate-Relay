import React, { useEffect, useRef, useState } from 'react';

interface RouteMapProps {
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
  title: string;
  className?: string;
}

interface LeafletMap {
  fitBounds(bounds: unknown, options?: { padding?: [number, number] }): void;
  remove(): void;
}
interface LeafletLayer {
  addTo(map: LeafletMap): LeafletLayer;
  bindPopup(content: string): LeafletLayer;
}
interface LeafletApi {
  map(element: HTMLElement, options?: Record<string, unknown>): LeafletMap;
  tileLayer(url: string, options: Record<string, unknown>): LeafletLayer;
  marker(point: [number, number], options?: Record<string, unknown>): LeafletLayer;
  polyline(points: [number, number][], options?: Record<string, unknown>): LeafletLayer;
  latLngBounds(points: [number, number][]): unknown;
}
declare global {
  interface Window { L?: LeafletApi }
}

let leafletPromise: Promise<LeafletApi> | null = null;
function loadLeaflet(): Promise<LeafletApi> {
  if (window.L) return Promise.resolve(window.L);
  if (!leafletPromise) {
    leafletPromise = new Promise((resolve, reject) => {
      if (!document.querySelector('link[data-plate-relay-leaflet]')) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        link.dataset.plateRelayLeaflet = 'true';
        document.head.appendChild(link);
      }
      const existing = document.querySelector<HTMLScriptElement>('script[data-plate-relay-leaflet]');
      if (existing) {
        existing.addEventListener('load', () => window.L ? resolve(window.L) : reject(new Error('Map library unavailable')));
        existing.addEventListener('error', () => reject(new Error('Map library failed to load')));
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.async = true;
      script.dataset.plateRelayLeaflet = 'true';
      script.onload = () => window.L ? resolve(window.L) : reject(new Error('Map library unavailable'));
      script.onerror = () => reject(new Error('Map library failed to load'));
      document.head.appendChild(script);
    });
  }
  return leafletPromise;
}

export const RouteMap: React.FC<RouteMapProps> = ({
  originLat, originLng, destLat, destLng, title, className = '',
}) => {
  const mapElement = useRef<HTMLDivElement | null>(null);
  const [mapError, setMapError] = useState(false);

  useEffect(() => {
    let disposed = false;
    let map: LeafletMap | null = null;
    const controller = new AbortController();

    const draw = async () => {
      try {
        const L = await loadLeaflet();
        if (disposed || !mapElement.current) return;
        const mapInstance = L.map(mapElement.current, { scrollWheelZoom: false, zoomControl: true });
        map = mapInstance;
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap contributors',
        }).addTo(mapInstance);

        const origin: [number, number] = [originLat, originLng];
        const destination: [number, number] = [destLat, destLng];
        L.marker(origin).addTo(mapInstance).bindPopup('Pickup / current location');
        L.marker(destination).addTo(mapInstance).bindPopup('Destination / hub');

        try {
          const routeResponse = await fetch(
            `https://router.project-osrm.org/route/v1/driving/${originLng},${originLat};${destLng},${destLat}?overview=full&geometries=geojson&steps=true`,
            { signal: controller.signal },
          );
          if (!routeResponse.ok) throw new Error('Route unavailable');
          const routeData = await routeResponse.json() as {
            code?: string;
            routes?: Array<{ geometry?: { coordinates: [number, number][] } }>;
          };
          const coordinates = routeData.routes?.[0]?.geometry?.coordinates;
          if (routeData.code !== 'Ok' || !coordinates?.length) throw new Error('No drivable route');
          const routePoints = coordinates.map(([lng, lat]) => [lat, lng] as [number, number]);
          L.polyline(routePoints, { color: '#16834b', weight: 6, opacity: 0.9 }).addTo(mapInstance);
          mapInstance.fitBounds(L.latLngBounds(routePoints), { padding: [28, 28] });
        } catch {
          if (!disposed) mapInstance.fitBounds(L.latLngBounds([origin, destination]), { padding: [28, 28] });
        }
      } catch {
        if (!disposed) setMapError(true);
      }
    };

    void draw();
    return () => {
      disposed = true;
      controller.abort();
      map?.remove();
    };
  }, [originLat, originLng, destLat, destLng]);

  return (
    <div className={`relative min-h-[260px] overflow-hidden ${className}`} role="img" aria-label={title}>
      <div ref={mapElement} className="absolute inset-0 h-full w-full bg-[#e7ece8]" />
      {mapError && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#e7ece8] p-4 text-center text-sm text-[#5e554a]">
          Map tiles could not load. Use the Google Maps directions button to open the route.
        </div>
      )}
    </div>
  );
};
