import React from 'react';
import { Clock, ShieldCheck, Warning, Prohibit } from '@phosphor-icons/react';
import type { ClockState } from '../types';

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
  const styles: Record<
    ClockState,
    {
      bg: string;
      border: string;
      text: string;
      pill: string;
      bar: string;
      pct: number;
      Icon: typeof ShieldCheck;
    }
  > = {
    GREEN: {
      bg: 'bg-emerald-50/90',
      border: 'border-emerald-200',
      text: 'text-emerald-950',
      pill: 'bg-emerald-700 text-white',
      bar: 'bg-emerald-600',
      pct: Math.min(100, Math.max(45, Math.round((minutesRemaining / 180) * 100))),
      Icon: ShieldCheck,
    },
    AMBER: {
      bg: 'bg-amber-50/90',
      border: 'border-amber-200',
      text: 'text-amber-950',
      pill: 'bg-amber-600 text-white',
      bar: 'bg-amber-500',
      pct: Math.min(44, Math.max(12, Math.round((minutesRemaining / 180) * 100))),
      Icon: Warning,
    },
    RED: {
      bg: 'bg-rose-50',
      border: 'border-rose-200',
      text: 'text-rose-950',
      pill: 'bg-rose-700 text-white',
      bar: 'bg-rose-600',
      pct: 100,
      Icon: Prohibit,
    },
  };

  const s = styles[clockState];
  const Icon = s.Icon;

  return (
    <div
      className={`rounded-2xl border ${s.border} ${s.bg} ${s.text} ${
        compact ? 'px-4 py-3' : 'p-4'
      }`}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold tracking-wide font-mono shrink-0 ${s.pill}`}>
            <Icon className="w-3.5 h-3.5" weight="bold" />
            {clockState}
          </span>
          <p className="text-sm font-bold truncate">
            {clockState === 'RED' ? 'Do not share' : `${okLabel} ${safeUntilLabel}`}
          </p>
        </div>

        <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold shrink-0 opacity-85">
          <Clock className="w-3.5 h-3.5" weight="bold" />
          {clockState === 'RED' ? '0m left' : `${minutesRemaining}m left`}
        </span>
      </div>

      {!compact && (
        <div className="mt-3 h-1.5 w-full rounded-full bg-white border border-black/5 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${s.bar}`}
            style={{ width: `${s.pct}%` }}
          />
        </div>
      )}
    </div>
  );
};
