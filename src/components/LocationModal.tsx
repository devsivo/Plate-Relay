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
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-modal-title"
    >
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="location-modal-title" className="text-lg font-extrabold text-slate-900">
              Your neighbourhood
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Used only to match nearby hubs and pickup legs. Never shared publicly.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close location dialog"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="w-5 h-5" weight="bold" />
          </button>
        </div>

        {/* Auto-detect GPS Button */}
        <button
          type="button"
          onClick={onAutoDetect}
          disabled={detecting}
          className="w-full py-3 px-4 rounded-xl bg-emerald-700 text-white text-sm font-bold hover:bg-emerald-800 disabled:opacity-70 flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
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
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
            {errorMessage}
          </div>
        )}

        {/* Manual Text Input */}
        <form onSubmit={handleSubmit} className="space-y-2">
          <label htmlFor="manual-location-input" className="block text-xs font-bold text-slate-800">
            Or enter your area / street
          </label>
          <div className="flex gap-2">
            <input
              id="manual-location-input"
              type="text"
              value={customArea}
              onChange={(e) => setCustomArea(e.target.value)}
              placeholder="e.g. Wellawatte, Nugegoda, Colombo 05"
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-slate-50"
            />
            <button
              type="submit"
              disabled={!customArea.trim()}
              className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-500"
            >
              Set
            </button>
          </div>
        </form>

        {/* Quick Colombo Area Chips */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-700">Quick select (Colombo)</p>
          <div className="flex flex-wrap gap-1.5">
            {COLOMBO_HUB_AREAS.map((opt) => {
              const active = currentLocation.areaLabel === opt.area;
              return (
                <button
                  key={opt.area}
                  type="button"
                  onClick={() => onSelectManual(opt.area)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-emerald-50 border-emerald-600 text-emerald-950'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {active ? (
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-700" weight="fill" />
                  ) : (
                    <MapPin className="w-3.5 h-3.5 text-slate-400" weight="bold" />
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
