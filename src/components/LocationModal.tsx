import React, { useState } from 'react';
import {
  Crosshair,
  MapPin,
  X,
  CircleNotch,
  CheckCircle,
} from '@phosphor-icons/react';
import { COLOMBO_HUB_AREAS, type ResolvedLocation } from '../logic/location';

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
  const [customArea, setCustomArea] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customArea.trim()) return;
    onSelectManual(customArea.trim());
    setCustomArea('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#141816]/45 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-modal-title"
    >
      <div className="w-full sm:max-w-md bg-white rounded-t-[24px] sm:rounded-[20px] border border-black/15 p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="location-modal-title" className="text-[19px] font-semibold text-[#141816]">
              Your neighbourhood
            </h2>
            <p className="text-[13px] text-[#4b5550] mt-1">
              Used only to match nearby hubs and pickup legs. Never shared publicly.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close location dialog"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-[#4b5550] hover:bg-[#f4f4f1] hover:text-[#141816]"
          >
            <X className="w-5 h-5" weight="bold" />
          </button>
        </div>

        <button
          type="button"
          onClick={onAutoDetect}
          disabled={detecting}
          className="pr-btn w-full min-h-[48px] px-4 rounded-xl bg-[#0f7d45] text-white text-[14px] font-semibold hover:bg-[#0c6638] disabled:opacity-70 flex items-center justify-center gap-2"
        >
          {detecting ? (
            <>
              <CircleNotch className="w-4 h-4 animate-spin" weight="bold" />
              <span>Detecting your location…</span>
            </>
          ) : (
            <>
              <Crosshair className="w-4 h-4" weight="bold" />
              <span>Use my current location</span>
            </>
          )}
        </button>

        {errorMessage && (
          <div className="rounded-xl border border-[#fde68a] bg-[#fffbeb] p-3.5 text-[13px] text-[#78350f]">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-2">
          <label htmlFor="manual-location-input" className="block text-[13px] font-semibold text-[#141816]">
            Or enter your area or street
          </label>
          <div className="flex gap-2">
            <input
              id="manual-location-input"
              type="text"
              value={customArea}
              onChange={(e) => setCustomArea(e.target.value)}
              placeholder="e.g. Wellawatte, Nugegoda, Colombo 05"
              className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-black/15 text-[14px] text-[#141816] bg-[#f4f4f1]"
            />
            <button
              type="submit"
              disabled={!customArea.trim()}
              className="pr-btn min-h-[44px] px-4 rounded-xl bg-[#141816] text-white text-[13px] font-semibold hover:bg-[#2a302d] disabled:bg-black/10 disabled:text-[#4b5550]"
            >
              Set
            </button>
          </div>
        </form>

        <div className="space-y-2">
          <p className="text-[13px] font-medium text-[#4b5550]">Quick select (Colombo)</p>
          <div className="flex flex-wrap gap-2">
            {COLOMBO_HUB_AREAS.map((opt) => {
              const active = currentLocation.areaLabel === opt.area;
              return (
                <button
                  key={opt.area}
                  type="button"
                  onClick={() => onSelectManual(opt.area)}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-full text-[13px] font-medium border transition-colors ${
                    active
                      ? 'bg-[#e6f4ec] border-[#0f7d45]/40 text-[#0f7d45] font-semibold'
                      : 'bg-white border-black/15 text-[#141816] hover:bg-[#f4f4f1]'
                  }`}
                >
                  {active ? (
                    <CheckCircle className="w-3.5 h-3.5 text-[#0f7d45]" weight="fill" />
                  ) : (
                    <MapPin className="w-3.5 h-3.5 text-[#4b5550]" weight="bold" />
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
