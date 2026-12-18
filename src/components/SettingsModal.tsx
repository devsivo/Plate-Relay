import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Monitor,
  Sun,
  Moon,
  TextAa,
  CircleHalf,
  WifiSlash,
  Translate,
  MapPin,
  WarningCircle,
} from '@phosphor-icons/react';
import type { Language } from '../types';
import { useLanguageCopy } from '../logic/languageContext';

export type ThemeMode = 'system' | 'light' | 'dark';

interface SettingsModalProps {
  isOpen: boolean;
  language: Language;
  themeMode: ThemeMode;
  resolvedDark: boolean;
  largeText: boolean;
  highContrast: boolean;
  lowDataMode: boolean;
  activeDeliveryCount: number;
  onCancelAllDeliveries: () => void;
  onClose: () => void;
  onOpenLocation: () => void;
  onChangeLanguage: (lang: Language) => void;
  onChangeTheme: (mode: ThemeMode) => void;
  onToggleLargeText: () => void;
  onToggleHighContrast: () => void;
  onToggleLowData: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  language,
  themeMode,
  resolvedDark,
  largeText,
  highContrast,
  lowDataMode,
  activeDeliveryCount,
  onCancelAllDeliveries,
  onClose,
  onOpenLocation,
  onChangeLanguage,
  onChangeTheme,
  onToggleLargeText,
  onToggleHighContrast,
  onToggleLowData,
}) => {
  const { copy, translate } = useLanguageCopy();
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const onCloseRef = useRef(onClose);
  const [confirmCancelAll, setConfirmCancelAll] = useState(false);

  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.activeElement as HTMLElement | null;
    const timer = window.setTimeout(() => closeRef.current?.focus(), 10);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', onKey);
      prev?.focus();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) setConfirmCancelAll(false);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="pr-settings-overlay fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="pr-settings-panel pr-modal-enter box-border w-full min-w-0 sm:max-w-md max-h-[88dvh] overflow-hidden rounded-t-[24px] sm:rounded-[24px] p-4 sm:p-5 space-y-3">
        <div className="pr-settings-header flex items-center justify-between">
          <div>
            <h2 id="settings-modal-title" className="text-xl font-extrabold tracking-tight text-[#174b31]">
              {copy.modals.settingsTitle}
            </h2>
            <p className="text-sm text-[#718071] mt-1">
              {copy.modals.settingsSub}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={copy.modals.close}
            className="pr-settings-close h-11 w-11 inline-flex items-center justify-center rounded-full text-[#536657]"
          >
            <X className="w-4 h-4" weight="regular" />
          </button>
        </div>

        <div className="pr-settings-content max-h-[calc(88dvh-88px)] overflow-y-auto overscroll-contain pr-1 space-y-3">
        {/* Location */}
        <div className="pr-settings-section space-y-1.5">
          <span className="text-xs font-medium text-[#5e554a] flex items-center gap-1.5">
            <MapPin className="w-4 h-4" weight="regular" aria-hidden="true" />
            <span>{translate('Location')}</span>
          </span>
          <button
            type="button"
            onClick={onOpenLocation}
            className="pr-settings-toggle w-full min-h-12 px-4 py-3 rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] text-[#1f1b16] flex items-center justify-between gap-3 text-sm font-semibold hover:border-[#15693b]/35 hover:bg-[#15693b]/5 transition-colors"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <MapPin className="w-4 h-4 shrink-0 text-[#15693b]" weight="fill" aria-hidden="true" />
              <span>{translate('Change location')}</span>
            </span>
            <span className="text-xs font-medium text-[#15693b]">{translate('Update')}</span>
          </button>
        </div>

        {/* Language */}
        <div className="pr-settings-section space-y-2">
          <span className="text-xs font-medium text-[#5e554a] flex items-center gap-1.5">
            <Translate className="w-4 h-4" weight="regular" aria-hidden="true" />
            <span>{copy.modals.languageLabel}</span>
          </span>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label={translate("Language")}>
            {(
              [
                { id: 'en', label: 'English' },
                { id: 'si', label: 'සිංහල' },
                { id: 'ta', label: 'தமிழ்' },
              ] as const
            ).map((l) => (
              <button
                key={l.id}
                type="button"
                aria-pressed={language === l.id}
                onClick={() => onChangeLanguage(l.id)}
                className={`pr-settings-choice h-11 rounded-xl text-xs font-bold border transition-colors ${
                  language === l.id
                    ? 'bg-[#1f1b16] text-[#fdfbf7] border-[#1f1b16]'
                    : 'bg-[#efe9df] text-[#1f1b16] border-transparent hover:border-[#1f1b16]/15'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        {/* Theme */}
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-[#5e554a]">
            {copy.modals.themeLabel} ({themeMode === 'system' ? `${copy.modals.themeAuto} · ${resolvedDark ? copy.modals.themeDark : copy.modals.themeLight}` : themeMode === 'dark' ? copy.modals.themeDark : copy.modals.themeLight})
          </span>
          <div className="grid min-w-0 grid-cols-1 min-[440px]:grid-cols-3 gap-2" role="group" aria-label={copy.modals.themeLabel}>
            {(
              [
                { id: 'system', label: copy.modals.themeAuto, Icon: Monitor },
                { id: 'light', label: copy.modals.themeLight, Icon: Sun },
                { id: 'dark', label: copy.modals.themeDark, Icon: Moon },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                aria-pressed={themeMode === id}
                onClick={() => onChangeTheme(id)}
                className={`pr-settings-theme-choice min-h-11 py-2 rounded-[10px] text-xs font-medium border inline-flex items-center justify-center gap-1.5 transition-colors ${
                  themeMode === id
                    ? 'bg-[#1f1b16] text-[#fdfbf7] border-[#1f1b16]'
                    : 'bg-[#efe9df] text-[#1f1b16] border-transparent hover:border-[#1f1b16]/15'
                }`}
              >
                <Icon className="w-4 h-4" weight="regular" aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Delivery reset */}
        <div className="pr-settings-section space-y-2 border-t border-[#e8dfcf] pt-3">
          <span className="text-xs font-medium text-[#8b4b36] flex items-center gap-1.5">
            <WarningCircle className="w-4 h-4" weight="regular" aria-hidden="true" />
            <span>{translate('Delivery controls')}</span>
          </span>
          <p className="text-xs leading-relaxed text-[#718071]">
            {translate('Cancel every in-progress delivery and return to the role selection screen. Completed and rejected records are kept.')}
          </p>
          {!confirmCancelAll ? (
            <button
              type="button"
              disabled={activeDeliveryCount === 0}
              onClick={() => setConfirmCancelAll(true)}
              className="w-full min-h-12 rounded-xl border border-[#c86b52]/35 bg-[#fff4ef] px-4 py-3 text-sm font-bold text-[#9b3f2d] transition-colors hover:bg-[#fde8df] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {translate('Cancel all current deliveries')} · {activeDeliveryCount}
            </button>
          ) : (
            <div className="rounded-xl border border-[#c86b52]/35 bg-[#fff4ef] p-3 space-y-3">
              <p className="text-sm font-semibold text-[#813b2c]">{translate('Are you sure? This will stop all in-progress deliveries.')}</p>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setConfirmCancelAll(false)} className="min-h-11 rounded-lg border border-[#d8c9bd] bg-white px-3 text-sm font-semibold text-[#51483f] hover:bg-[#f7f1eb]">
                  {translate('Keep deliveries')}
                </button>
                <button type="button" onClick={() => { onCancelAllDeliveries(); setConfirmCancelAll(false); }} className="min-h-11 rounded-lg bg-[#a84432] px-3 text-sm font-bold text-white hover:bg-[#8e3527]">
                  {translate('Confirm cancellation')}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Accessibility toggles */}
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-[#5e554a]">{translate('Reading & Data')}</span>
          <div className="space-y-2">
            <button
              type="button"
              role="switch"
              aria-checked={largeText}
              onClick={onToggleLargeText}
              className={`pr-settings-toggle w-full h-12 px-4 rounded-xl border flex items-center justify-between text-sm transition-colors ${
                largeText
                  ? 'border-[#15693b]/40 bg-[#15693b]/10 text-[#1f1b16] font-medium'
                  : 'border-[#1f1b16]/10 bg-[#f7f4ee] text-[#1f1b16]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <TextAa className="w-4 h-4 text-[#15693b]" weight="regular" aria-hidden="true" />
                <span>{copy.modals.biggerText}</span>
              </span>
              <span className="text-xs font-mono">{largeText ? translate('ON') : translate('OFF')}</span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={highContrast}
              onClick={onToggleHighContrast}
              className={`w-full h-12 px-4 rounded-[10px] border flex items-center justify-between text-sm transition-colors ${
                highContrast
                  ? 'border-[#15693b]/40 bg-[#15693b]/10 text-[#1f1b16] font-medium'
                  : 'border-[#1f1b16]/10 bg-[#f7f4ee] text-[#1f1b16]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <CircleHalf className="w-4 h-4 text-[#15693b]" weight="regular" aria-hidden="true" />
                <span>{copy.modals.highContrast}</span>
              </span>
              <span className="text-xs font-mono">{highContrast ? translate('ON') : translate('OFF')}</span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={lowDataMode}
              onClick={onToggleLowData}
              className={`w-full h-12 px-4 rounded-[10px] border flex items-center justify-between text-sm transition-colors ${
                lowDataMode
                  ? 'border-[#a14d0a]/40 bg-[#a14d0a]/10 text-[#1f1b16] font-medium'
                  : 'border-[#1f1b16]/10 bg-[#f7f4ee] text-[#1f1b16]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <WifiSlash className="w-4 h-4 text-[#a14d0a]" weight="regular" aria-hidden="true" />
                <span>{copy.modals.lowDataMode}</span>
              </span>
              <span className="text-xs font-mono">{lowDataMode ? translate('ON') : translate('OFF')}</span>
            </button>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};
