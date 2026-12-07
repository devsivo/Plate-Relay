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
import type { RelayDonation } from '../types';
import type { TranslationPack } from '../data/translations';
import { ClockBanner } from './ClockBanner';

interface HubScreenProps {
  t: TranslationPack;
  donation: RelayDonation;
  onToggleHubCheck: (key: keyof RelayDonation['hubChecklist']) => void;
  onChangeReceivedPortions: (n: number) => void;
  onConfirmCheckIn: () => void;
  onRejectCheckIn: (reason: string) => void;
  onHandOutByCode: (code: string) => { ok: boolean; message: string };
  onGoToNeighbour: () => void;
  onGoToCommunity: () => void;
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
  onChangeReceivedPortions,
  onConfirmCheckIn,
  onRejectCheckIn,
  onHandOutByCode,
  onGoToNeighbour,
  onGoToCommunity,
}) => {
  const [codeInput, setCodeInput] = useState('');
  const [handoutFeedback, setHandoutFeedback] = useState<{ ok: boolean; message: string } | null>(
    null
  );
  const [showRejectPicker, setShowRejectPicker] = useState(false);
  const [showPaperSheet, setShowPaperSheet] = useState(false);

  const allChecked =
    donation.hubChecklist.sealedIntact &&
    donation.hubChecklist.looksSmellsNormal &&
    donation.hubChecklist.clockGreenOrAcceptable;

  const isConfirmedReady =
    donation.stage === 'ready_for_neighbour' || donation.stage === 'collected';
  const isRejected = donation.stage === 'hub_rejected';
  const isBlocked = donation.stage === 'blocked_unsafe';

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
          <h1 className="text-[26px] sm:text-[30px] font-semibold tracking-[-0.025em] leading-[1.15] text-[#141816]">
            {t.hub.heading}
          </h1>
          <p className="text-[15px] text-[#4b5550] mt-1.5">{t.hub.subhead}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowPaperSheet((v) => !v)}
          className="pr-btn min-h-[44px] inline-flex items-center gap-2 px-4 rounded-xl border border-black/15 bg-white text-[14px] font-medium text-[#141816] hover:bg-[#ecece7]"
        >
          <Printer className="w-4 h-4 text-[#0f7d45]" weight="bold" />
          <span>{t.hub.paperBackupBtn}</span>
        </button>
      </div>

      {showPaperSheet && (
        <div className="rounded-[20px] border border-dashed border-black/25 bg-white p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-semibold text-[#141816] font-mono">
              Paper Backup Sheet · {donation.hubName}
            </span>
            <button
              type="button"
              onClick={() => window.print()}
              className="pr-btn min-h-[40px] px-4 rounded-xl bg-[#141816] text-white text-[13px] font-medium"
            >
              Print
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px] border-collapse border border-black/15 font-mono">
              <thead>
                <tr className="bg-[#f4f4f1]">
                  <th className="border border-black/15 p-2.5 text-left">Plate Pass</th>
                  <th className="border border-black/15 p-2.5 text-left">Diet</th>
                  <th className="border border-black/15 p-2.5 text-left">OK Until</th>
                  <th className="border border-black/15 p-2.5 text-left">Given</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-black/15 p-2.5 font-semibold">{donation.platePassCode}</td>
                  <td className="border border-black/15 p-2.5">{donation.dietaryTags.join(', ')}</td>
                  <td className="border border-black/15 p-2.5">{donation.safeUntilLabel}</td>
                  <td className="border border-black/15 p-2.5">
                    {donation.stage === 'collected' ? '[ ✓ ]' : '[   ]'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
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
        <div className="rounded-[20px] border border-[#fecaca] bg-[#fef2f2] p-6 text-[15px] text-[#7f1d1d]">
          No batch incoming — listing did not pass safety checks.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Check-in Card */}
          <div className="md:col-span-6 rounded-[20px] border border-black/10 bg-white overflow-hidden">
            <div className="bg-[#141816] text-white p-5 flex items-start justify-between gap-3 border-t border-white/10">
              <div>
                <p className="text-[12px] font-mono text-[#4ade80]">
                  {donation.stage === 'escalated_to_hub'
                    ? 'Direct Hub Pickup'
                    : `${t.hub.arrivingLabel} · Leg ${donation.legNumber}`}
                </p>
                <p className="text-[17px] font-semibold mt-0.5">{donation.title}</p>
                <p className="text-[13px] text-white/75 mt-0.5">
                  {donation.portionsPosted} {t.common.portions} · {donation.donorName}
                </p>
              </div>
              <Package className="w-6 h-6 text-[#4ade80] shrink-0" weight="bold" />
            </div>

            <div className="p-6 space-y-5">
              {!isRejected && (
                <div className="space-y-2.5">
                  <p className="text-[14px] font-semibold text-[#141816]">
                    {t.hub.quickCheckTitle}
                  </p>
                  {(
                    [
                      { key: 'sealedIntact', label: 'Containers sealed & intact' },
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
                        disabled={isConfirmedReady}
                        onClick={() => onToggleHubCheck(item.key)}
                        className={`min-h-[48px] w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-left text-[14px] font-medium transition-colors ${
                          checked
                            ? 'border-[#0f7d45]/40 bg-[#f4faf6] text-[#141816]'
                            : 'border-black/10 bg-[#fafaf8] text-[#141816] hover:bg-[#f4f4f1]'
                        }`}
                      >
                        {checked ? (
                          <CheckSquare className="w-5 h-5 text-[#0f7d45] shrink-0" weight="fill" />
                        ) : (
                          <Square className="w-5 h-5 text-[#4b5550] shrink-0" weight="regular" />
                        )}
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {!isRejected && !isConfirmedReady && (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14px] font-medium text-[#141816]">
                      {t.hub.receivedCount}
                    </span>
                    <div className="flex items-center border border-black/15 rounded-xl bg-[#f4f4f1] min-h-[44px]">
                      <button
                        type="button"
                        aria-label="Decrease received count"
                        onClick={() =>
                          onChangeReceivedPortions(Math.max(1, donation.portionsConfirmed - 1))
                        }
                        className="min-w-[44px] min-h-[44px] text-base font-semibold text-[#141816] hover:bg-black/5"
                      >
                        −
                      </button>
                      <span className="px-4 font-mono tabular-nums text-base font-semibold text-[#141816]">
                        {donation.portionsConfirmed}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase received count"
                        onClick={() =>
                          onChangeReceivedPortions(Math.min(80, donation.portionsConfirmed + 1))
                        }
                        className="min-w-[44px] min-h-[44px] text-base font-semibold text-[#141816] hover:bg-black/5"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={!allChecked}
                      onClick={onConfirmCheckIn}
                      className={`pr-btn min-h-[48px] px-4 rounded-xl text-[14px] font-semibold flex items-center justify-center gap-2 ${
                        allChecked
                          ? 'bg-[#0f7d45] text-white hover:bg-[#0c6638]'
                          : 'bg-black/10 text-[#4b5550] cursor-not-allowed'
                      }`}
                    >
                      <CheckCircle className="w-4 h-4" weight="bold" />
                      <span>{t.hub.confirmBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowRejectPicker((v) => !v)}
                      className="pr-btn min-h-[48px] px-4 rounded-xl border border-[#fecaca] bg-[#fef2f2] text-[#7f1d1d] text-[14px] font-semibold hover:bg-[#fee2e2] flex items-center justify-center gap-2"
                    >
                      <XCircle className="w-4 h-4 text-[#b91c1c]" weight="bold" />
                      <span>{t.hub.rejectBtn}</span>
                    </button>
                  </div>

                  {showRejectPicker && (
                    <div className="rounded-xl border border-[#fecaca] bg-[#fef2f2] p-3.5 space-y-2">
                      <p className="text-[13px] font-semibold text-[#7f1d1d]">
                        Reason for rejection:
                      </p>
                      {REJECTION_REASONS.map((reason) => (
                        <button
                          key={reason}
                          type="button"
                          onClick={() => {
                            onRejectCheckIn(reason);
                            setShowRejectPicker(false);
                          }}
                          className="min-h-[44px] w-full text-left px-3.5 py-2.5 rounded-xl bg-white border border-[#fecaca] text-[13px] font-medium text-[#7f1d1d] hover:bg-[#fee2e2]"
                        >
                          {reason}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}

              {isRejected && (
                <div className="rounded-xl border border-[#fecaca] bg-[#fef2f2] p-4 text-[#7f1d1d] space-y-1">
                  <p className="text-[14px] font-semibold flex items-center gap-2">
                    <WarningOctagon className="w-4 h-4 text-[#b91c1c]" weight="fill" />
                    Rejected on arrival
                  </p>
                  <p className="text-[13px]">{donation.rejectionReason}</p>
                </div>
              )}
            </div>
          </div>

          {/* Hand Out Card */}
          {!isRejected && (
            <div className="md:col-span-6 rounded-[20px] border border-black/10 bg-white p-6 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[17px] font-semibold text-[#141816] flex items-center gap-2">
                  <Key className="w-5 h-5 text-[#0f7d45]" weight="bold" />
                  <span>{t.hub.handOutTitle}</span>
                </h2>
                <span className="font-mono tabular-nums text-[13px] font-semibold px-3 py-1 rounded-full bg-[#e6f4ec] text-[#0f7d45]">
                  {t.hub.handedOutProgress} {donation.portionsHandedOut}/{donation.portionsConfirmed}
                </span>
              </div>

              <div className="h-2 w-full rounded-full bg-[#f4f4f1] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#0f7d45] transition-all duration-300"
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

              <form onSubmit={handleCodeSubmit} className="flex gap-2.5">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.replace(/\D/g, ''))}
                  placeholder={t.hub.enterCodePlaceholder}
                  aria-label="Enter 4-digit Plate Pass code"
                  className="flex-1 min-h-[48px] px-4 rounded-xl border border-black/15 font-mono tabular-nums text-lg font-semibold tracking-[0.28em] text-center text-[#141816] bg-[#f4f4f1]"
                />
                <button
                  type="submit"
                  className="pr-btn min-h-[48px] px-5 rounded-xl bg-[#0f7d45] text-white text-[14px] font-semibold hover:bg-[#0c6638]"
                >
                  {t.hub.goBtn}
                </button>
              </form>

              <div className="flex items-center justify-between text-[13px] text-[#4b5550]">
                <span>
                  Current pass:{' '}
                  <strong className="font-mono tabular-nums text-[#141816]">
                    {donation.platePassCode}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => setCodeInput(donation.platePassCode)}
                  className="min-h-[36px] px-3 rounded-lg bg-[#f4f4f1] text-[#141816] font-medium hover:bg-[#e7e7e2]"
                >
                  Fill {donation.platePassCode}
                </button>
              </div>

              {handoutFeedback && (
                <div
                  className={`rounded-xl p-3.5 text-[13px] font-medium ${
                    handoutFeedback.ok
                      ? 'bg-[#e6f4ec] border border-[#0f7d45]/25 text-[#0f7d45]'
                      : 'bg-[#fef2f2] border border-[#fecaca] text-[#7f1d1d]'
                  }`}
                >
                  {handoutFeedback.message}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-black/10">
                <button
                  type="button"
                  onClick={onGoToNeighbour}
                  className="pr-btn min-h-[44px] px-3 rounded-xl border border-black/15 bg-white text-[#141816] text-[13px] font-medium hover:bg-[#f4f4f1]"
                >
                  Open Plate Pass →
                </button>
                <button
                  type="button"
                  onClick={onGoToCommunity}
                  className="pr-btn min-h-[44px] px-3 rounded-xl border border-black/15 bg-white text-[#141816] text-[13px] font-medium hover:bg-[#f4f4f1]"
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
