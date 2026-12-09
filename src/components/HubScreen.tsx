import React, { useEffect, useRef, useState } from 'react';
import {
  CheckSquare,
  Square,
  CheckCircle,
  XCircle,
  Key,
  Printer,
  WarningOctagon,
  Package,
} from '@phosphor-icons/react';
import type { FoodQualityAnalysis, RelayDonation } from '../types';
import type { TranslationPack } from '../data/translations';
import { ClockBanner } from './ClockBanner';
import { getActivePlatePass } from '../logic/safetyAndMatching';
import { hasLocationArrived } from '../logic/location';
import { AiChecklistVerifier } from './AiChecklistVerifier';
import { useScreenCardEffects } from '../logic/useScreenCardEffects';

interface HubScreenProps {
  t: TranslationPack;
  donation: RelayDonation | null;
  accessibleInfo?: { accessible: boolean; distanceKm: number | null; reason?: string };
  userAreaLabel?: string;
  userHubName?: string;
  onOpenLocationModal?: () => void;
  onToggleHubCheck: (key: keyof RelayDonation['hubChecklist']) => void;
  onVerifyHubWithAi: (result: {
    photoDataUrl: string;
    analysis: FoodQualityAnalysis;
    sealedOk: boolean;
    looksOk: boolean;
    withinClockOk: boolean;
  }) => void;
  onChangeReceivedPortions: (n: number) => void;
  onMarkArrivedAtHub: () => void;
  onHubAcceptDonation?: (hubOwnNeeded: number) => void;
  onConfirmCheckIn: () => void;
  onRejectCheckIn: (reason: string) => void;
  onHandOutByCode: (code: string) => { ok: boolean; message: string };
  onGoToDonor: () => void;
  onGoToNeighbour: () => void;
  onGoToCommunity: () => void;
  onStartDemo: () => void;
}

const REJECTION_REASONS = [
  'Box or bag was open or leaking',
  'Food smelled bad or felt unsafe',
  'Past Safe-Until Clock time',
  'Wrong / unsafe item inside',
];

export const HubScreen: React.FC<HubScreenProps> = ({
  t,
  donation,
  accessibleInfo,
  userAreaLabel,
  userHubName,
  onOpenLocationModal,
  onToggleHubCheck,
  onVerifyHubWithAi,
  onChangeReceivedPortions,
  onMarkArrivedAtHub,
  onHubAcceptDonation,
  onConfirmCheckIn,
  onRejectCheckIn,
  onHandOutByCode,
  onGoToDonor,
  onGoToNeighbour,
  onGoToCommunity,
  onStartDemo,
}) => {
  const screenRef = useRef<HTMLDivElement | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [handoutFeedback, setHandoutFeedback] = useState<{ ok: boolean; message: string } | null>(
    null
  );
  const [receivedInput, setReceivedInput] = useState<string>(
    String(donation?.portionsConfirmed ?? 1)
  );
  const [hubOwnInput, setHubOwnInput] = useState<string>(
    String(donation?.hubOwnPortions ?? 0)
  );

  useEffect(() => {
    if (donation) {
      setReceivedInput(String(donation.portionsConfirmed));
      setHubOwnInput(String(donation.hubOwnPortions ?? 0));
    }
  }, [donation?.id, donation?.portionsConfirmed, donation?.hubOwnPortions]);
  const [showRejectPicker, setShowRejectPicker] = useState(false);
  const [showPaperSheet, setShowPaperSheet] = useState(false);

  useScreenCardEffects(screenRef, [Boolean(donation), donation?.id, donation?.stage]);

  if (!donation) {
    return (
      <div ref={screenRef} className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-medium tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">
            Hub helper desk
          </h1>
          <p className="text-sm text-[#5e554a] mt-1.5">
            Check arriving food and give meals using the 4-digit code
          </p>
        </div>

        <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-8 text-center space-y-4">
          <p className="text-base font-medium text-[#1f1b16]">No food arriving at the Hub yet</p>
          <p className="text-sm text-[#5e554a] max-w-md mx-auto">
            When food is shared and delivered here, you can check it and hand it out using private 4-digit codes.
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

  const allChecked =
    donation.hubChecklist.sealedIntact &&
    donation.hubChecklist.looksSmellsNormal &&
    donation.hubChecklist.clockGreenOrAcceptable;

  const isExpired = donation.clockState === 'RED';
  const isHubAccepted = donation.hubAccepted !== false;
  const isConfirmedReady =
    donation.stage === 'ready_for_neighbour' || donation.stage === 'collected';
  const isRejected = donation.stage === 'hub_rejected';
  const isBlocked = donation.stage === 'blocked_unsafe';
  const isPreArrival =
    donation.stage === 'searching_matches' ||
    donation.stage === 'awaiting_hub_allocation' ||
    donation.stage === 'awaiting_receiver' ||
    donation.stage === 'offered_to_volunteer' ||
    donation.stage === 'picked_up';
  const parsedHubOwn = Math.max(
    0,
    Math.min(donation.portionsPosted, Math.round(Number(hubOwnInput) || 0))
  );
  const outsiderRemaining = Math.max(0, donation.portionsPosted - parsedHubOwn);
  const isEnRoute = donation.stage === 'picked_up' && isHubAccepted;
  const locationArrived = hasLocationArrived(donation);

  const activePass = getActivePlatePass(donation);
  const uncollectedPasses = donation.platePasses.filter((p) => p.status !== 'collected');

  const handleCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onHandOutByCode(codeInput.trim());
    setHandoutFeedback(res);
    if (res.ok) setCodeInput('');
  };

  return (
    <div ref={screenRef} className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-medium tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">
            Hub helper desk
          </h1>
          <p className="text-sm text-[#5e554a] mt-1.5">
            Step 1: Check arriving food · Step 2: Give meals with 4-digit code
          </p>
        </div>
        <button
          type="button"
          aria-expanded={showPaperSheet}
          onClick={() => setShowPaperSheet((v) => !v)}
          className="pr-btn h-11 inline-flex items-center gap-2 px-4 rounded-[10px] border border-[#1f1b16]/10 bg-[#fdfbf7] text-sm font-medium text-[#1f1b16] hover:bg-[#efe9df]"
        >
          <Printer className="w-4 h-4 text-[#5c5347]" weight="regular" aria-hidden="true" />
          <span>Print paper list</span>
        </button>
      </div>

      {showPaperSheet && (
        <div className="pr-card-reveal rounded-2xl border border-dashed border-[#1f1b16]/25 bg-[#fdfbf7] p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#1f1b16] font-mono">
              Paper Backup Sheet · {donation.hubName}
            </span>
            <button
              type="button"
              onClick={() => window.print()}
              className="pr-btn h-10 px-3 rounded-[10px] bg-[#1f1b16] text-[#fdfbf7] text-xs font-medium"
            >
              Print
            </button>
          </div>
          {donation.platePasses.length === 0 ? (
            <p className="text-xs text-[#5e554a]">
              Approve the food first to create 4-digit pickup codes.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse border border-[#1f1b16]/15 font-mono tabular-nums">
                <caption className="sr-only">
                  Offline Paper Backup Sheet for {donation.hubName}
                </caption>
                <thead>
                  <tr className="bg-[#efe9df] text-[#1f1b16]">
                    <th scope="col" className="border border-[#1f1b16]/15 p-2 text-left font-medium">Code</th>
                    <th scope="col" className="border border-[#1f1b16]/15 p-2 text-left font-medium">Meals</th>
                    <th scope="col" className="border border-[#1f1b16]/15 p-2 text-left font-medium">Food tags</th>
                    <th scope="col" className="border border-[#1f1b16]/15 p-2 text-left font-medium">OK Until</th>
                    <th scope="col" className="border border-[#1f1b16]/15 p-2 text-left font-medium">Given</th>
                  </tr>
                </thead>
                <tbody>
                  {donation.platePasses.map((pass) => (
                    <tr key={pass.code}>
                      <td className="border border-[#1f1b16]/15 p-2 font-medium">{pass.code}</td>
                      <td className="border border-[#1f1b16]/15 p-2">{pass.portions}</td>
                      <td className="border border-[#1f1b16]/15 p-2">
                        {donation.dietaryTags.join(', ')}
                      </td>
                      <td className="border border-[#1f1b16]/15 p-2">{donation.safeUntilLabel}</td>
                      <td className="border border-[#1f1b16]/15 p-2">
                        {pass.status === 'collected' ? '[ ✓ ]' : '[   ]'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <ClockBanner
        clockState={donation.clockState}
        minutesRemaining={donation.minutesRemaining}
        safeUntilLabel={donation.safeUntilLabel}
        okLabel={t.common.safeUntil}
        compact
      />

      {accessibleInfo?.accessible === false ? (
        <div
          role="status"
          className="rounded-2xl border border-[#b45309]/25 bg-[#fffbeb] p-6 space-y-3"
        >
          <p className="text-sm font-semibold text-[#78350f]">
            No Hub alerts here — this batch belongs to {donation.hubName}
          </p>
          <p className="text-xs text-[#5e554a] leading-relaxed">
            Your Hub desk is set to <span className="font-medium text-[#1f1b16]">{userHubName || userAreaLabel || 'another area'}</span>
            {accessibleInfo.distanceKm !== null ? ` (${accessibleInfo.distanceKm} km away)` : ''}. Hub check-in notifications only fire for hubs accessible to the posted food surplus (≤ 4.5 km).
          </p>
          {onOpenLocationModal && (
            <button
              type="button"
              onClick={onOpenLocationModal}
              className="pr-btn h-10 px-4 rounded-xl border border-[#b45309]/30 bg-[#fdfbf7] text-xs font-medium text-[#78350f] hover:bg-[#fef3c7]"
            >
              Switch Hub location
            </button>
          )}
        </div>
      ) : isBlocked ? (
        <div className="rounded-2xl border border-[#dc2626]/20 bg-[#fef2f2] p-6 text-sm text-[#7f1d1d]">
          No food coming — this batch did not pass safety checks.
        </div>
      ) : (
        <div className="space-y-6">
          {!isRejected && !isConfirmedReady && isPreArrival && (
            <div className="rounded-2xl border border-[#15693b]/25 bg-[#fdfbf7] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-mono font-medium text-[#15693b]">
                    {isHubAccepted
                      ? 'Hub portions reserved'
                      : 'Check in meals needed for Hub'}
                  </p>
                  <p className="text-base font-medium text-[#1f1b16]">
                    {donation.title} ({donation.portionsPosted} total meals from {donation.donorName})
                  </p>
                  <p className="text-xs text-[#5e554a]">
                    {isHubAccepted
                      ? `Hub reserved ${donation.hubOwnPortions ?? 0} · Available for outsiders: ${
                          donation.outsiderPortionsAvailable ?? donation.portionsPosted
                        } · Outsider: ${
                          donation.receiverDecision === 'accepted_full'
                            ? `Accepted (${donation.requestedPortions || donation.portionsPosted} meals)`
                            : donation.receiverDecision === 'accepted_small'
                            ? `Accepted small (${donation.requestedPortions || 1} meals)`
                            : (donation.outsiderPortionsAvailable ?? donation.portionsPosted) === 0
                            ? 'Not needed (all for Hub)'
                            : 'Notified — checking portions'
                        } · Volunteer: ${
                          donation.volunteerAccepted || donation.stage === 'picked_up'
                            ? 'Accepted ride'
                            : 'Pending'
                        }`
                      : 'Choose how many meals your Hub needs for its own first. Outsiders will only be notified about the remaining meals.'}
                  </p>
                </div>

                {isHubAccepted && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#15693b]/10 text-[#15693b] text-xs font-medium">
                    <CheckCircle className="w-4 h-4" weight="fill" aria-hidden="true" />
                    <span>
                      {donation.stage === 'picked_up'
                        ? 'Live tracker active'
                        : 'Outsiders notified · Waiting for delivery'}
                    </span>
                  </span>
                )}
              </div>

              {!isHubAccepted && onHubAcceptDonation && (
                <div className="rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="hub-own-portions-input" className="block text-xs font-medium text-[#1f1b16]">
                      How many meals needed for Hub&apos;s own? (0–{donation.portionsPosted})
                    </label>
                    <div className="inline-flex items-center border border-[#1f1b16]/10 rounded-[10px] bg-[#efe9df] h-11 overflow-hidden">
                      <button
                        type="button"
                        aria-label="Decrease Hub own meals"
                        onClick={() => setHubOwnInput(String(Math.max(0, parsedHubOwn - 1)))}
                        className="w-10 h-11 text-base font-medium text-[#1f1b16] hover:bg-[#1f1b16]/5"
                      >
                        −
                      </button>
                      <input
                        id="hub-own-portions-input"
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={hubOwnInput}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/\D/g, '');
                          if (digits === '') {
                            setHubOwnInput('');
                          } else {
                            setHubOwnInput(
                              String(Math.max(0, Math.min(donation.portionsPosted, Number(digits))))
                            );
                          }
                        }}
                        onBlur={() => setHubOwnInput(String(parsedHubOwn))}
                        className="w-16 h-8 mx-1 rounded-md bg-[#fdfbf7]/80 border border-[#1f1b16]/15 text-center font-mono tabular-nums text-base font-medium text-[#1f1b16]"
                      />
                      <button
                        type="button"
                        aria-label="Increase Hub own meals"
                        onClick={() =>
                          setHubOwnInput(
                            String(Math.min(donation.portionsPosted, parsedHubOwn + 1))
                          )
                        }
                        className="w-10 h-11 text-base font-medium text-[#1f1b16] hover:bg-[#1f1b16]/5"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 ml-auto">
                    <div className="text-right">
                      <span className="block text-[11px] text-[#5e554a]">
                        Left for outsiders
                      </span>
                      <span className="font-mono text-lg font-semibold text-[#15693b]">
                        {outsiderRemaining} {outsiderRemaining === 1 ? 'meal' : 'meals'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onHubAcceptDonation(parsedHubOwn)}
                      disabled={isExpired}
                      className="pr-btn h-12 px-5 rounded-xl bg-[#15693b] text-[#fdfbf7] text-sm font-medium hover:bg-[#115530] disabled:opacity-50"
                    >
                      {outsiderRemaining > 0
                        ? `Check In & Notify Outsiders (${outsiderRemaining})`
                        : `Reserve All (${parsedHubOwn}) for Hub`}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Step 1: Check Arriving Food */}
          <div className="md:col-span-6 rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] overflow-hidden">
            <div className="bg-[#1c1a18] text-[#efe9de] p-5 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-mono text-[#4cc38a]">
                  STEP 1 · {isPreArrival ? 'BEFORE / ARRIVING AT HUB' : 'ARRIVED AT HUB'}
                </p>
                <p className="text-base font-medium mt-1">{donation.title}</p>
                <p className="text-xs text-[#aaa398] mt-1">
                  {donation.requestedPortions || donation.portionsPosted} meals · From {donation.donorName}
                </p>
              </div>
              <Package className="w-5 h-5 text-[#4cc38a] shrink-0 mt-1" weight="regular" aria-hidden="true" />
            </div>

            <div className="p-6 space-y-5">
              {isEnRoute && (
                <div className="rounded-xl bg-[#f7f4ee] border border-[#1f1b16]/10 p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-[#5e554a]">
                    {locationArrived
                      ? `Volunteer location arrived at ${donation.hubName}!`
                      : `On the way · ${
                          donation.liveTracking?.distanceRemainingKm ?? donation.legDistanceKm
                        } km away (~${
                          donation.liveTracking?.etaMinutes ?? donation.legEtaMinutes
                        } min). Arrival unlocks when location reaches the Hub.`}
                  </span>
                  <button
                    type="button"
                    disabled={!locationArrived}
                    onClick={onMarkArrivedAtHub}
                    className={`h-9 px-3 rounded-lg text-xs font-medium shrink-0 ${
                      locationArrived
                        ? 'bg-[#15693b] text-[#fdfbf7] hover:bg-[#115530]'
                        : 'bg-[#efe9df] text-[#5c5347] cursor-not-allowed'
                    }`}
                  >
                    {locationArrived ? 'It arrived!' : 'Waiting for arrival…'}
                  </button>
                </div>
              )}

              {!isRejected && (
                <div className="space-y-3">
                  <AiChecklistVerifier
                    roleLabel="Hub arrival AI check"
                    donation={donation}
                    photoDataUrl={donation.hubPhotoDataUrl}
                    analysis={donation.hubAiAnalysis}
                    disabled={isConfirmedReady || isExpired}
                    onVerified={onVerifyHubWithAi}
                  />

                  <div className="space-y-2">
                    <p className="text-sm font-medium text-[#1f1b16]">
                      Check these 3 things:
                    </p>
                    {(
                      [
                        { key: 'sealedIntact', label: '1. Boxes or bags are still closed tight' },
                        { key: 'looksSmellsNormal', label: '2. Food looks and smells fresh' },
                        {
                          key: 'clockGreenOrAcceptable',
                          label: `3. Safe-Until Clock has time left (${donation.minutesRemaining}m)`,
                        },
                      ] as const
                    ).map((item) => {
                      const checked = donation.hubChecklist[item.key];
                      return (
                        <button
                          key={item.key}
                          type="button"
                          role="checkbox"
                          aria-checked={checked}
                          disabled={isConfirmedReady || isExpired}
                          onClick={() => onToggleHubCheck(item.key)}
                          className={`h-12 w-full flex items-center gap-3 px-4 rounded-[10px] border text-left text-sm transition-colors ${
                            checked
                              ? 'border-[#15693b]/35 bg-[#15693b]/5 text-[#1f1b16]'
                              : 'border-[#1f1b16]/10 bg-[#f7f4ee] text-[#1f1b16] hover:bg-[#efe9df]'
                          }`}
                        >
                          {checked ? (
                            <CheckSquare className="w-5 h-5 text-[#15693b] shrink-0" weight="regular" aria-hidden="true" />
                          ) : (
                            <Square className="w-5 h-5 text-[#5c5347] shrink-0" weight="regular" aria-hidden="true" />
                          )}
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {!isRejected && !isConfirmedReady && (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="hub-portions-input" className="text-sm font-medium text-[#1f1b16]">
                      How many meals arrived?
                    </label>
                    <div className="flex items-center border border-[#1f1b16]/10 rounded-[10px] bg-[#efe9df] h-11 overflow-hidden">
                      <button
                        type="button"
                        aria-label="Decrease received meals"
                        onClick={() =>
                          onChangeReceivedPortions(Math.max(1, donation.portionsConfirmed - 1))
                        }
                        className="w-11 h-11 text-base font-medium text-[#1f1b16] hover:bg-[#1f1b16]/5 shrink-0"
                      >
                        −
                      </button>
                      <input
                        id="hub-portions-input"
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={receivedInput}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/\D/g, '');
                          setReceivedInput(digits);
                          if (digits !== '') {
                            const clamped = Math.max(1, Math.min(500, Number(digits)));
                            onChangeReceivedPortions(clamped);
                          }
                        }}
                        onBlur={() => {
                          if (receivedInput === '' || Number(receivedInput) < 1) {
                            onChangeReceivedPortions(1);
                            setReceivedInput('1');
                          } else {
                            const clamped = Math.max(1, Math.min(500, Number(receivedInput)));
                            onChangeReceivedPortions(clamped);
                            setReceivedInput(String(clamped));
                          }
                        }}
                        className="w-16 h-8 mx-1 rounded-md bg-[#fdfbf7]/80 border border-[#1f1b16]/15 text-center font-mono tabular-nums text-base font-medium text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#15693b]/40"
                      />
                      <button
                        type="button"
                        aria-label="Increase received meals"
                        onClick={() =>
                          onChangeReceivedPortions(Math.min(500, donation.portionsConfirmed + 1))
                        }
                        className="w-11 h-11 text-base font-medium text-[#1f1b16] hover:bg-[#1f1b16]/5 shrink-0"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={!allChecked || isExpired || !locationArrived}
                      onClick={onConfirmCheckIn}
                      className={`pr-btn h-12 px-4 rounded-xl text-sm font-medium flex items-center justify-center gap-2 ${
                        allChecked && !isExpired && locationArrived
                          ? 'bg-[#15693b] text-[#fdfbf7] hover:bg-[#115530]'
                          : 'bg-[#efe9df] text-[#5c5347] cursor-not-allowed'
                      }`}
                    >
                      <CheckCircle className="w-5 h-5" weight="regular" aria-hidden="true" />
                      <span>Approve food</span>
                    </button>
                    <button
                      type="button"
                      aria-expanded={showRejectPicker}
                      onClick={() => setShowRejectPicker((v) => !v)}
                      className="pr-btn h-12 px-4 rounded-xl border border-[#dc2626]/25 bg-[#fef2f2] text-[#7f1d1d] text-sm font-medium hover:bg-[#fee2e2] flex items-center justify-center gap-2"
                    >
                      <XCircle className="w-5 h-5 text-[#dc2626]" weight="regular" aria-hidden="true" />
                      <span>Not safe</span>
                    </button>
                  </div>

                  {showRejectPicker && (
                    <div className="rounded-lg border border-[#dc2626]/20 bg-[#fef2f2] p-3 space-y-2">
                      <p className="text-xs font-medium text-[#7f1d1d]">Why is it not safe?</p>
                      {REJECTION_REASONS.map((reason) => (
                        <button
                          key={reason}
                          type="button"
                          onClick={() => {
                            onRejectCheckIn(reason);
                            setShowRejectPicker(false);
                          }}
                          className="h-11 w-full text-left px-3 rounded-lg bg-[#fdfbf7] border border-[#dc2626]/20 text-xs font-medium text-[#7f1d1d] hover:bg-[#fee2e2]"
                        >
                          {reason}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}

              {isConfirmedReady && (
                <div className="rounded-xl bg-[#15693b]/10 border border-[#15693b]/20 p-3.5 text-xs text-[#15693b] font-medium">
                  Approved {donation.portionsConfirmed} meals! Secret pickup codes are ready on the right.
                </div>
              )}

              {isRejected && (
                <div role="alert" className="rounded-lg border border-[#dc2626]/20 bg-[#fef2f2] p-4 text-[#7f1d1d] space-y-1">
                  <p className="text-sm font-medium flex items-center gap-2">
                    <WarningOctagon className="w-4 h-4 text-[#dc2626]" weight="regular" />
                    Stopped at Hub
                  </p>
                  <p className="text-xs">{donation.rejectionReason}</p>
                </div>
              )}
            </div>
          </div>

          {/* Step 2: Hand Out Using 4-Digit Code */}
          {!isRejected && (
            <div className="md:col-span-6 rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-medium text-[#1f1b16] flex items-center gap-2">
                  <Key className="w-4 h-4 text-[#5c5347]" weight="regular" aria-hidden="true" />
                  <span>Step 2 · Give meal by code</span>
                </h2>
                <span className="font-mono tabular-nums text-xs text-[#5e554a]">
                  Given {donation.portionsHandedOut}/{donation.portionsConfirmed}
                </span>
              </div>

              <div className="h-2 w-full rounded-full bg-[#efe9df] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#15693b] transition-[width] duration-300"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (donation.portionsHandedOut / Math.max(1, donation.portionsConfirmed)) *
                          100
                      )
                    )}%`,
                  }}
                />
              </div>

              {!isConfirmedReady ? (
                <div className="rounded-xl bg-[#f7f4ee] border border-[#1f1b16]/10 p-4 text-xs text-[#5e554a]">
                  Finish Step 1 on the left and tap <span className="font-medium text-[#1f1b16]">Approve food</span> to create 4-digit pickup codes.
                </div>
              ) : (
                <>
                  <form onSubmit={handleCodeSubmit} className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      disabled={isExpired || donation.stage === 'collected'}
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value.replace(/\D/g, ''))}
                      placeholder="4-digit code"
                      aria-label="Enter 4-digit Plate Pass code"
                      className="min-w-0 flex-1 h-12 px-4 rounded-[10px] border border-[#1f1b16]/15 font-mono tabular-nums text-lg font-medium tracking-[0.22em] sm:tracking-[0.28em] text-center text-[#1f1b16] bg-[#efe9df] disabled:opacity-50"
                    />
                    <button
                      type="submit"
                      disabled={isExpired || donation.stage === 'collected'}
                      className="pr-btn h-12 px-5 rounded-[10px] bg-[#15693b] text-[#fdfbf7] text-sm font-medium hover:bg-[#115530] disabled:bg-[#efe9df] disabled:text-[#5c5347] shrink-0"
                    >
                      Give meal
                    </button>
                  </form>

                  {uncollectedPasses.length > 0 && (
                    <div className="space-y-2">
                      <span className="block text-xs text-[#5e554a]">
                        Tap a waiting code to fill ({uncollectedPasses.length} left)
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {uncollectedPasses.map((pass) => (
                          <button
                            key={pass.code}
                            type="button"
                            onClick={() => setCodeInput(pass.code)}
                            className={`h-9 px-3 rounded-lg text-xs font-mono tabular-nums border transition-colors ${
                              activePass?.code === pass.code
                                ? 'bg-[#15693b]/10 border-[#15693b]/30 text-[#15693b] font-medium'
                                : 'bg-[#efe9df] border-[#1f1b16]/10 text-[#1f1b16]'
                            }`}
                          >
                            #{pass.code} ({pass.portions} meals)
                            {pass.status === 'on_the_way' ? ' · coming' : ''}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {handoutFeedback && (
                <div
                  role={handoutFeedback.ok ? 'status' : 'alert'}
                  aria-live="polite"
                  className={`rounded-lg p-3 text-xs font-medium ${
                    handoutFeedback.ok
                      ? 'bg-[#15693b]/10 border border-[#15693b]/20 text-[#15693b]'
                      : 'bg-[#fef2f2] border border-[#dc2626]/20 text-[#7f1d1d]'
                  }`}
                >
                  {handoutFeedback.message}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#1f1b16]/10">
                <button
                  type="button"
                  onClick={onGoToNeighbour}
                  className="pr-btn h-11 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#fdfbf7] text-[#1f1b16] text-xs font-medium hover:bg-[#efe9df]"
                >
                  Receiver code view →
                </button>
                <button
                  type="button"
                  onClick={onGoToCommunity}
                  className="pr-btn h-11 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#fdfbf7] text-[#1f1b16] text-xs font-medium hover:bg-[#efe9df]"
                >
                  Community →
                </button>
              </div>
            </div>
          )}
          </div>
        </div>
      )}
    </div>
  );
};
