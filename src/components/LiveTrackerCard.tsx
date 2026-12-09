import React from 'react';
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

interface LiveTrackerCardProps {
  donation: RelayDonation;
  assignedVolunteer: VolunteerCandidate | null;
  viewerRole: 'donor' | 'volunteer' | 'neighbour';
  onToggleRealGps?: () => void;
  gpsError?: string | null;
}

export const LiveTrackerCard: React.FC<LiveTrackerCardProps> = ({
  donation,
  assignedVolunteer,
  viewerRole,
  onToggleRealGps,
  gpsError,
}) => {
  const tracking = donation.liveTracking;
  const receiver = donation.matchedReceiver;
  const isSearching = donation.stage === 'searching_matches';
  const isPickedUp = donation.stage === 'picked_up';
  const isArrivedOrReady =
    donation.stage === 'arrived_at_hub' ||
    donation.stage === 'ready_for_neighbour' ||
    donation.stage === 'collected';

  if (isSearching) {
    return (
      <div className="rounded-2xl border border-[#15693b]/25 bg-[#fdfbf7] p-5 space-y-3">
        <div className="flex items-center gap-2.5 text-sm font-medium text-[#15693b]">
          <span className="w-2.5 h-2.5 rounded-full bg-[#15693b] animate-pulse shrink-0" />
          <span>Searching for nearest eligible volunteer &amp; matching food receiver…</span>
        </div>
        <p className="text-xs text-[#5e554a]">
          Checking rotation fairness, ≤20 min leg distance, food-safety badge, and neighbour dietary filters in {donation.donorArea}.
        </p>
      </div>
    );
  }

  if (donation.stage === 'blocked_unsafe' || donation.stage === 'hub_rejected') {
    return null;
  }

  const etaMinutes = tracking ? tracking.etaMinutes : donation.legEtaMinutes;
  const estimatedArrivalLabel = formatTimeOffsetFromNow(etaMinutes);
  const progressPct = isArrivedOrReady
    ? 100
    : tracking
    ? tracking.progressPct
    : 0;

  return (
    <div className="rounded-2xl border border-[#1f1b16]/15 bg-[#1c1a18] text-[#efe9de] p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Broadcast
            className={`w-4 h-4 ${
              isPickedUp ? 'text-[#4cc38a] animate-pulse' : 'text-[#4cc38a]'
            }`}
            weight="regular"
          />
          <span className="text-xs font-mono font-medium text-[#4cc38a]">
            {isPickedUp
              ? 'LIVE VOLUNTEER TRACKING'
              : isArrivedOrReady
              ? 'DELIVERED TO HUB'
              : 'MATCHED · AWAITING VOLUNTEER ACCEPTANCE'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {tracking?.usingRealGps && (
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#15693b]/40 text-[#4cc38a] border border-[#4cc38a]/30">
              Device GPS
            </span>
          )}
          {tracking?.lastUpdatedLabel && (
            <span className="text-[11px] font-mono text-[#aaa398]">
              Updated {tracking.lastUpdatedLabel}
            </span>
          )}
        </div>
      </div>

      {/* Match summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl bg-[#262421] border border-[#efe9de]/10 p-3 space-y-1">
          <span className="text-[#aaa398] flex items-center gap-1.5">
            <NavigationArrow className="w-3.5 h-3.5 text-[#4cc38a]" weight="regular" />
            Volunteer relay
          </span>
          <p className="font-medium text-sm text-[#efe9de]">
            {assignedVolunteer
              ? `${assignedVolunteer.name} · ${assignedVolunteer.vehicle}`
              : 'Direct Hub Steward pickup'}
          </p>
          <p className="text-[#aaa398] font-mono tabular-nums">
            {isPickedUp && tracking
              ? `${tracking.locationLabel} (${tracking.lat.toFixed(4)}°N, ${tracking.lng.toFixed(4)}°E)`
              : isArrivedOrReady
              ? `At ${donation.hubName}`
              : `Alert sent · ${donation.legEtaMinutes} min leg (${donation.legDistanceKm} km)`}
          </p>
        </div>

        <div className="rounded-xl bg-[#262421] border border-[#efe9de]/10 p-3 space-y-1">
          <span className="text-[#aaa398] flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5 text-[#4cc38a]" weight="regular" />
            Matched food receiver
          </span>
          <p className="font-medium text-sm text-[#efe9de]">
            {receiver ? `${receiver.alias} · ${receiver.channel}` : donation.neighbourCodeAlias}
          </p>
          <p className="text-[#aaa398]">
            {receiver
              ? `${receiver.distanceFromHubMeters} m from Hub · ${receiver.matchedDietaryTags.join(', ')}`
              : `${donation.hubDistanceMeters} m from ${donation.hubName}`}
          </p>
        </div>
      </div>

      {/* Visual live route progress */}
      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between text-[11px] font-mono text-[#aaa398]">
          <span>{donation.donorName}</span>
          <span>{donation.hubName}</span>
        </div>
        <div
          className="relative h-2 rounded-full bg-[#262421] overflow-hidden"
          role="progressbar"
          aria-label="Volunteer relay progress to Hub"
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
            {isPickedUp && tracking
              ? `${tracking.distanceRemainingKm} km remaining to Hub`
              : isArrivedOrReady
              ? `Delivered at ${donation.hubName}`
              : `${donation.legDistanceKm} km route`}
          </span>

          <span className="flex items-center gap-1.5 font-mono tabular-nums font-medium text-[#4cc38a]">
            <Clock className="w-3.5 h-3.5" weight="regular" />
            {isArrivedOrReady
              ? viewerRole === 'neighbour'
                ? 'At Hub · ready for handover'
                : 'Arrived at Hub'
              : viewerRole === 'neighbour'
              ? `Est. arrival ~${etaMinutes} min (${estimatedArrivalLabel})`
              : `Est. time: ${etaMinutes} min (${estimatedArrivalLabel})`}
          </span>
        </div>
      </div>

      {viewerRole === 'volunteer' && isPickedUp && onToggleRealGps && (
        <div className="pt-2 border-t border-[#efe9de]/10 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-[#aaa398]">
            {tracking?.usingRealGps
              ? 'Broadcasting your device GPS to Provider & Receiver'
              : 'Live route estimate active — optionally share real device GPS'}
          </span>
          <button
            type="button"
            onClick={onToggleRealGps}
            className={`h-8 px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              tracking?.usingRealGps
                ? 'bg-[#15693b] text-[#fdfbf7]'
                : 'bg-[#262421] border border-[#efe9de]/20 text-[#efe9de] hover:bg-[#322f2b]'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" weight="regular" />
            <span>{tracking?.usingRealGps ? 'Live GPS On' : 'Share Live GPS'}</span>
          </button>
          {gpsError && <p className="w-full text-[11px] text-[#f87171]">{gpsError}</p>}
        </div>
      )}
    </div>
  );
};
