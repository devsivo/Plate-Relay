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
      card: string;
      pill: string;
      track: string;
      bar: string;
      pct: number;
      Icon: typeof ShieldCheck;
    }
  > = {
    GREEN: {
      card: 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm shadow-emerald-900/15',
      pill: 'bg-white/20 text-white border border-white/30',
      track: 'bg-black/20',
      bar: 'bg-amber-300',
      pct: Math.min(100, Math.max(45, Math.round((minutesRemaining / 180) * 100))),
      Icon: ShieldCheck,
    },
    AMBER: {
      card: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm shadow-amber-900/15',
      pill: 'bg-white/25 text-white border border-white/35',
      track: 'bg-black/20',
      bar: 'bg-white',
      pct: Math.min(44, Math.max(12, Math.round((minutesRemaining / 180) * 100))),
      Icon: Warning,
    },
    RED: {
      card: 'bg-gradient-to-r from-rose-600 to-red-600 text-white shadow-sm shadow-rose-900/15',
      pill: 'bg-white/20 text-white border border-white/30',
      track: 'bg-black/20',
      bar: 'bg-white',
      pct: 100,
      Icon: Prohibit,
    },
  };

  const s = styles[clockState];
  const Icon = s.Icon;

  return (
    <div
      className={`rounded-2xl ${s.card} ${compact ? 'px-4 py-3' : 'p-4'}`}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide font-mono shrink-0 ${s.pill}`}
          >
            <Icon className="w-3.5 h-3.5" weight="bold" />
            {clockState}
          </span>
          <p className="text-sm font-extrabold truncate">
            {clockState === 'RED' ? 'Do not share or hand out' : `${okLabel} ${safeUntilLabel}`}
          </p>
        </div>

        <span className="inline-flex items-center gap-1 font-mono text-xs font-bold shrink-0 bg-black/15 px-2.5 py-1 rounded-full">
          <Clock className="w-3.5 h-3.5" weight="bold" />
          {clockState === 'RED' ? '0m left' : `${minutesRemaining}m left`}
        </span>
      </div>

      {!compact && (
        <div className={`mt-3 h-2 w-full rounded-full ${s.track} overflow-hidden`}>
          <div
            className={`h-full rounded-full transition-all duration-300 ${s.bar}`}
            style={{ width: `${s.pct}%` }}
          />
        </div>
      )}
    </div>
  );
};
