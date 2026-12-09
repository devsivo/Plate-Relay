import React, { useState } from 'react';
import {
  MapPin,
  Clock,
  LockKey,
  CheckCircle,
  ArrowsLeftRight,
  DeviceMobile,
  ShieldCheck,
  CaretDown,
  CaretUp,
  BellRinging,
} from '@phosphor-icons/react';
import type { DietaryTag, Language, RelayDonation, VolunteerCandidate } from '../types';
import type { TranslationPack } from '../data/translations';
import { getActivePlatePass } from '../logic/safetyAndMatching';
import { hasLocationArrived } from '../logic/location';
import { LiveTrackerCard } from './LiveTrackerCard';

interface NeighbourScreenProps {
  t: TranslationPack;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  donation: RelayDonation | null;
  currentUserId?: string;
  assignedVolunteer: VolunteerCandidate | null;
  neighbourDietaryPrefs: DietaryTag[];
  onToggleDietaryPref: (tag: DietaryTag) => void;
  onMarkOnMyWay: () => void;
  onAcceptPortion?: (decision: 'accepted_full' | 'accepted_small', customSmallPortions?: number) => void;
  onPassItOn: () => void;
  onSendSmsReply: (reply: '1' | '2') => void;
  onGoToDonor: () => void;
  onGoToHub: () => void;
  onGoToCommunity: () => void;
  onStartDemo: () => void;
}

const ALL_DIETARY: DietaryTag[] = ['Veg', 'Non-Veg', 'Halal', 'No Beef', 'No Pork', 'Dairy-Free'];

export const NeighbourScreen: React.FC<NeighbourScreenProps> = ({
  t,
  donation,
  currentUserId,
  assignedVolunteer,
  neighbourDietaryPrefs,
  onToggleDietaryPref,
  onMarkOnMyWay,
  onAcceptPortion,
  onPassItOn,
  onSendSmsReply,
  onGoToDonor,
  onGoToHub,
  onGoToCommunity,
  onStartDemo,
}) => {
  const [smsText, setSmsText] = useState('');
  const [showDietFilter, setShowDietFilter] = useState(false);
  const [smallPortions, setSmallPortions] = useState<number>(2);

  if (!donation) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <h1 className="text-3xl font-medium tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">
          Pick up a meal
        </h1>
        <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-8 text-center space-y-4">
          <p className="text-base font-medium text-[#1f1b16]">No meal ready near you right now</p>
          <p className="text-sm text-[#5e554a] max-w-md mx-auto">
            As soon as someone shares extra food nearby, your private 4-digit pickup code will appear here.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onGoToDonor}
              className="pr-btn h-11 px-5 rounded-[10px] bg-[#15693b] text-[#fdfbf7] text-sm font-medium hover:bg-[#115530]"
            >
              Share food
            </button>
            <button
              type="button"
              onClick={onStartDemo}
              className="pr-btn h-11 px-5 rounded-[10px] border border-[#1f1b16]/15 bg-[#fdfbf7] text-[#1f1b16] text-sm font-medium hover:bg-[#efe9df]"
            >
              Try Demo
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isUnavailable =
    donation.stage === 'blocked_unsafe' ||
    donation.stage === 'hub_rejected' ||
    donation.clockState === 'RED';

  const isAwaitingHub =
    donation.stage === 'searching_matches' ||
    donation.stage === 'awaiting_hub_allocation' ||
    donation.stage === 'awaiting_receiver' ||
    donation.stage === 'offered_to_volunteer' ||
    donation.stage === 'escalated_to_hub' ||
    donation.stage === 'picked_up' ||
    donation.stage === 'arrived_at_hub';

  const isWaitingForHubAllocation =
    donation.hubAccepted === false ||
    donation.stage === 'searching_matches' ||
    donation.stage === 'awaiting_hub_allocation';
  const outsiderAvailable = donation.outsiderPortionsAvailable ?? donation.portionsPosted;
  const isAllReservedForHub = !isWaitingForHubAllocation && outsiderAvailable <= 0;
  const claimedByOther = Boolean(
    currentUserId &&
      donation.acceptedReceiverUserId &&
      donation.acceptedReceiverUserId !== currentUserId &&
      donation.stage !== 'collected'
  );
  const isReceiverPending =
    !isWaitingForHubAllocation &&
    !isAllReservedForHub &&
    (donation.stage === 'awaiting_receiver' || donation.receiverDecision === 'pending') &&
    donation.stage !== 'blocked_unsafe' &&
    donation.stage !== 'hub_rejected';
  const defaultSmallCount = Math.max(1, Math.floor(outsiderAvailable / 2));
  const clampedSmallCount = Math.max(
    1,
    Math.min(Math.max(1, outsiderAvailable - 1), smallPortions || defaultSmallCount)
  );

  const activePass = getActivePlatePass(donation);
  const displayCode = activePass?.code || donation.platePassCode;
  const spacedCode = displayCode.split('').join(' ');

  const locationArrived = hasLocationArrived(donation);
  const matchesDietaryPrefs = neighbourDietaryPrefs.every((pref) =>
    donation.dietaryTags.includes(pref)
  );

  const handleSmsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = smsText.trim();
    if (cleaned === '1' || cleaned === '2') {
      onSendSmsReply(cleaned);
      setSmsText('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-medium tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">
            Pick up a meal
          </h1>
          <p className="text-sm text-[#5e554a] mt-1.5">
            Show your secret 4-digit code at the Hub — no ID needed
          </p>
        </div>

        <button
          type="button"
          aria-expanded={showDietFilter}
          onClick={() => setShowDietFilter((v) => !v)}
          className="h-10 px-3.5 rounded-[10px] border border-[#1f1b16]/10 bg-[#fdfbf7] text-xs font-medium text-[#1f1b16] inline-flex items-center gap-1.5"
        >
          <span>
            Food preferences
            {neighbourDietaryPrefs.length > 0 ? ` (${neighbourDietaryPrefs.length})` : ''}
          </span>
          {showDietFilter ? (
            <CaretUp className="w-3.5 h-3.5" weight="regular" aria-hidden="true" />
          ) : (
            <CaretDown className="w-3.5 h-3.5" weight="regular" aria-hidden="true" />
          )}
        </button>
      </div>

      {showDietFilter && (
        <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <span id="neighbour-dietary-label" className="text-xs font-medium text-[#5e554a]">
            Only show meals with:
          </span>
          <div className="flex flex-wrap gap-2" role="group" aria-labelledby="neighbour-dietary-label">
            {ALL_DIETARY.map((tag) => {
              const active = neighbourDietaryPrefs.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggleDietaryPref(tag)}
                  className={`min-h-[38px] px-3 rounded-md text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-[#15693b] text-[#fdfbf7] border-[#15693b]'
                      : 'bg-[#f7f4ee] text-[#5e554a] border-[#1f1b16]/10 hover:bg-[#efe9df]'
                  }`}
                >
                  {active ? '✓ ' : ''}
                  {tag}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {isUnavailable ? (
        <div className="rounded-2xl border border-[#b45309]/20 bg-[#fffbeb] p-6 text-sm text-[#78350f] space-y-1">
          <p className="font-medium">No meal available right now</p>
          <p className="text-xs">
            {donation.clockState === 'RED'
              ? 'The Safe-Until Clock finished, so pickup codes are closed.'
              : 'This food did not pass safety checks, so it was not shared.'}
          </p>
        </div>
      ) : isWaitingForHubAllocation ? (
        <div className="max-w-2xl mx-auto rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-7 text-center space-y-3">
          <p className="text-base font-medium text-[#1f1b16]">
            Waiting for Hub check-in before food notification
          </p>
          <p className="text-sm text-[#5e554a] max-w-md mx-auto">
            <span className="font-medium text-[#1f1b16]">{donation.hubName}</span> is checking how many meals are needed for its own community kitchen first. Remaining meals will appear here as soon as they finish.
          </p>
          <button
            type="button"
            onClick={onGoToHub}
            className="pr-btn h-11 px-4 rounded-[10px] border border-[#15693b]/25 bg-[#15693b]/10 text-[#15693b] text-sm font-medium hover:bg-[#15693b]/15"
          >
            Open Hub desk →
          </button>
        </div>
      ) : isAllReservedForHub ? (
        <div className="max-w-2xl mx-auto rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-7 text-center space-y-2">
          <p className="text-base font-medium text-[#1f1b16]">
            All meals reserved for {donation.hubName}
          </p>
          <p className="text-sm text-[#5e554a]">
            The Hub needed all {donation.portionsPosted} meals from this batch for its own use. You will be notified when the next food share has leftover meals for outsiders.
          </p>
        </div>
      ) : claimedByOther ? (
        <div className="max-w-2xl mx-auto rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-7 text-center space-y-2">
          <p className="text-base font-medium text-[#1f1b16]">
            Claimed by another individual neighbour
          </p>
          <p className="text-sm text-[#5e554a]">
            Another community member has already claimed these {donation.requestedPortions || outsiderAvailable} meals and holds the private pickup code. Wait for the next food share!
          </p>
        </div>
      ) : !matchesDietaryPrefs && donation.stage !== 'collected' ? (
        <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-2">
          <p className="text-base font-medium text-[#1f1b16]">
            This meal does not match your food preferences
          </p>
          <p className="text-sm text-[#5e554a]">
            This batch has ({donation.dietaryTags.join(', ')}), so it was quietly passed to another neighbour who can eat it.
          </p>
        </div>
      ) : isReceiverPending && onAcceptPortion ? (
        <div className="max-w-3xl mx-auto space-y-5">
          {donation.receiverNotification && (
            <div
              role="status"
              className="rounded-2xl border border-[#15693b]/35 bg-[#15693b]/8 p-4 flex items-start gap-3"
            >
              <span className="w-10 h-10 rounded-full bg-[#15693b] text-[#fdfbf7] flex items-center justify-center shrink-0">
                <BellRinging className="w-5 h-5" weight="fill" aria-hidden="true" />
              </span>
              <div className="space-y-0.5 text-sm">
                <p className="font-medium text-[#15693b]">
                  {donation.receiverNotification.title}
                </p>
                <p className="text-xs text-[#5e554a]">{donation.receiverNotification.body}</p>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] overflow-hidden">
            {donation.photoDataUrl && (
              <img
                src={donation.photoDataUrl}
                alt={donation.title}
                className="w-full h-52 object-cover border-b border-[#1f1b16]/10"
              />
            )}
            <div className="p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-mono text-[#a14d0a] font-medium">
                    REVIEW FOOD DETAILS TO ACCEPT
                  </span>
                  <h2 className="text-2xl font-medium text-[#1f1b16] mt-1">{donation.title}</h2>
                  <p className="text-sm text-[#5e554a] mt-0.5">
                    From <span className="font-medium text-[#1f1b16]">{donation.donorName}</span> · Pickup at{' '}
                    <span className="font-medium text-[#1f1b16]">{donation.hubName}</span> (
                    {donation.hubDistanceMeters} m away)
                  </p>
                </div>
                <div className="text-right">
                  <span className="inline-block px-3 py-1 rounded-full bg-[#15693b]/10 text-[#15693b] font-mono text-xs font-medium">
                    {outsiderAvailable} {outsiderAvailable === 1 ? 'meal' : 'meals'} available ·{' '}
                    {donation.minutesRemaining}m left
                  </span>
                </div>
              </div>

              {(donation.hubOwnPortions ?? 0) > 0 && (
                <p className="rounded-xl bg-[#efe9df]/70 border border-[#1f1b16]/10 px-3.5 py-2 text-xs text-[#5e554a]">
                  Hub check-in complete: {donation.hubName} reserved{' '}
                  <span className="font-medium text-[#1f1b16]">{donation.hubOwnPortions}</span> of{' '}
                  {donation.portionsPosted} meals —{' '}
                  <span className="font-medium text-[#15693b]">{outsiderAvailable} meals</span> are now available for outsiders!
                </p>
              )}

              <div className="flex flex-wrap gap-1.5">
                {donation.dietaryTags.map((tag) => (
                  <span
                    key={tag}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium border ${
                      tag === 'Non-Veg'
                        ? 'bg-[#b45309]/10 text-[#78350f] border-[#b45309]/25'
                        : 'bg-[#efe9df] text-[#1f1b16] border-[#1f1b16]/10'
                    }`}
                  >
                    {tag}
                  </span>
                ))}
              </div>

              {donation.aiSummary && (
                <p className="rounded-xl bg-[#f7f4ee] border border-[#1f1b16]/10 p-3 text-xs text-[#5e554a]">
                  AI Quality Check: {donation.aiSummary}
                </p>
              )}

              {outsiderAvailable > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] px-4 py-3 text-xs">
                  <label htmlFor="small-portion-input" className="font-medium text-[#1f1b16]">
                    Or choose how many meals you want to receive (1–{outsiderAvailable - 1}):
                  </label>
                  <input
                    id="small-portion-input"
                    type="number"
                    min={1}
                    max={outsiderAvailable - 1}
                    value={clampedSmallCount}
                    onChange={(e) => setSmallPortions(Math.max(1, Number(e.target.value) || 1))}
                    className="w-20 h-9 px-2 rounded-md border border-[#1f1b16]/15 bg-[#fdfbf7] text-center font-mono text-sm text-[#1f1b16]"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onAcceptPortion('accepted_full', outsiderAvailable)}
                  className="pr-btn h-14 px-5 rounded-xl bg-[#15693b] text-[#fdfbf7] text-sm font-medium hover:bg-[#115530]"
                >
                  Accept Full Available ({outsiderAvailable}{' '}
                  {outsiderAvailable === 1 ? 'meal' : 'meals'})
                </button>
                <button
                  type="button"
                  onClick={() => onAcceptPortion('accepted_small', clampedSmallCount)}
                  className="pr-btn h-14 px-5 rounded-xl border border-[#15693b]/35 bg-[#15693b]/10 text-[#15693b] text-sm font-medium hover:bg-[#15693b]/15"
                >
                  Accept Small Portion ({outsiderAvailable > 1 ? clampedSmallCount : 1}{' '}
                  {(outsiderAvailable > 1 ? clampedSmallCount : 1) === 1 ? 'meal' : 'meals'})
                </button>
              </div>
              <p className="text-xs text-[#5e554a] text-center">
                Once you accept, nearby volunteers will receive the ride request message. Live tracking starts after both Hub &amp; Volunteer accept.
              </p>
            </div>
          </div>
        </div>
      ) : isAwaitingHub ? (
        <div className="max-w-3xl mx-auto space-y-5">
          {donation.stage === 'picked_up' && donation.hubAccepted !== false ? (
            <LiveTrackerCard
              donation={donation}
              assignedVolunteer={assignedVolunteer}
              viewerRole="neighbour"
            />
          ) : (
            donation.stage !== 'arrived_at_hub' && (
              <LiveTrackerCard
                donation={donation}
                assignedVolunteer={assignedVolunteer}
                viewerRole="neighbour"
              />
            )
          )}

          <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-3">
            <p className="text-base font-medium text-[#1f1b16]">
              {donation.stage === 'picked_up' && donation.hubAccepted !== false
                ? locationArrived
                  ? 'Meal arrived near the Hub — waiting for Hub confirmation'
                  : 'Your meal is on the way!'
                : donation.stage === 'arrived_at_hub'
                ? 'Food arrived at the Hub — checking it now'
                : 'Portion accepted — waiting for Hub & Volunteer to start delivery'}
            </p>
            <p className="text-sm text-[#5e554a]">
              {donation.title} ({donation.requestedPortions || donation.portionsPosted} meals) for{' '}
              <span className="font-medium text-[#1f1b16]">{donation.hubName}</span>. Your 4-digit pickup code will appear here once it is checked!
            </p>
            <button
              type="button"
              onClick={onGoToHub}
              className="pr-btn h-11 px-4 rounded-[10px] border border-[#15693b]/25 bg-[#15693b]/10 text-[#15693b] text-sm font-medium hover:bg-[#15693b]/15"
            >
              Open Hub desk →
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Private Plate Pass Card */}
          <div className="md:col-span-7 rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-5">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15693b]">
                <LockKey className="w-4 h-4" weight="regular" aria-hidden="true" />
                {t.neighbour.readyNearYou}
                {activePass ? ` · ${activePass.portions} meals` : ''}
              </span>
              <p className="text-lg font-medium text-[#1f1b16] flex items-center gap-2 pt-1">
                <MapPin className="w-4 h-4 text-[#5c5347] shrink-0" weight="regular" aria-hidden="true" />
                <span>
                  {donation.hubName} ({donation.hubDistanceMeters} m away)
                </span>
              </p>
              <p className="text-sm text-[#5e554a] flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#5c5347] shrink-0" weight="regular" aria-hidden="true" />
                <span>
                  Pick up between {donation.collectWindowLabel} ·{' '}
                  <span className="text-[#15693b] font-medium">
                    Safe until {donation.safeUntilLabel}
                  </span>
                </span>
              </p>
            </div>

            {/* Warm Dark Plate Pass Ticket */}
            <div className="rounded-xl bg-[#1c1a18] text-[#efe9de] py-7 px-4 text-center space-y-2">
              <p
                className="font-mono tabular-nums text-4xl sm:text-5xl font-semibold tracking-[0.28em] pl-2"
                aria-label={`Your secret pickup code is ${spacedCode}`}
              >
                {spacedCode}
              </p>
              <p className="text-xs font-medium text-[#4cc38a]">
                Show this 4-digit code at the Hub · No ID needed
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-[#5e554a]">Includes:</span>
              {donation.dietaryTags.map((tag) => (
                <span
                  key={tag}
                  className="h-7 inline-flex items-center px-2.5 rounded-md bg-[#15693b]/10 text-[#15693b] border border-[#15693b]/20 text-xs font-medium"
                >
                  ✓ {tag}
                </span>
              ))}
            </div>

            {donation.stage === 'collected' ? (
              <div className="rounded-lg bg-[#efe9df] border border-[#1f1b16]/10 p-4 text-center space-y-3">
                <p className="text-sm font-medium text-[#15693b] flex items-center justify-center gap-2">
                  <CheckCircle className="w-4 h-4" weight="regular" aria-hidden="true" />
                  All meals picked up! ({donation.portionsHandedOut}/{donation.portionsConfirmed})
                </p>
                <button
                  type="button"
                  onClick={onGoToCommunity}
                  className="pr-btn h-11 px-4 rounded-[10px] bg-[#15693b] text-[#fdfbf7] text-sm font-medium hover:bg-[#115530]"
                >
                  See neighbourhood impact →
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={onMarkOnMyWay}
                  className={`pr-btn h-14 px-4 rounded-xl text-sm font-medium flex items-center justify-center gap-2 ${
                    activePass?.status === 'on_the_way'
                      ? 'bg-[#115530] text-[#fdfbf7]'
                      : 'bg-[#15693b] text-[#fdfbf7] hover:bg-[#115530]'
                  }`}
                >
                  <CheckCircle className="w-5 h-5" weight="regular" aria-hidden="true" />
                  <span>
                    {activePass?.status === 'on_the_way'
                      ? "I'm on my way! ✓"
                      : "I'm on my way!"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onPassItOn}
                  className="pr-btn h-14 px-4 rounded-xl border border-[#1f1b16]/15 bg-[#fdfbf7] text-[#1f1b16] text-sm font-medium hover:bg-[#efe9df] flex items-center justify-center gap-2"
                >
                  <ArrowsLeftRight className="w-5 h-5 text-[#5c5347]" weight="regular" aria-hidden="true" />
                  <span>Give to someone else</span>
                </button>
              </div>
            )}

            <p className="text-xs text-[#5e554a] flex items-center justify-center gap-2 pt-3 border-t border-[#1f1b16]/10">
              <ShieldCheck className="w-4 h-4 text-[#5c5347] shrink-0" weight="regular" aria-hidden="true" />
              <span>Private — only you can see this code</span>
            </p>
          </div>

          {/* Basic Phone SMS View */}
          <div className="md:col-span-5 rounded-2xl border border-[#1f1b16]/10 bg-[#1c1a18] text-[#efe9de] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium flex items-center gap-2 text-[#4cc38a]">
                <DeviceMobile className="w-4 h-4" weight="regular" aria-hidden="true" />
                Text message mode (no internet needed)
              </span>
            </div>

            <div className="rounded-xl bg-[#d7e5c8] text-[#1f1b16] border border-[#efe9de]/15 p-4 font-mono text-xs space-y-2 max-h-60 overflow-y-auto">
              {donation.smsReplyHistory.map((msg, i) => (
                <div
                  key={i}
                  className={`p-3 rounded-lg border ${
                    msg.sender === 'system'
                      ? 'bg-[#eef6e6] border-[#1f1b16]/20'
                      : 'bg-[#1c1a18] text-[#eef6e6] border-[#1c1a18] ml-8'
                  }`}
                >
                  <p className="leading-snug">{msg.text}</p>
                  <span className="block text-[10px] opacity-70 mt-1 text-right">{msg.time}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={donation.stage === 'collected'}
                onClick={() => onSendSmsReply('1')}
                className="pr-btn h-11 px-3 rounded-[10px] bg-[#15693b] text-[#fdfbf7] text-xs font-medium hover:bg-[#115530] disabled:opacity-50"
              >
                Text &ldquo;1&rdquo; (Coming)
              </button>
              <button
                type="button"
                disabled={donation.stage === 'collected'}
                onClick={() => onSendSmsReply('2')}
                className="pr-btn h-11 px-3 rounded-[10px] bg-[#262421] border border-[#efe9de]/15 text-[#efe9de] text-xs font-medium hover:bg-[#322f2b] disabled:opacity-50"
              >
                Text &ldquo;2&rdquo; (Pass)
              </button>
            </div>

            <form onSubmit={handleSmsSubmit} className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={1}
                disabled={donation.stage === 'collected'}
                value={smsText}
                onChange={(e) => setSmsText(e.target.value.replace(/[^12]/g, ''))}
                placeholder="Type 1 or 2..."
                aria-label="Enter SMS reply: 1 if coming, 2 to pass on"
                className="flex-1 h-11 px-3 rounded-lg bg-[#262421] border border-[#efe9de]/15 text-xs font-mono text-[#efe9de] placeholder:text-[#aaa398]"
              />
              <button
                type="submit"
                disabled={!smsText || donation.stage === 'collected'}
                className="h-11 px-3.5 rounded-lg bg-[#efe9de] text-[#1c1a18] text-xs font-medium disabled:opacity-40"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
