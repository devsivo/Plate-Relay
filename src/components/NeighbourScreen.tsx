import React from 'react';
import {
  MapPin,
  Clock,
  LockKey,
  CheckCircle,
  ArrowsLeftRight,
  DeviceMobile,
  ShieldCheck,
} from '@phosphor-icons/react';
import type { Language, RelayDonation } from '../types';
import type { TranslationPack } from '../data/translations';

interface NeighbourScreenProps {
  t: TranslationPack;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  donation: RelayDonation;
  onMarkOnMyWay: () => void;
  onPassItOn: () => void;
  onSendSmsReply: (reply: '1' | '2') => void;
  onGoToCommunity: () => void;
}

export const NeighbourScreen: React.FC<NeighbourScreenProps> = ({
  t,
  language,
  onChangeLanguage,
  donation,
  onMarkOnMyWay,
  onPassItOn,
  onSendSmsReply,
  onGoToCommunity,
}) => {
  const isUnavailable =
    donation.stage === 'blocked_unsafe' || donation.stage === 'hub_rejected';

  const spacedCode = donation.platePassCode.split('').join(' ');

  return (
    <div className="space-y-5">
      {/* Header + SI / TA / EN */}
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          {t.neighbour.heading}
        </h1>
        <div
          className="inline-flex rounded-xl border border-slate-300 bg-white p-0.5"
          role="group"
          aria-label="Language"
        >
          {(
            [
              { id: 'si', label: 'සිං' },
              { id: 'ta', label: 'தமி' },
              { id: 'en', label: 'EN' },
            ] as const
          ).map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => onChangeLanguage(l.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                language === l.id
                  ? 'bg-emerald-700 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {isUnavailable ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950 space-y-1">
          <p className="font-bold">No plate available right now</p>
          <p className="text-xs">
            A recent batch did not pass safety checks, so no pickup alert was sent.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          {/* Private Plate Pass Card */}
          <div className="md:col-span-7 rounded-2xl border border-emerald-200 bg-white p-6 space-y-4">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
                <LockKey className="w-3.5 h-3.5" weight="fill" />
                {t.neighbour.readyNearYou}
              </span>
              <p className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-emerald-700 shrink-0" weight="fill" />
                <span>
                  {donation.hubName}, {donation.hubDistanceMeters} m
                </span>
              </p>
              <p className="text-sm text-slate-600 flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-500 shrink-0" weight="bold" />
                <span>
                  {t.neighbour.collectWindow} {donation.collectWindowLabel} ·{' '}
                  <strong className="text-emerald-800">
                    {t.common.safeUntil} {donation.safeUntilLabel}
                  </strong>
                </span>
              </p>
            </div>

            {/* High-Contrast Private Code */}
            <div className="rounded-2xl bg-slate-950 text-white py-6 px-4 text-center space-y-1.5">
              <p className="font-mono text-4xl sm:text-5xl font-extrabold tracking-[0.3em] pl-2">
                {spacedCode}
              </p>
              <p className="text-xs font-semibold text-emerald-300">{t.neighbour.showCodeHint}</p>
            </div>

            {/* Dietary Match */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">
                {t.neighbour.matchesYou}:
              </span>
              {donation.dietaryTags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-950 border border-emerald-200 text-xs font-bold"
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* Actions */}
            {donation.stage === 'collected' ? (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-center space-y-2">
                <p className="text-sm font-bold text-emerald-950 flex items-center justify-center gap-1.5">
                  <CheckCircle className="w-5 h-5 text-emerald-700" weight="fill" />
                  Collected privately
                </p>
                <button
                  type="button"
                  onClick={onGoToCommunity}
                  className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800"
                >
                  View Neighbourhood Community →
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onMarkOnMyWay}
                  className={`py-3.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
                    donation.neighbourStatus === 'on_the_way'
                      ? 'bg-emerald-900 text-white'
                      : 'bg-emerald-700 text-white hover:bg-emerald-800'
                  }`}
                >
                  <CheckCircle className="w-4 h-4" weight="bold" />
                  <span>
                    {donation.neighbourStatus === 'on_the_way'
                      ? `${t.neighbour.onMyWayBtn} ✓`
                      : t.neighbour.onMyWayBtn}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onPassItOn}
                  className="py-3.5 px-4 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-bold hover:bg-slate-50 flex items-center justify-center gap-1.5 active:scale-[0.98]"
                >
                  <ArrowsLeftRight className="w-4 h-4 text-slate-700" weight="bold" />
                  <span>{t.neighbour.passItOnBtn}</span>
                </button>
              </div>
            )}

            <p className="text-xs text-slate-500 flex items-center justify-center gap-1.5 pt-2 border-t border-slate-100">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" weight="bold" />
              <span>{t.neighbour.privacyFooter}</span>
            </p>
          </div>

          {/* Basic Phone SMS View */}
          <div className="md:col-span-5 rounded-2xl border border-slate-200 bg-slate-900 text-slate-100 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold flex items-center gap-1.5 text-emerald-300">
                <DeviceMobile className="w-4 h-4" weight="bold" />
                {t.neighbour.smsPreviewTitle}
              </span>
              <span className="text-[11px] font-mono text-slate-400">{t.neighbour.smsHint}</span>
            </div>

            <div className="rounded-xl bg-[#d7e5c8] text-slate-950 border-2 border-slate-700 p-3 font-mono text-xs space-y-2 max-h-56 overflow-y-auto">
              {donation.smsReplyHistory.map((msg, i) => (
                <div
                  key={i}
                  className={`p-2.5 rounded-lg border ${
                    msg.sender === 'system'
                      ? 'bg-[#eef6e6] border-slate-400'
                      : 'bg-slate-900 text-[#eef6e6] border-slate-800 ml-8'
                  }`}
                >
                  <p className="leading-snug">{msg.text}</p>
                  <span className="block text-[10px] opacity-70 mt-1 text-right">{msg.time}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onSendSmsReply('1')}
                className="py-2.5 px-3 rounded-xl bg-slate-800 border border-slate-600 text-xs font-mono font-bold text-white hover:bg-slate-700"
              >
                Reply &ldquo;1&rdquo;
              </button>
              <button
                type="button"
                onClick={() => onSendSmsReply('2')}
                className="py-2.5 px-3 rounded-xl bg-slate-800 border border-slate-600 text-xs font-mono font-bold text-white hover:bg-slate-700"
              >
                Reply &ldquo;2&rdquo;
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
