import React, { useEffect, useRef, useState } from 'react';
import {
  Crosshair,
  MapPin,
  X,
  CircleNotch,
  CheckCircle,
} from '@phosphor-icons/react';
import { COLOMBO_HUB_AREAS, type ResolvedLocation } from '../logic/location';
import { useLanguageCopy } from '../logic/languageContext';

interface LocationModalProps {
  isOpen: boolean;
  currentLocation: ResolvedLocation;
  detecting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onAutoDetect: () => void;
  onSelectManual: (input: string) => void;
}

export const LocationModal: React.FC<LocationModalProps> = ({
  isOpen,
  currentLocation,
  detecting,
  errorMessage,
  onClose,
  onAutoDetect,
  onSelectManual,
}) => {
  const { copy } = useLanguageCopy();
  const [customArea, setCustomArea] = useState('');
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const timer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 10);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customArea.trim()) return;
    onSelectManual(customArea.trim());
    setCustomArea('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1f1b16]/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-modal-title"
      aria-describedby="location-modal-desc"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="pr-modal-enter w-full sm:max-w-md bg-[#fdfbf7] rounded-t-2xl sm:rounded-2xl border border-[#1f1b16]/15 p-6 space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="location-modal-title" className="text-lg font-medium text-[#1f1b16]">
              {copy.modals.locationTitle}
            </h2>
            <p id="location-modal-desc" className="text-xs text-[#5e554a] mt-1">
              {copy.modals.locationDesc}
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label={copy.modals.close}
            className="h-11 w-11 inline-flex items-center justify-center rounded-[10px] text-[#5e554a] hover:bg-[#efe9df] hover:text-[#1f1b16] transition-colors"
          >
            <X className="w-4 h-4" weight="regular" />
          </button>
        </div>

        <button
          type="button"
          onClick={onAutoDetect}
          disabled={detecting}
          className="pr-btn w-full h-12 px-4 rounded-[10px] bg-[#15693b] text-[#fdfbf7] text-sm font-medium hover:bg-[#115530] disabled:opacity-70 flex items-center justify-center gap-2"
        >
          {detecting ? (
            <>
              <CircleNotch className="w-4 h-4 animate-spin" weight="regular" aria-hidden="true" />
              <span>{copy.modals.detectingLoc}</span>
            </>
          ) : (
            <>
              <Crosshair className="w-4 h-4" weight="regular" aria-hidden="true" />
              <span>{copy.modals.useCurrentLoc}</span>
            </>
          )}
        </button>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-lg border border-[#b45309]/25 bg-[#fffbeb] p-3 text-xs text-[#78350f]"
          >
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-2">
          <label htmlFor="manual-location-input" className="block text-xs font-medium text-[#5e554a]">
            {copy.modals.orTypeArea}
          </label>
          <div className="flex gap-2">
            <input
              id="manual-location-input"
              type="text"
              value={customArea}
              onChange={(e) => setCustomArea(e.target.value)}
              placeholder={copy.modals.areaPlaceholder}
              className="flex-1 h-11 px-3 rounded-[10px] border border-[#1f1b16]/15 text-sm text-[#1f1b16] bg-[#efe9df]"
            />
            <button
              type="submit"
              disabled={!customArea.trim()}
              className="pr-btn h-11 px-4 rounded-[10px] bg-[#1f1b16] text-[#fdfbf7] text-sm font-medium hover:bg-[#342e27] disabled:bg-[#efe9df] disabled:text-[#5c5347]"
            >
              {copy.modals.setBtn}
            </button>
          </div>
        </form>

        <div className="space-y-2">
          <p className="text-xs font-medium text-[#5e554a]" id="quick-select-label">
            {copy.modals.quickSelect}
          </p>
          <div className="flex flex-wrap gap-2" role="group" aria-labelledby="quick-select-label">
            {COLOMBO_HUB_AREAS.map((opt) => {
              const active = currentLocation.areaLabel === opt.area;
              return (
                <button
                  key={opt.area}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectManual(opt.area)}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-[#15693b]/10 border-[#15693b]/30 text-[#15693b]'
                      : 'bg-[#fdfbf7] border-[#1f1b16]/15 text-[#1f1b16] hover:bg-[#efe9df]'
                  }`}
                >
                  {active ? (
                    <CheckCircle className="w-4 h-4 text-[#15693b]" weight="regular" aria-hidden="true" />
                  ) : (
                    <MapPin className="w-4 h-4 text-[#5c5347]" weight="regular" aria-hidden="true" />
                  )}
                  <span>{opt.area}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
