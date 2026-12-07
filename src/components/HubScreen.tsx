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
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {t.hub.heading}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{t.hub.subhead}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowPaperSheet((v) => !v)}
          className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800 hover:bg-slate-50"
        >
          <Printer className="w-4 h-4 text-slate-700" weight="bold" />
          <span>{t.hub.paperBackupBtn}</span>
        </button>
      </div>

      {/* Offline Paper Sheet */}
      {showPaperSheet && (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900 font-mono">
              Paper Backup Sheet · {donation.hubName}
            </span>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1 rounded-lg bg-slate-900 text-white text-xs font-bold"
            >
              Print
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse border border-slate-300 font-mono">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 p-2 text-left">Plate Pass</th>
                  <th className="border border-slate-300 p-2 text-left">Diet</th>
                  <th className="border border-slate-300 p-2 text-left">OK Until</th>
                  <th className="border border-slate-300 p-2 text-left">Given</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-slate-300 p-2 font-bold">{donation.platePassCode}</td>
                  <td className="border border-slate-300 p-2">{donation.dietaryTags.join(', ')}</td>
                  <td className="border border-slate-300 p-2">{donation.safeUntilLabel}</td>
                  <td className="border border-slate-300 p-2">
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
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-950">
          No batch incoming — listing did not pass safety checks.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          {/* Check-in Card */}
          <div className="md:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex items-start justify-between gap-3 bg-slate-900 text-white rounded-xl p-4">
              <div>
                <p className="text-[11px] font-mono text-emerald-300 uppercase">
                  {donation.stage === 'escalated_to_hub'
                    ? 'Direct Hub Pickup'
                    : `${t.hub.arrivingLabel} · Leg ${donation.legNumber}`}
                </p>
                <p className="text-base font-bold mt-0.5">{donation.title}</p>
                <p className="text-xs text-slate-300 mt-0.5">
                  {donation.portionsPosted} {t.common.portions} · {donation.donorName}
                </p>
              </div>
              <Package className="w-6 h-6 text-emerald-400 shrink-0" weight="bold" />
            </div>

            {!isRejected && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-800">{t.hub.quickCheckTitle}</p>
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
                      className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left text-xs font-semibold ${
                        checked
                          ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                          : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="w-5 h-5 text-emerald-700 shrink-0" weight="fill" />
                      ) : (
                        <Square className="w-5 h-5 text-slate-400 shrink-0" weight="regular" />
                      )}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {!isRejected && !isConfirmedReady && (
              <>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-xs font-bold text-slate-800">{t.hub.receivedCount}</span>
                  <div className="flex items-center border border-slate-300 rounded-xl bg-slate-50">
                    <button
                      type="button"
                      aria-label="Decrease received count"
                      onClick={() =>
                        onChangeReceivedPortions(Math.max(1, donation.portionsConfirmed - 1))
                      }
                      className="px-3.5 py-2 text-base font-bold text-slate-700 hover:bg-slate-200"
                    >
                      −
                    </button>
                    <span className="px-4 font-mono text-base font-bold text-slate-900">
                      {donation.portionsConfirmed}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase received count"
                      onClick={() =>
                        onChangeReceivedPortions(Math.min(80, donation.portionsConfirmed + 1))
                      }
                      className="px-3.5 py-2 text-base font-bold text-slate-700 hover:bg-slate-200"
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
                    className={`py-3 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                      allChecked
                        ? 'bg-emerald-700 text-white hover:bg-emerald-800 active:scale-[0.98]'
                        : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <CheckCircle className="w-4 h-4" weight="bold" />
                    <span>{t.hub.confirmBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRejectPicker((v) => !v)}
                    className="py-3 px-3 rounded-xl border border-rose-300 bg-rose-50 text-rose-900 text-xs font-bold hover:bg-rose-100 flex items-center justify-center gap-1.5"
                  >
                    <XCircle className="w-4 h-4 text-rose-700" weight="bold" />
                    <span>{t.hub.rejectBtn}</span>
                  </button>
                </div>

                {showRejectPicker && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 space-y-1.5">
                    <p className="text-xs font-bold text-rose-950">Reason for rejection:</p>
                    {REJECTION_REASONS.map((reason) => (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => {
                          onRejectCheckIn(reason);
                          setShowRejectPicker(false);
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg bg-white border border-rose-200 text-xs font-semibold text-rose-950 hover:bg-rose-100"
                      >
                        {reason}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}

            {isRejected && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-950 space-y-1">
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <WarningOctagon className="w-4 h-4 text-rose-700" weight="bold" />
                  Rejected on arrival
                </p>
                <p className="text-xs">{donation.rejectionReason}</p>
              </div>
            )}
          </div>

          {/* Hand Out Card */}
          {!isRejected && (
            <div className="md:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Key className="w-4 h-4 text-emerald-700" weight="bold" />
                  <span>{t.hub.handOutTitle}</span>
                </h2>
                <span className="font-mono text-xs font-bold text-slate-700">
                  {t.hub.handedOutProgress} {donation.portionsHandedOut}/{donation.portionsConfirmed}
                </span>
              </div>

              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-emerald-600 transition-all duration-300"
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

              <form onSubmit={handleCodeSubmit} className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.replace(/\D/g, ''))}
                  placeholder={t.hub.enterCodePlaceholder}
                  aria-label="Enter 4-digit Plate Pass code"
                  className="flex-1 px-4 py-3 rounded-xl border border-slate-300 font-mono text-lg font-bold tracking-[0.28em] text-center text-slate-900 bg-slate-50"
                />
                <button
                  type="submit"
                  className="px-5 py-3 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 active:scale-[0.98]"
                >
                  {t.hub.goBtn}
                </button>
              </form>

              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>
                  Current pass:{' '}
                  <strong className="font-mono text-slate-900">{donation.platePassCode}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setCodeInput(donation.platePassCode)}
                  className="text-emerald-800 font-bold hover:underline"
                >
                  Enter {donation.platePassCode}
                </button>
              </div>

              {handoutFeedback && (
                <div
                  className={`rounded-xl p-3 text-xs font-semibold ${
                    handoutFeedback.ok
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-950'
                      : 'bg-rose-50 border border-rose-200 text-rose-950'
                  }`}
                >
                  {handoutFeedback.message}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onGoToNeighbour}
                  className="py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-bold hover:bg-slate-50"
                >
                  Open Plate Pass →
                </button>
                <button
                  type="button"
                  onClick={onGoToCommunity}
                  className="py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-bold hover:bg-slate-50"
                >
                  Community Impact →
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
