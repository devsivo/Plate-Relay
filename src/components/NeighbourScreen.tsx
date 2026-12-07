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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[26px] sm:text-[30px] font-semibold tracking-[-0.025em] leading-[1.15] text-[#141816]">
          {t.neighbour.heading}
        </h1>
        <div
          className="inline-flex rounded-xl border border-black/10 bg-white p-1"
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
              className={`min-h-[36px] px-3 rounded-lg text-[13px] font-medium transition-colors ${
                language === l.id
                  ? 'bg-[#141816] text-white'
                  : 'text-[#4b5550] hover:text-[#141816]'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {isUnavailable ? (
        <div className="rounded-[20px] border border-[#fde68a] bg-[#fffbeb] p-6 text-[15px] text-[#78350f] space-y-1">
          <p className="font-semibold">No plate available right now</p>
          <p className="text-[14px]">
            A recent batch did not pass safety checks, so no pickup alert was sent.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Private Plate Pass Ticket Card */}
          <div className="md:col-span-7 rounded-[20px] border border-black/10 bg-white p-6 space-y-5">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#e6f4ec] text-[#0f7d45] text-[12px] font-semibold">
                <LockKey className="w-3.5 h-3.5" weight="fill" />
                {t.neighbour.readyNearYou}
              </span>
              <p className="text-[19px] font-semibold text-[#141816] flex items-center gap-2 pt-1">
                <MapPin className="w-5 h-5 text-[#0f7d45] shrink-0" weight="fill" />
                <span>
                  {donation.hubName}, {donation.hubDistanceMeters} m
                </span>
              </p>
              <p className="text-[14px] text-[#4b5550] flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#4b5550] shrink-0" weight="bold" />
                <span>
                  {t.neighbour.collectWindow} {donation.collectWindowLabel} ·{' '}
                  <strong className="text-[#0f7d45] font-semibold">
                    {t.common.safeUntil} {donation.safeUntilLabel}
                  </strong>
                </span>
              </p>
            </div>

            {/* High-Contrast Charcoal Pass Panel */}
            <div className="rounded-2xl bg-[#141816] text-white py-7 px-4 text-center space-y-2 border-t border-white/10">
              <p className="font-mono tabular-nums text-4xl sm:text-5xl font-bold tracking-[0.28em] pl-2">
                {spacedCode}
              </p>
              <p className="text-[13px] font-medium text-[#4ade80]">{t.neighbour.showCodeHint}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-medium text-[#4b5550]">
                {t.neighbour.matchesYou}:
              </span>
              {donation.dietaryTags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 rounded-full bg-[#e6f4ec] text-[#0f7d45] border border-[#0f7d45]/25 text-[13px] font-semibold"
                >
                  ✓ {tag}
                </span>
              ))}
            </div>

            {donation.stage === 'collected' ? (
              <div className="rounded-xl bg-[#f4faf6] border border-[#0f7d45]/25 p-4 text-center space-y-2.5">
                <p className="text-[15px] font-semibold text-[#0f7d45] flex items-center justify-center gap-2">
                  <CheckCircle className="w-5 h-5" weight="fill" />
                  Collected privately
                </p>
                <button
                  type="button"
                  onClick={onGoToCommunity}
                  className="pr-btn min-h-[44px] px-4 rounded-xl bg-[#0f7d45] text-white text-[14px] font-semibold hover:bg-[#0c6638]"
                >
                  View community impact →
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={onMarkOnMyWay}
                  className={`pr-btn min-h-[48px] px-4 rounded-xl text-[14px] font-semibold flex items-center justify-center gap-2 ${
                    donation.neighbourStatus === 'on_the_way'
                      ? 'bg-[#0c6638] text-white'
                      : 'bg-[#0f7d45] text-white hover:bg-[#0c6638]'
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
                  className="pr-btn min-h-[48px] px-4 rounded-xl border border-black/15 bg-white text-[#141816] text-[14px] font-medium hover:bg-[#f4f4f1] flex items-center justify-center gap-2"
                >
                  <ArrowsLeftRight className="w-4 h-4 text-[#4b5550]" weight="bold" />
                  <span>{t.neighbour.passItOnBtn}</span>
                </button>
              </div>
            )}

            <p className="text-[13px] text-[#4b5550] flex items-center justify-center gap-1.5 pt-3 border-t border-black/10">
              <ShieldCheck className="w-4 h-4 text-[#0f7d45] shrink-0" weight="fill" />
              <span>{t.neighbour.privacyFooter}</span>
            </p>
          </div>

          {/* Basic Phone SMS View */}
          <div className="md:col-span-5 rounded-[20px] border border-black/10 bg-[#141816] text-white p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold flex items-center gap-1.5 text-[#4ade80]">
                <DeviceMobile className="w-4 h-4" weight="fill" />
                {t.neighbour.smsPreviewTitle}
              </span>
              <span className="text-[12px] font-mono text-white/65">{t.neighbour.smsHint}</span>
            </div>

            <div className="rounded-xl bg-[#d7e5c8] text-[#141816] border border-white/15 p-3.5 font-mono text-[12px] space-y-2.5 max-h-60 overflow-y-auto">
              {donation.smsReplyHistory.map((msg, i) => (
                <div
                  key={i}
                  className={`p-2.5 rounded-lg border ${
                    msg.sender === 'system'
                      ? 'bg-[#eef6e6] border-black/20'
                      : 'bg-[#141816] text-[#eef6e6] border-[#141816] ml-8'
                  }`}
                >
                  <p className="leading-snug">{msg.text}</p>
                  <span className="block text-[10px] opacity-70 mt-1 text-right">{msg.time}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onSendSmsReply('1')}
                className="pr-btn min-h-[44px] px-3 rounded-xl bg-[#0f7d45] text-white text-[13px] font-mono font-semibold hover:bg-[#0c6638]"
              >
                Reply &ldquo;1&rdquo;
              </button>
              <button
                type="button"
                onClick={() => onSendSmsReply('2')}
                className="pr-btn min-h-[44px] px-3 rounded-xl bg-[#222825] border border-white/15 text-white text-[13px] font-mono font-medium hover:bg-[#2c332f]"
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
