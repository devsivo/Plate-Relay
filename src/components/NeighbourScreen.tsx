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
        <h1 className="text-3xl font-medium tracking-[-0.02em] leading-[1.15] text-[#1f1b16]">
          {t.neighbour.heading}
        </h1>
        <div
          className="inline-flex rounded-[10px] border border-[#1f1b16]/10 bg-[#efe9df] p-1"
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
              className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors ${
                language === l.id
                  ? 'bg-[#1f1b16] text-[#fdfbf7]'
                  : 'text-[#5e554a] hover:text-[#1f1b16]'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {isUnavailable ? (
        <div className="rounded-2xl border border-[#b45309]/20 bg-[#fffbeb] p-6 text-sm text-[#78350f] space-y-1">
          <p className="font-medium">No plate available right now</p>
          <p className="text-xs">
            A recent batch did not pass safety checks, so no pickup alert was sent
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Private Plate Pass Card */}
          <div className="md:col-span-7 rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-6 space-y-5">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15693b]">
                <LockKey className="w-4 h-4" weight="regular" />
                {t.neighbour.readyNearYou}
              </span>
              <p className="text-lg font-medium text-[#1f1b16] flex items-center gap-2 pt-1">
                <MapPin className="w-4 h-4 text-[#7b7266] shrink-0" weight="regular" />
                <span>
                  {donation.hubName}, {donation.hubDistanceMeters} m
                </span>
              </p>
              <p className="text-sm text-[#5e554a] flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#7b7266] shrink-0" weight="regular" />
                <span>
                  {t.neighbour.collectWindow} {donation.collectWindowLabel} ·{' '}
                  <span className="text-[#15693b] font-medium">
                    {t.common.safeUntil} {donation.safeUntilLabel}
                  </span>
                </span>
              </p>
            </div>

            {/* Warm Dark Plate Pass Ticket Moment */}
            <div className="rounded-xl bg-[#1c1a18] text-[#efe9de] py-7 px-4 text-center space-y-2">
              <p className="font-mono tabular-nums text-4xl sm:text-5xl font-semibold tracking-[0.28em] pl-2">
                {spacedCode}
              </p>
              <p className="text-xs font-medium text-[#4cc38a]">{t.neighbour.showCodeHint}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-[#5e554a]">
                {t.neighbour.matchesYou}
              </span>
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
                  <CheckCircle className="w-4 h-4" weight="regular" />
                  Collected privately
                </p>
                <button
                  type="button"
                  onClick={onGoToCommunity}
                  className="pr-btn h-11 px-4 rounded-[10px] bg-[#15693b] text-[#fdfbf7] text-sm font-medium hover:bg-[#115530]"
                >
                  View community impact →
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={onMarkOnMyWay}
                  className={`pr-btn h-12 px-4 rounded-[10px] text-sm font-medium flex items-center justify-center gap-2 ${
                    donation.neighbourStatus === 'on_the_way'
                      ? 'bg-[#115530] text-[#fdfbf7]'
                      : 'bg-[#15693b] text-[#fdfbf7] hover:bg-[#115530]'
                  }`}
                >
                  <CheckCircle className="w-4 h-4" weight="regular" />
                  <span>
                    {donation.neighbourStatus === 'on_the_way'
                      ? `${t.neighbour.onMyWayBtn} ✓`
                      : t.neighbour.onMyWayBtn}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onPassItOn}
                  className="pr-btn h-12 px-4 rounded-[10px] border border-[#1f1b16]/15 bg-[#fdfbf7] text-[#1f1b16] text-sm font-medium hover:bg-[#efe9df] flex items-center justify-center gap-2"
                >
                  <ArrowsLeftRight className="w-4 h-4 text-[#7b7266]" weight="regular" />
                  <span>{t.neighbour.passItOnBtn}</span>
                </button>
              </div>
            )}

            <p className="text-xs text-[#5e554a] flex items-center justify-center gap-2 pt-3 border-t border-[#1f1b16]/10">
              <ShieldCheck className="w-4 h-4 text-[#7b7266] shrink-0" weight="regular" />
              <span>{t.neighbour.privacyFooter}</span>
            </p>
          </div>

          {/* Basic Phone SMS View */}
          <div className="md:col-span-5 rounded-2xl border border-[#1f1b16]/10 bg-[#1c1a18] text-[#efe9de] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium flex items-center gap-2 text-[#4cc38a]">
                <DeviceMobile className="w-4 h-4" weight="regular" />
                {t.neighbour.smsPreviewTitle}
              </span>
              <span className="text-xs font-mono text-[#aaa398]">{t.neighbour.smsHint}</span>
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
                onClick={() => onSendSmsReply('1')}
                className="pr-btn h-11 px-3 rounded-[10px] bg-[#15693b] text-[#fdfbf7] text-xs font-mono font-medium hover:bg-[#115530]"
              >
                Reply &ldquo;1&rdquo;
              </button>
              <button
                type="button"
                onClick={() => onSendSmsReply('2')}
                className="pr-btn h-11 px-3 rounded-[10px] bg-[#262421] border border-[#efe9de]/15 text-[#efe9de] text-xs font-mono font-medium hover:bg-[#322f2b]"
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
