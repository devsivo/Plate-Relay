import React from 'react';
import { Trophy, Flame, Sparkle, X, Medal, Gift } from '@phosphor-icons/react';
import type { CelebrationEvent } from '../types';
import { useLanguageCopy } from '../logic/languageContext';

interface CelebrationToastProps {
  event: CelebrationEvent | null;
  onDismiss: () => void;
}

const CONFETTI_PARTICLES = [
  { tx: '-56px', ty: '-44px', rot: '110deg', color: '#4cc38a' },
  { tx: '-28px', ty: '-58px', rot: '-85deg', color: '#fbbf24' },
  { tx: '10px', ty: '-64px', rot: '160deg', color: '#34d399' },
  { tx: '48px', ty: '-48px', rot: '-120deg', color: '#f59e0b' },
  { tx: '64px', ty: '-22px', rot: '75deg', color: '#a7f3d0' },
  { tx: '-62px', ty: '-18px', rot: '-140deg', color: '#fde68a' },
  { tx: '32px', ty: '-52px', rot: '200deg', color: '#15693b' },
  { tx: '-14px', ty: '-48px', rot: '95deg', color: '#fbbf24' },
];

export const CelebrationToast: React.FC<CelebrationToastProps> = ({
  event,
  onDismiss,
}) => {
  const { copy, translate } = useLanguageCopy();
  if (!event) return null;

  return (
    <div key={event.id} className="pr-island-toast fixed left-1/2 top-[max(12px,env(safe-area-inset-top))] z-[81] w-[min(calc(100vw-24px),440px)] -translate-x-1/2 no-print" role="status" aria-live="polite">
      <div className="pr-island-toast-card pr-pop-bounce pointer-events-auto relative w-full rounded-[24px] border border-[#4cc38a]/35 bg-[#171b18]/95 p-4 text-[#efe9de] shadow-[0_18px_55px_-18px_rgba(0,0,0,.65)] backdrop-blur-2xl">
        {/* Confetti burst from icon origin */}
        <div className="absolute left-8 top-6 pointer-events-none" aria-hidden="true">
          {CONFETTI_PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className="pr-confetti-dot absolute w-2 h-2 rounded-sm"
              style={
                {
                  backgroundColor: p.color,
                  '--tx': p.tx,
                  '--ty': p.ty,
                  '--rot': p.rot,
                } as React.CSSProperties
              }
            />
          ))}
        </div>

        <div className="flex items-start gap-3">
          <div className="pr-badge-pulse w-11 h-11 rounded-xl bg-[#15693b] text-[#fde68a] flex items-center justify-center shrink-0">
            {event.unlockedReward ? (
              <Trophy className="w-6 h-6" weight="fill" aria-hidden="true" />
            ) : (
              <Sparkle className="w-6 h-6" weight="fill" aria-hidden="true" />
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-[#fdfbf7] truncate">{translate(event.title)}</p>
              <button
                type="button"
                onClick={onDismiss}
                aria-label={translate("Close reward notification")}
                className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-[#aaa398] hover:text-[#fdfbf7]"
              >
                <X className="w-3.5 h-3.5" weight="bold" />
              </button>
            </div>

            <p className="text-xs text-[#aaa398]">{translate(event.subtitle)}</p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {event.pointsEarned > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#15693b] text-[#fdfbf7] text-xs font-mono font-semibold">
                  +{event.pointsEarned} {copy.header.pts}
                </span>
              )}
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#262421] border border-[#efe9de]/15 text-[#fde68a] text-xs font-mono font-medium">
                <Flame className="w-3.5 h-3.5 text-[#f59e0b]" weight="fill" aria-hidden="true" />
                {event.streakDays}{copy.header.dayShort}
              </span>
            </div>

            {(event.unlockedBadge || event.unlockedGift || event.unlockedReward) && (
              <div className="space-y-1 pt-1">
                {event.unlockedBadge && (
                  <p className="text-xs font-medium text-[#fde68a] flex items-center gap-1.5">
                    <Medal className="w-3.5 h-3.5 shrink-0" weight="fill" aria-hidden="true" />
                    <span>{copy.widgets.badgeUnlockedLabel} {translate(event.unlockedBadge)}</span>
                  </p>
                )}
                {event.unlockedGift && (
                  <p className="text-xs font-medium text-[#4cc38a] flex items-center gap-1.5">
                    <Gift className="w-3.5 h-3.5 shrink-0" weight="fill" aria-hidden="true" />
                    <span>{copy.widgets.streakGiftLabel} {translate(event.unlockedGift)}</span>
                  </p>
                )}
                {event.unlockedReward && (
                  <p className="text-[11px] text-[#aaa398]">
                    {translate(event.unlockedReward)}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
