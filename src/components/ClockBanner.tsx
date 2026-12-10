import React from 'react';
import { Clock, ShieldCheck, Warning, Prohibit } from '@phosphor-icons/react';
import type { ClockState } from '../types';
import { useLanguageCopy } from '../logic/languageContext';

interface ClockBannerProps {
  clockState: ClockState;
  minutesRemaining: number;
  safeUntilLabel: string;
  okLabel: string;
  compact?: boolean;
}

export const ClockBanner: React.FC<ClockBannerProps> = ({
  clockState,
  minutesRemaining,
  safeUntilLabel,
  okLabel,
  compact = false,
}) => {
  const { copy } = useLanguageCopy();
  const styles: Record<
    ClockState,
    {
      card: string;
      tag: string;
      track: string;
      bar: string;
      pct: number;
      Icon: typeof ShieldCheck;
    }
  > = {
    GREEN: {
      card: 'bg-[#15693b] text-[#fdfbf7] border border-[#115530]',
      tag: 'bg-black/15 text-[#fdfbf7]',
      track: 'bg-black/20',
      bar: 'bg-[#efe9de]',
      pct: Math.min(100, Math.max(45, Math.round((minutesRemaining / 180) * 100))),
      Icon: ShieldCheck,
    },
    AMBER: {
      card: 'bg-[#a14d0a] text-[#fdfbf7] border border-[#853e08]',
      tag: 'bg-black/15 text-[#fdfbf7]',
      track: 'bg-black/20',
      bar: 'bg-[#fef3c7]',
      pct: Math.min(44, Math.max(12, Math.round((minutesRemaining / 180) * 100))),
      Icon: Warning,
    },
    RED: {
      card: 'bg-[#b91c1c] text-[#fdfbf7] border border-[#991b1b]',
      tag: 'bg-black/15 text-[#fdfbf7]',
      track: 'bg-black/20',
      bar: 'bg-[#fdfbf7]',
      pct: 100,
      Icon: Prohibit,
    },
  };

  const s = styles[clockState];
  const Icon = s.Icon;

  return (
    <div
      className={`rounded-2xl ${s.card} ${compact ? 'px-5 py-3' : 'p-5'}`}
      role="region"
      aria-label={`Safe-Until Clock: ${clockState}, ${
        clockState === 'RED'
          ? 'expired, do not share or hand out'
          : `${minutesRemaining} minutes remaining until ${safeUntilLabel}`
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium font-mono shrink-0 ${s.tag}`}
          >
            <Icon className="w-4 h-4" weight="regular" />
            {clockState}
          </span>
          <p className="text-sm font-medium truncate">
            {clockState === 'RED' ? copy.widgets.expiredDoNotShare : `${okLabel} ${safeUntilLabel}`}
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-xs font-medium shrink-0 bg-black/15 px-2.5 py-1 rounded-md">
          <Clock className="w-4 h-4" weight="regular" />
          {clockState === 'RED' ? `0${copy.widgets.minutesLeft}` : `${minutesRemaining}${copy.widgets.minutesLeft}`}
        </span>
      </div>

      {!compact && (
        <div className={`mt-3 h-1.5 w-full rounded-full ${s.track} overflow-hidden`}>
          <div
            className={`h-full rounded-full transition-[width] duration-300 ${s.bar}`}
            style={{ width: `${s.pct}%` }}
          />
        </div>
      )}
    </div>
  );
};
