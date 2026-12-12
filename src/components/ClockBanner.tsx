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
  const { translate, copy } = useLanguageCopy();

  const statusLabels: Record<ClockState, string> = {
    GREEN: translate('SAFE'),
    AMBER: translate('CAUTION'),
    RED: translate('UNSAFE'),
  };

  const formatRemainingTime = (totalMinutes: number) => {
    const minutes = Math.max(0, Math.floor(totalMinutes));
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    if (hours === 0) return `${remainingMinutes}${translate('min')}`;
    if (remainingMinutes === 0) return `${hours}${translate('h')}`;
    return `${hours}${translate('h')} ${remainingMinutes}${translate('min')}`;
  };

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

  // Treat unexpected runtime values as unsafe rather than crashing the screen.
  const resolvedClockState: ClockState =
    clockState === 'GREEN' || clockState === 'AMBER' || clockState === 'RED'
      ? clockState
      : 'RED';
  const s = styles[resolvedClockState];
  const Icon = s.Icon;
  const statusLabel = statusLabels[resolvedClockState];
  const remainingTimeLabel =
    resolvedClockState === 'RED' ? 'Expired' : `${formatRemainingTime(minutesRemaining)} left`;

  return (
    <div
      className={`@container rounded-2xl ${s.card} ${compact ? 'px-5 py-3' : 'p-5'}`}
      role="region"
      aria-label={`Food safety status: ${statusLabel}, ${
        resolvedClockState === 'RED'
          ? 'expired, do not share or hand out'
          : `${formatRemainingTime(minutesRemaining)} remaining until ${safeUntilLabel}`
      }`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium font-mono shrink-0 ${s.tag}`}
        >
          <Icon className="w-4 h-4" weight="regular" />
          {statusLabel}
        </span>

        <p className="order-last w-full min-w-0 wrap-break-word text-sm font-medium @sm:order-none @sm:w-auto @sm:flex-1">
          {resolvedClockState === 'RED' ? copy.widgets.expiredDoNotShare : (
            <>{okLabel} <span className="whitespace-nowrap">{safeUntilLabel}</span></>
          )}
        </p>

        <span className="ml-auto inline-flex items-center gap-1.5 font-mono tabular-nums text-xs font-medium shrink-0 bg-black/15 px-2.5 py-1 rounded-md">
          <Clock className="w-4 h-4" weight="regular" />
          {remainingTimeLabel}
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
