import React, { useState } from 'react';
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
import { AiChecklistVerifier } from './AiChecklistVerifier';

interface HubScreenProps {
  t: TranslationPack;
  donation: RelayDonation | null;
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
  onConfirmCheckIn: () => void;
  onRejectCheckIn: (reason: string) => void;
  onHandOutByCode: (code: string) => { ok: boolean; message: string };
  onGoToDonor: () => void;
  onGoToNeighbour: () => void;
  onGoToCommunity: () => void;
  onStartDemo: () => void;
}

const REJECTION_REASONS = [
  'Seal broken or leaking',
  'Off smell or unsafe temperature',
  'Past Safe-Until Clock',
  'Prohibited item mixed in',
];

export const HubScreen: React.FC<HubScreenProps> = ({
  t,
  donation,
  onToggleHubCheck,
  onVerifyHubWithAi,
  onChangeReceivedPortions,
  onMarkArrivedAtHub,
  onConfirmCheckIn,
  onRejectCheckIn,
  onHandOutByCode,
  onGoToDonor,
  onGoToNeighbour,
  onGoToCommunity,
  onStartDemo,
}) => {
  const [codeInput, setCodeInput] = useState('');
  const [handoutFeedback, setHandoutFeedback] = useState<{ ok: boolean; message: string } | null>(
    null
  );
  const [showRejectPicker, setShowRejectPicker] = useState(false);
  const [showPaperSheet, setShowPaperSheet] = useState(false);

  if (!donation) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-medium tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">
            {t.hub.heading}
          </h1>
          <p className="text-sm text-[#5e554a] mt-2">{t.hub.subhead}</p>
        </div>

        <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-8 text-center space-y-4">
          <p className="text-base font-medium text-[#1f1b16]">No batches waiting at the Hub</p>
          <p className="text-sm text-[#5e554a] max-w-md mx-auto">
            Post surplus food or complete a volunteer drop-off to verify and issue Plate Passes, or load the interactive Demo.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onGoToDonor}
              className="pr-btn h-11 px-5 rounded-[10px] bg-[#15693b] text-[#fdfbf7] text-sm font-medium hover:bg-[#115530]"
            >
              Post surplus food
            </button>
            <button
              type="button"
              onClick={onStartDemo}
              className="pr-btn h-11 px-5 rounded-[10px] border border-[#1f1b16]/15 bg-[#fdfbf7] text-[#1f1b16] text-sm font-medium hover:bg-[#efe9df]"
            >
              Load Demo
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
  const isConfirmedReady =
    donation.stage === 'ready_for_neighbour' || donation.stage === 'collected';
  const isRejected = donation.stage === 'hub_rejected';
  const isBlocked = donation.stage === 'blocked_unsafe';
  const isEnRoute =
    donation.stage === 'offered_to_volunteer' || donation.stage === 'picked_up';

  const activePass = getActivePlatePass(donation);
  const uncollectedPasses = donation.platePasses.filter((p) => p.status !== 'collected');

  const handleCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onHandOutByCode(codeInput.trim());
    setHandoutFeedback(res);
    if (res.ok) setCodeInput('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-medium tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">
            {t.hub.heading}
          </h1>
          <p className="text-sm text-[#5e554a] mt-2">{t.hub.subhead}</p>
        </div>
        <button
          type="button"
          aria-expanded={showPaperSheet}
          onClick={() => setShowPaperSheet((v) => !v)}
          className="pr-btn h-11 inline-flex items-center gap-2 px-4 rounded-[10px] border border-[#1f1b16]/10 bg-[#fdfbf7] text-sm font-medium text-[#1f1b16] hover:bg-[#efe9df]"
        >
          <Printer className="w-4 h-4 text-[#5c5347]" weight="regular" aria-hidden="true" />
          <span>{t.hub.paperBackupBtn}</span>
        </button>
      </div>

      {showPaperSheet && (
        <div className="rounded-2xl border border-dashed border-[#1f1b16]/25 bg-[#fdfbf7] p-6 space-y-3">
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
              Confirm batch arrival first to generate Plate Pass codes for the paper sheet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse border border-[#1f1b16]/15 font-mono tabular-nums">
                <caption className="sr-only">
                  Offline Paper Backup Sheet for {donation.hubName}
                </caption>
                <thead>
                  <tr className="bg-[#efe9df] text-[#1f1b16]">
                    <th scope="col" className="border border-[#1f1b16]/15 p-2 text-left font-medium">Plate Pass</th>
                    <th scope="col" className="border border-[#1f1b16]/15 p-2 text-left font-medium">Portions</th>
                    <th scope="col" className="border border-[#1f1b16]/15 p-2 text-left font-medium">Diet</th>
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

      {isBlocked ? (
        <div className="rounded-2xl border border-[#dc2626]/20 bg-[#fef2f2] p-6 text-sm text-[#7f1d1d]">
          No batch incoming — listing did not pass safety checks
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Check-in Card */}
          <div className="md:col-span-6 rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] overflow-hidden">
            <div className="bg-[#1c1a18] text-[#efe9de] p-5 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-mono text-[#4cc38a]">
                  {donation.stage === 'escalated_to_hub'
                    ? 'Direct Hub Pickup'
                    : isEnRoute
                    ? `En route · Leg ${donation.legNumber}`
                    : `${t.hub.arrivingLabel} · Leg ${donation.legNumber}`}
                </p>
                <p className="text-base font-medium mt-1">{donation.title}</p>
                <p className="text-xs text-[#aaa398] mt-1">
                  {donation.portionsPosted} {t.common.portions} · {donation.donorName}
                </p>
              </div>
              <Package className="w-4 h-4 text-[#4cc38a] shrink-0 mt-1" weight="regular" />
            </div>

            <div className="p-6 space-y-5">
              {isEnRoute && (
                <div className="rounded-xl bg-[#f7f4ee] border border-[#1f1b16]/10 p-3.5 flex items-center justify-between gap-3">
                  <span className="text-xs text-[#5e554a]">
                    {donation.stage === 'offered_to_volunteer'
                      ? 'Waiting for volunteer pickup'
                      : 'Volunteer in transit to Hub'}
                  </span>
                  <button
                    type="button"
                    onClick={onMarkArrivedAtHub}
                    className="h-9 px-3 rounded-lg bg-[#1f1b16] text-[#fdfbf7] text-xs font-medium hover:bg-[#342e27] shrink-0"
                  >
                    Mark arrived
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
                      {t.hub.quickCheckTitle}
                    </p>
                  {(
                    [
                      { key: 'sealedIntact', label: 'Containers sealed and intact' },
                      { key: 'looksSmellsNormal', label: 'Looks and smells normal' },
                      {
                        key: 'clockGreenOrAcceptable',
                        label: `Within Safe-Until Clock (${donation.minutesRemaining}m left)`,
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
                        className={`h-12 w-full flex items-center gap-3 px-4 rounded-[10px] border text-left text-sm font-normal transition-colors ${
                          checked
                            ? 'border-[#15693b]/35 bg-[#15693b]/5 text-[#1f1b16]'
                            : 'border-[#1f1b16]/10 bg-[#f7f4ee] text-[#1f1b16] hover:bg-[#efe9df]'
                        }`}
                      >
                        {checked ? (
                          <CheckSquare className="w-4 h-4 text-[#15693b] shrink-0" weight="regular" aria-hidden="true" />
                        ) : (
                          <Square className="w-4 h-4 text-[#5c5347] shrink-0" weight="regular" aria-hidden="true" />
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
                    <span className="text-sm font-medium text-[#1f1b16]">
                      {t.hub.receivedCount}
                    </span>
                    <div className="flex items-center border border-[#1f1b16]/10 rounded-[10px] bg-[#efe9df] h-11">
                      <button
                        type="button"
                        aria-label="Decrease received count"
                        onClick={() =>
                          onChangeReceivedPortions(Math.max(1, donation.portionsConfirmed - 1))
                        }
                        className="w-11 h-11 text-base font-medium text-[#1f1b16] hover:bg-[#1f1b16]/5 transition-colors"
                      >
                        −
                      </button>
                      <span className="px-4 font-mono tabular-nums text-base font-medium text-[#1f1b16]">
                        {donation.portionsConfirmed}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase received count"
                        onClick={() =>
                          onChangeReceivedPortions(Math.min(120, donation.portionsConfirmed + 1))
                        }
                        className="w-11 h-11 text-base font-medium text-[#1f1b16] hover:bg-[#1f1b16]/5 transition-colors"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={!allChecked || isExpired}
                      onClick={onConfirmCheckIn}
                      className={`pr-btn h-12 px-4 rounded-[10px] text-sm font-medium flex items-center justify-center gap-2 ${
                        allChecked && !isExpired
                          ? 'bg-[#15693b] text-[#fdfbf7] hover:bg-[#115530]'
                          : 'bg-[#efe9df] text-[#7b7266] cursor-not-allowed'
                      }`}
                    >
                      <CheckCircle className="w-4 h-4" weight="regular" />
                      <span>{t.hub.confirmBtn}</span>
                    </button>
                    <button
                      type="button"
                      aria-expanded={showRejectPicker}
                      onClick={() => setShowRejectPicker((v) => !v)}
                      className="pr-btn h-12 px-4 rounded-[10px] border border-[#dc2626]/25 bg-[#fef2f2] text-[#7f1d1d] text-sm font-medium hover:bg-[#fee2e2] flex items-center justify-center gap-2"
                    >
                      <XCircle className="w-4 h-4 text-[#dc2626]" weight="regular" />
                      <span>{t.hub.rejectBtn}</span>
                    </button>
                  </div>

                  {showRejectPicker && (
                    <div className="rounded-lg border border-[#dc2626]/20 bg-[#fef2f2] p-3 space-y-2">
                      <p className="text-xs font-medium text-[#7f1d1d]">
                        Reason for rejection
                      </p>
                      {REJECTION_REASONS.map((reason) => (
                        <button
                          key={reason}
                          type="button"
                          onClick={() => {
                            onRejectCheckIn(reason);
                            setShowRejectPicker(false);
                          }}
                          className="h-11 w-full text-left px-3 rounded-lg bg-[#fdfbf7] border border-[#dc2626]/20 text-xs font-medium text-[#7f1d1d] hover:bg-[#fee2e2] transition-colors"
                        >
                          {reason}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}

              {isConfirmedReady && (
                <div className="rounded-lg bg-[#15693b]/10 border border-[#15693b]/20 p-3.5 text-xs text-[#15693b] font-medium">
                  Confirmed {donation.portionsConfirmed} portions · {donation.platePasses.length} Plate Passes active
                </div>
              )}

              {isRejected && (
                <div className="rounded-lg border border-[#dc2626]/20 bg-[#fef2f2] p-4 text-[#7f1d1d] space-y-1">
                  <p className="text-sm font-medium flex items-center gap-2">
                    <WarningOctagon className="w-4 h-4 text-[#dc2626]" weight="regular" />
                    Rejected on arrival
                  </p>
                  <p className="text-xs">{donation.rejectionReason}</p>
                </div>
              )}
            </div>
          </div>

          {/* Hand Out Card */}
          {!isRejected && (
            <div className="md:col-span-6 rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-medium text-[#1f1b16] flex items-center gap-2">
                  <Key className="w-4 h-4 text-[#7b7266]" weight="regular" />
                  <span>{t.hub.handOutTitle}</span>
                </h2>
                <span className="font-mono tabular-nums text-xs text-[#5e554a]">
                  {t.hub.handedOutProgress} {donation.portionsHandedOut}/{donation.portionsConfirmed}
                </span>
              </div>

              <div className="h-1.5 w-full rounded-full bg-[#efe9df] overflow-hidden">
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
                  Complete the arrival check on the left and tap <span className="font-medium text-[#1f1b16]">{t.hub.confirmBtn}</span> to issue 4-digit Plate Passes.
                </div>
              ) : (
                <>
                  <form onSubmit={handleCodeSubmit} className="flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      disabled={isExpired || donation.stage === 'collected'}
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value.replace(/\D/g, ''))}
                      placeholder={t.hub.enterCodePlaceholder}
                      aria-label="Enter 4-digit Plate Pass code"
                      className="flex-1 h-12 px-4 rounded-[10px] border border-[#1f1b16]/15 font-mono tabular-nums text-lg font-medium tracking-[0.28em] text-center text-[#1f1b16] bg-[#efe9df] disabled:opacity-50"
                    />
                    <button
                      type="submit"
                      disabled={isExpired || donation.stage === 'collected'}
                      className="pr-btn h-12 px-5 rounded-[10px] bg-[#15693b] text-[#fdfbf7] text-sm font-medium hover:bg-[#115530] disabled:bg-[#efe9df] disabled:text-[#7b7266]"
                    >
                      {t.hub.goBtn}
                    </button>
                  </form>

                  {uncollectedPasses.length > 0 && (
                    <div className="space-y-2">
                      <span className="block text-xs text-[#5e554a]">
                        Active passes ({uncollectedPasses.length} remaining)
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
                                : 'bg-[#efe9df] border-[#1f1b16]/10 text-[#1f1b16] hover:bg-[#e4dccf]'
                            }`}
                          >
                            #{pass.code} ({pass.portions}p)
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

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#1f1b16]/10">
                <button
                  type="button"
                  onClick={onGoToNeighbour}
                  className="pr-btn h-11 px-3 rounded-[10px] border border-[#1f1b16]/15 bg-[#fdfbf7] text-[#1f1b16] text-xs font-medium hover:bg-[#efe9df]"
                >
                  Open Plate Pass →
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
      )}
    </div>
  );
};
