import React, { useEffect, useRef } from 'react';
import {
  X,
  Monitor,
  Sun,
  Moon,
  TextAa,
  CircleHalf,
  WifiSlash,
  Translate,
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
  onClose: () => void;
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
  onClose,
  onChangeLanguage,
  onChangeTheme,
  onToggleLargeText,
  onToggleHighContrast,
  onToggleLowData,
}) => {
  const { copy } = useLanguageCopy();
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.activeElement as HTMLElement | null;
    const timer = window.setTimeout(() => closeRef.current?.focus(), 10);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', onKey);
      prev?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1f1b16]/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="pr-modal-enter w-full sm:max-w-md bg-[#fdfbf7] rounded-t-2xl sm:rounded-2xl border border-[#1f1b16]/15 p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 id="settings-modal-title" className="text-lg font-medium text-[#1f1b16]">
              {copy.modals.settingsTitle}
            </h2>
            <p className="text-xs text-[#5e554a] mt-0.5">
              {copy.modals.settingsSub}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={copy.modals.close}
            className="h-11 w-11 inline-flex items-center justify-center rounded-[10px] text-[#5e554a] hover:bg-[#efe9df] hover:text-[#1f1b16]"
          >
            <X className="w-4 h-4" weight="regular" />
          </button>
        </div>

        {/* Language */}
        <div className="space-y-2">
          <span className="text-xs font-medium text-[#5e554a] flex items-center gap-1.5">
            <Translate className="w-4 h-4" weight="regular" aria-hidden="true" />
            <span>{copy.modals.languageLabel}</span>
          </span>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Language">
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
                className={`h-11 rounded-[10px] text-xs font-medium border transition-colors ${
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
        <div className="space-y-2">
          <span className="text-xs font-medium text-[#5e554a]">
            {copy.modals.themeLabel} ({themeMode === 'system' ? `${copy.modals.themeAuto} · ${resolvedDark ? copy.modals.themeDark : copy.modals.themeLight}` : themeMode === 'dark' ? copy.modals.themeDark : copy.modals.themeLight})
          </span>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label={copy.modals.themeLabel}>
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
                className={`h-11 rounded-[10px] text-xs font-medium border inline-flex items-center justify-center gap-1.5 transition-colors ${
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

        {/* Accessibility toggles */}
        <div className="space-y-2">
          <span className="text-xs font-medium text-[#5e554a]">Reading &amp; Data</span>
          <div className="space-y-2">
            <button
              type="button"
              role="switch"
              aria-checked={largeText}
              onClick={onToggleLargeText}
              className={`w-full h-12 px-4 rounded-[10px] border flex items-center justify-between text-sm transition-colors ${
                largeText
                  ? 'border-[#15693b]/40 bg-[#15693b]/10 text-[#1f1b16] font-medium'
                  : 'border-[#1f1b16]/10 bg-[#f7f4ee] text-[#1f1b16]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <TextAa className="w-4 h-4 text-[#15693b]" weight="regular" aria-hidden="true" />
                <span>{copy.modals.biggerText}</span>
              </span>
              <span className="text-xs font-mono">{largeText ? 'ON' : 'OFF'}</span>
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
              <span className="text-xs font-mono">{highContrast ? 'ON' : 'OFF'}</span>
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
              <span className="text-xs font-mono">{lowDataMode ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
