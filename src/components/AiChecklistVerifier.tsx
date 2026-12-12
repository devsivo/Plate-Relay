import React, { useRef, useState } from 'react';
import {
  Camera,
  CircleNotch,
  Sparkle,
  WarningOctagon,
  Warning,
  CheckCircle,
} from '@phosphor-icons/react';
import type { FoodQualityAnalysis, RelayDonation } from '../types';
import {
  analyzeFoodPhotoQuality,
  compressImageToDataUrl,
} from '../logic/foodQualityAi';
import { useLanguageCopy } from '../logic/languageContext';

interface AiChecklistVerifierProps {
  roleLabel: 'Volunteer pickup AI check' | 'Hub arrival AI check';
  donation: RelayDonation;
  photoDataUrl?: string;
  analysis?: FoodQualityAnalysis;
  disabled?: boolean;
  required?: boolean;
  onVerified: (result: {
    photoDataUrl: string;
    analysis: FoodQualityAnalysis;
    sealedOk: boolean;
    looksOk: boolean;
    withinClockOk: boolean;
  }) => void;
}

export const AiChecklistVerifier: React.FC<AiChecklistVerifierProps> = ({
  roleLabel,
  donation,
  photoDataUrl,
  analysis,
  disabled = false,
  required = true,
  onVerified,
}) => {
  const { copy, translate, language } = useLanguageCopy();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [statusMsg, setStatusMsg] = useState('Running AI quality check…');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const runCheck = async (imgDataUrl: string) => {
    setAnalyzing(true);
    setStatusMsg('Checking food photo with Vision AI (0 MB download)…');
    setErrorMsg(null);
    try {
      const result = await analyzeFoodPhotoQuality({
        photoDataUrl: imgDataUrl,
        donorSource: donation.donorSource,
        minutesSinceCooked: Math.max(
          0,
          Math.round((Date.now() - donation.cookedAtMs) / 60000)
        ),
        keptTempControlled: donation.keptTempControlled,
        containerSealedConfirmed: false,
        language,
        onStatus: (msg) => setStatusMsg(msg),
      });

      const isSafeVisual =
        result.isFood &&
        result.qualityGrade !== 'Unsafe / Blocked' &&
        result.visualChecks.spoilageRisk === 'low';

      const sealedOk =
        result.isFood &&
        result.qualityGrade !== 'Unsafe / Blocked' &&
        result.containerSealedLikely;

      const withinClockOk = donation.clockState !== 'RED' && donation.minutesRemaining > 0;

      onVerified({
        photoDataUrl: imgDataUrl,
        analysis: result,
        sealedOk,
        looksOk: isSafeVisual,
        withinClockOk,
      });
    } catch (err) {
      console.error('Checklist AI verification failed:', err);
      setErrorMsg(
        err instanceof Error ? `AI check failed: ${err.message}` : translate('AI check failed')
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const compressed = await compressImageToDataUrl(file);
      await runCheck(compressed);
    } catch {
      setErrorMsg(translate('Could not read that image. Please choose a JPG or PNG.'));
    } finally {
      e.target.value = '';
    }
  };

  const aiPassed = Boolean(
    photoDataUrl &&
      analysis &&
      analysis.isFood &&
      analysis.qualityGrade !== 'Unsafe / Blocked'
  );

  return (
    <div className="pr-card pr-card-reveal rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#1f1b16] flex items-center gap-1.5">
          <Sparkle className="w-3.5 h-3.5 text-[#15693b]" weight="fill" aria-hidden="true" />
          <span>{translate(roleLabel)}</span>
          {aiPassed ? (
            <span className="px-2 py-0.5 rounded-full bg-[#15693b]/15 text-[#15693b] text-[10px] font-medium">
              {copy.widgets.verifiedBadge}
            </span>
          ) : analysis ? (
            <span className="px-2 py-0.5 rounded-full bg-[#dc2626]/15 text-[#7f1d1d] text-[10px] font-medium">
              {copy.widgets.rescanBadge}
            </span>
          ) : required ? (
            <span className="px-2 py-0.5 rounded-full bg-[#b45309]/15 text-[#78350f] text-[10px] font-medium">
              {copy.donorExtra.aiRequiredBadge}
            </span>
          ) : null}
        </span>

        <div className="flex items-center gap-1.5">
          {donation.photoDataUrl && !photoDataUrl && !disabled && (
            <button
              type="button"
              disabled={analyzing}
              onClick={() => donation.photoDataUrl && void runCheck(donation.photoDataUrl)}
              className="h-9 px-2.5 rounded-lg border border-[#15693b]/25 bg-[#15693b]/10 text-xs font-medium text-[#15693b] hover:bg-[#15693b]/15 disabled:opacity-50"
            >
              {copy.donorExtra.aiResultOk.split(' ')[0]}
            </button>
          )}
          <button
            type="button"
            disabled={disabled || analyzing}
            onClick={() => inputRef.current?.click()}
            className="h-9 px-3 rounded-lg border border-[#1f1b16]/15 bg-[#fdfbf7] text-xs font-medium text-[#1f1b16] hover:bg-[#efe9df] inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Camera className="w-3.5 h-3.5 text-[#5c5347]" weight="regular" aria-hidden="true" />
            <span>{photoDataUrl ? copy.widgets.rescanBadge : copy.widgets.takeVerifyPhoto}</span>
          </button>
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        aria-label={translate(roleLabel)}
        onChange={(e) => void handleFileChange(e)}
        className="hidden"
      />

      {analyzing && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-lg border border-[#15693b]/20 bg-[#15693b]/5 p-3 flex items-center gap-2 text-xs text-[#15693b]"
        >
          <CircleNotch className="w-4 h-4 animate-spin shrink-0" weight="regular" aria-hidden="true" />
          <span>{translate(statusMsg)}</span>
        </div>
      )}

      {errorMsg && (
        <p role="alert" className="text-xs text-[#dc2626]">
          {translate(errorMsg)}
        </p>
      )}

      {!analyzing && analysis && (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-lg border p-3 text-xs space-y-1.5 ${
            analysis.qualityGrade === 'Unsafe / Blocked'
              ? 'bg-[#fef2f2] border-[#dc2626]/25 text-[#7f1d1d]'
              : analysis.qualityGrade === 'Needs Check'
              ? 'bg-[#fffbeb] border-[#b45309]/25 text-[#78350f]'
              : 'bg-[#fdfbf7] border-[#15693b]/25 text-[#1f1b16]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {photoDataUrl && (
              <img
                src={photoDataUrl}
                alt={`${roleLabel} snapshot`}
                className="w-12 h-10 rounded-md object-cover border border-[#1f1b16]/10 shrink-0"
              />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium inline-flex items-center gap-1">
                  {analysis.qualityGrade === 'Unsafe / Blocked' ? (
                    <WarningOctagon className="w-3.5 h-3.5 text-[#dc2626]" weight="regular" aria-hidden="true" />
                  ) : analysis.qualityGrade === 'Needs Check' ? (
                    <Warning className="w-3.5 h-3.5 text-[#b45309]" weight="regular" aria-hidden="true" />
                  ) : (
                    <CheckCircle className="w-3.5 h-3.5 text-[#15693b]" weight="regular" aria-hidden="true" />
                  )}
                  <span>{translate(analysis.qualityGrade)}</span>
                </span>
                <span className="font-mono tabular-nums text-[11px] font-medium">
                  Quality {analysis.qualityScore}/100
                </span>
              </div>
              <p className="text-[11px] opacity-90 mt-0.5 leading-snug">{analysis.summary}</p>
              {analysis.isFood && analysis.suggestedDietaryTags.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {analysis.suggestedDietaryTags.map((tag) => (
                    <span
                      key={tag}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                        tag === 'Non-Veg'
                          ? 'bg-[#b45309]/10 text-[#78350f] border-[#b45309]/25'
                          : 'bg-[#15693b]/10 text-[#15693b] border-[#15693b]/25'
                      }`}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
          <p className="text-[11px] opacity-75">
            {translate('AI updated checklist items from visual scan — confirm smell in person.')}
          </p>
        </div>
      )}

      {!analyzing && !analysis && (
        <p className="text-[11px] text-[#5c5347]">
          {required
            ? '{translate('Required: upload or take a photo of the food so AI verifies food quality and containers before proceeding.')}'
            : translate('On-site check: scan the collected containers with AI to auto-verify seal, food quality, and Safe-Until Clock.')}
        </p>
      )}
    </div>
  );
};
