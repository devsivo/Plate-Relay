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
      card: 'bg-[#0f7d45] text-white border border-[#0c6638]',
      pill: 'bg-white/15 text-white border border-white/25',
      track: 'bg-black/20',
      bar: 'bg-white',
      pct: Math.min(100, Math.max(45, Math.round((minutesRemaining / 180) * 100))),
      Icon: ShieldCheck,
    },
    AMBER: {
      card: 'bg-[#b45309] text-white border border-[#92400e]',
      pill: 'bg-white/15 text-white border border-white/25',
      track: 'bg-black/20',
      bar: 'bg-[#fef3c7]',
      pct: Math.min(44, Math.max(12, Math.round((minutesRemaining / 180) * 100))),
      Icon: Warning,
    },
    RED: {
      card: 'bg-[#b91c1c] text-white border border-[#991b1b]',
      pill: 'bg-white/15 text-white border border-white/25',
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
      className={`rounded-[20px] ${s.card} ${compact ? 'px-5 py-3.5' : 'p-5'}`}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold tracking-tight font-mono shrink-0 ${s.pill}`}
          >
            <Icon className="w-3.5 h-3.5" weight="bold" />
            {clockState}
          </span>
          <p className="text-[15px] font-semibold truncate">
            {clockState === 'RED' ? 'Do not share or hand out' : `${okLabel} ${safeUntilLabel}`}
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-xs font-semibold shrink-0 bg-black/15 px-2.5 py-1 rounded-full">
          <Clock className="w-3.5 h-3.5" weight="bold" />
          {clockState === 'RED' ? '0m left' : `${minutesRemaining}m left`}
        </span>
      </div>

      {!compact && (
        <div className={`mt-3.5 h-1.5 w-full rounded-full ${s.track} overflow-hidden`}>
          <div
            className={`h-full rounded-full transition-all duration-300 ${s.bar}`}
            style={{ width: `${s.pct}%` }}
          />
        </div>
      )}
    </div>
  );
};
