import React from 'react';
import { CheckCircle, Info, WarningCircle, X } from '@phosphor-icons/react';
import { useLanguageCopy } from '../logic/languageContext';

export type IslandToastVariant = 'success' | 'info' | 'warning' | 'error';
interface IslandToastProps { message: string; title?: string; variant?: IslandToastVariant; onDismiss: () => void; }
const VARIANT_STYLES: Record<IslandToastVariant, { icon: React.ReactNode; accent: string }> = {
  success: { icon: <CheckCircle weight="fill" className="h-5 w-5" />, accent: 'text-[#65d6a0]' },
  info: { icon: <Info weight="fill" className="h-5 w-5" />, accent: 'text-[#f5cf78]' },
  warning: { icon: <WarningCircle weight="fill" className="h-5 w-5" />, accent: 'text-[#f5bd65]' },
  error: { icon: <WarningCircle weight="fill" className="h-5 w-5" />, accent: 'text-[#ff9292]' },
};
export const IslandToast: React.FC<IslandToastProps> = ({ message, title = 'Plate Relay', variant = 'info', onDismiss }) => {
  const { translate } = useLanguageCopy();
  if (!message) return null;
  const style = VARIANT_STYLES[variant];
  return (
    <div className="pr-island-toast fixed left-1/2 top-[max(12px,env(safe-area-inset-top))] z-[80] w-[min(calc(100vw-24px),440px)] -translate-x-1/2 no-print" role="status" aria-live="polite" aria-atomic="true">
      <div className="pr-island-toast-card flex items-center gap-3 rounded-[24px] border border-white/10 bg-[#171b18]/95 px-4 py-3 text-[#f8f5ed] shadow-[0_18px_55px_-18px_rgba(0,0,0,.65)] backdrop-blur-2xl">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/[0.07] ${style.accent}`}>{style.icon}</span>
        <span className="min-w-0 flex-1"><span className="block text-[11px] font-semibold uppercase tracking-[.13em] text-white/45">{translate(title)}</span><span className="mt-0.5 block text-sm font-medium leading-snug text-white/95">{translate(message)}</span></span>
        <button type="button" onClick={onDismiss} aria-label={translate("Dismiss notification")} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/55 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#65d6a0]"><X weight="bold" className="h-4 w-4" /></button>
      </div>
    </div>
  );
};
