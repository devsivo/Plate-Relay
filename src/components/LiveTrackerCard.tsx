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
      <div className="rounded-2xl border border-[#15693b]/25 bg-[#fdfbf7] p-5 space-y-2">
        <div className="flex items-center gap-2.5 text-sm font-medium text-[#15693b]">
          <span className="w-2.5 h-2.5 rounded-full bg-[#15693b] animate-pulse shrink-0" />
          <span>Finding a helper and a nearby family for your food…</span>
        </div>
        <p className="text-xs text-[#5e554a]">
          This takes just a second.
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Broadcast
            className={`w-4 h-4 ${
              isPickedUp ? 'text-[#4cc38a] animate-pulse' : 'text-[#4cc38a]'
            }`}
            weight="regular"
          />
          <span className="text-xs font-medium text-[#4cc38a]">
            {isPickedUp
              ? 'Live delivery tracker'
              : isArrivedOrReady
              ? 'Food reached the Hub!'
              : 'Helper found · Waiting for them to accept'}
          </span>
        </div>

        {tracking?.lastUpdatedLabel && (
          <span className="text-xs font-mono text-[#aaa398]">
            Updated {tracking.lastUpdatedLabel}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl bg-[#262421] border border-[#efe9de]/10 p-3.5 space-y-1">
          <span className="text-[#aaa398] flex items-center gap-1.5">
            <NavigationArrow className="w-3.5 h-3.5 text-[#4cc38a]" weight="regular" />
            Helper delivering food
          </span>
          <p className="font-medium text-sm text-[#efe9de]">
            {assignedVolunteer
              ? `${assignedVolunteer.name} (${assignedVolunteer.vehicle})`
              : 'Hub helper picking up'}
          </p>
          <p className="text-[#aaa398]">
            {isPickedUp && tracking
              ? tracking.locationLabel
              : isArrivedOrReady
              ? `At ${donation.hubName}`
              : `About ${donation.legEtaMinutes} min ride`}
          </p>
        </div>

        <div className="rounded-xl bg-[#262421] border border-[#efe9de]/10 p-3.5 space-y-1">
          <span className="text-[#aaa398] flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5 text-[#4cc38a]" weight="regular" />
            Person receiving meal
          </span>
          <p className="font-medium text-sm text-[#efe9de]">
            {receiver ? receiver.alias : donation.neighbourCodeAlias}
          </p>
          <p className="text-[#aaa398]">
            {receiver
              ? `${receiver.distanceFromHubMeters} m from Hub`
              : `${donation.hubDistanceMeters} m from ${donation.hubName}`}
          </p>
        </div>
      </div>

      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between text-xs text-[#aaa398]">
          <span>{donation.donorName}</span>
          <span>{donation.hubName}</span>
        </div>
        <div
          className="relative h-2.5 rounded-full bg-[#262421] overflow-hidden"
          role="progressbar"
          aria-label="Food delivery progress"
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
              ? `${tracking.distanceRemainingKm} km left`
              : isArrivedOrReady
              ? `Arrived at ${donation.hubName}`
              : `${donation.legDistanceKm} km trip`}
          </span>

          <span className="flex items-center gap-1.5 font-mono tabular-nums font-medium text-[#4cc38a]">
            <Clock className="w-3.5 h-3.5" weight="regular" />
            {isArrivedOrReady
              ? viewerRole === 'neighbour'
                ? 'At Hub now!'
                : 'Arrived!'
              : `Arrives in ~${etaMinutes} min (${estimatedArrivalLabel})`}
          </span>
        </div>
      </div>

      {viewerRole === 'volunteer' && isPickedUp && onToggleRealGps && (
        <div className="pt-2 border-t border-[#efe9de]/10 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-[#aaa398]">
            {tracking?.usingRealGps
              ? 'Sharing your live phone location'
              : 'Tap to share your real phone GPS'}
          </span>
          <button
            type="button"
            onClick={onToggleRealGps}
            className={`h-9 px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              tracking?.usingRealGps
                ? 'bg-[#15693b] text-[#fdfbf7]'
                : 'bg-[#262421] border border-[#efe9de]/20 text-[#efe9de] hover:bg-[#322f2b]'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" weight="regular" />
            <span>{tracking?.usingRealGps ? 'Live GPS On' : 'Share Phone GPS'}</span>
          </button>
          {gpsError && <p className="w-full text-[11px] text-[#f87171]">{gpsError}</p>}
        </div>
      )}
    </div>
  );
};
