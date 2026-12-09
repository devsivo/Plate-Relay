import React, { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  ArrowRight,
  Play,
  UserCircle,
  Trophy,
  Medal,
  SlidersHorizontal,
} from '@phosphor-icons/react';
import type { Language } from '../types';
import type { UserAccount } from '../logic/auth';
import { RoleEmblemLogo } from './RoleEmblemLogo';

gsap.registerPlugin(useGSAP);

export type OperationalRole = 'donor' | 'volunteer' | 'hub' | 'neighbour';

interface RoleSelectorScreenProps {
  language: Language;
  currentUser: UserAccount;
  activeBatchCount: number;
  unreadVolunteerAlerts: number;
  unreadReceiverAlerts?: number;
  pendingHubAlerts?: number;
  areaLabel: string;
  onSelectRole: (role: OperationalRole) => void;
  onOpenAuth: () => void;
  onOpenCommunity?: () => void;
  onOpenLeaderboard?: () => void;
  onOpenSettings?: () => void;
  onStartDemo: () => void;
}

const ROLE_OPTIONS: {
  id: OperationalRole;
  title: Record<Language, string>;
  subtitle: Record<Language, string>;
  hint: string;
}[] = [
  {
    id: 'donor',
    title: {
      en: 'Share Food',
      si: 'ආහාර බෙදාගන්න',
      ta: 'உணவு பகிரவும்',
    },
    subtitle: {
      en: 'Post extra food with one photo. Vision AI checks freshness and fills details for you.',
      si: 'ඡායාරූපයක් ගෙන අතිරික්ත ආහාර බෙදාගන්න. AI විසින් විස්තර පුරවයි.',
      ta: 'படம் எடுத்து அதிகப்படியான உணவைப் பகிரவும். AI விவரங்களை நிரப்பும்.',
    },
    hint: 'Post surplus & track ETA',
  },
  {
    id: 'volunteer',
    title: {
      en: 'Deliver Food',
      si: 'ආහාර ගෙන යන්න',
      ta: 'உணவு கொண்டு செல்லவும்',
    },
    subtitle: {
      en: 'Accept nearby Hub rides or optional home deliveries with Google Maps routing.',
      si: 'ආසන්න ප්‍රජා මධ්‍යස්ථානයට ගෙන යාමේ ගමන් Google Maps සමඟ භාර ගන්න.',
      ta: 'Google Maps வழிகாட்டுதலுடன் உணவுப் பயணங்களை ஏற்றுக்கொள்ளுங்கள்.',
    },
    hint: 'Short trips with Maps',
  },
  {
    id: 'hub',
    title: {
      en: 'Hub Helper',
      si: 'මධ්‍යස්ථාන උදව්කරු',
      ta: 'மைய உதவியாளர்',
    },
    subtitle: {
      en: 'Reserve Hub portions first, inspect arriving food, and hand out meals by 4-digit code.',
      si: 'මධ්‍යස්ථාන කොටස වෙන් කර, පැමිණෙන ආහාර පරීක්ෂා කර කේතයෙන් ලබා දෙන්න.',
      ta: 'மையப் பங்கை ஒதுக்கி, உணவைச் சரிபார்த்து 4 இலக்க குறியீட்டால் வழங்கவும்.',
    },
    hint: 'Check in & hand out plates',
  },
  {
    id: 'neighbour',
    title: {
      en: 'Collect Meal',
      si: 'ආහාර වේලක් ගන්න',
      ta: 'உணவு பெறவும்',
    },
    subtitle: {
      en: 'Claim open meals nearby, follow Google Maps to the Hub, or request delivery if needed.',
      si: 'අසල ඇති ආහාර බලන්න, Google Maps මඟින් ලබාගන්න හෝ බෙදාහැරීම ඉල්ලන්න.',
      ta: 'உணவைத் தேர்ந்தெடுத்து Google Maps மூலம் பெறவும் அல்லது வீட்டு விநியோகம் கோரவும்.',
    },
    hint: 'Reserve & pickup by code',
  },
];

export const RoleSelectorScreen: React.FC<RoleSelectorScreenProps> = ({
  language,
  currentUser,
  activeBatchCount,
  unreadVolunteerAlerts,
  unreadReceiverAlerts = 0,
  pendingHubAlerts = 0,
  areaLabel,
  onSelectRole,
  onOpenAuth,
  onOpenCommunity,
  onOpenLeaderboard,
  onOpenSettings,
  onStartDemo,
}) => {
  const containerRef = useRef<HTMLElement | null>(null);
  const [hoveredRole, setHoveredRole] = useState<OperationalRole | null>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.pr-role-slice',
          { y: 18, scale: 0.985, opacity: 0 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.48,
            stagger: 0.055,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          }
        );
      });
      return () => mm.revert();
    },
    { scope: containerRef }
  );

  const headingText =
    language === 'si'
      ? 'ඔබ අද කරන්නේ කුමක්ද?'
      : language === 'ta'
      ? 'இன்று நீங்கள் என்ன செய்ய விரும்புகிறீர்கள்?'
      : currentUser.isGuest
      ? 'Who are you today?'
      : `Hi ${currentUser.displayName.split(' ')[0]}, pick your role`;

  return (
    <section
      ref={containerRef}
      aria-labelledby="role-selector-heading"
      className="flex-1 flex flex-col justify-between gap-4 lg:gap-5 lg:min-h-[calc(100dvh-7rem)]"
    >
      {/* Top Bar: Wide concise Headline + Individual Account Pill */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 space-y-1 max-w-2xl">
          <h1
            id="role-selector-heading"
            className="font-display font-bold tracking-[-0.025em] text-[#1f1b16]"
            style={{ fontSize: 'clamp(1.75rem, 3.1vw, 2.75rem)', lineHeight: 1.08 }}
          >
            {language === 'en' ? (
              <>
                {headingText}
                <span
                  className="inline-block w-14 sm:w-20 h-6 sm:h-8 rounded-full align-middle bg-cover bg-center mx-2 border border-[#1f1b16]/15 shadow-xs"
                  style={{
                    backgroundImage:
                      "url('https://picsum.photos/seed/colombomeals/480/240')",
                  }}
                  aria-hidden="true"
                />
                {areaLabel}
              </>
            ) : (
              headingText
            )}
          </h1>
          <p className="text-xs sm:text-sm text-[#5e554a]">
            {activeBatchCount > 0
              ? `${activeBatchCount} active surplus ${activeBatchCount === 1 ? 'relay' : 'relays'} open nearby — tap any role below to start without scrolling.`
              : 'Tap any workspace card below to jump straight in — switch roles anytime.'}
          </p>
        </div>

        {/* Guest / Signed-in Quick Control */}
        <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] px-3.5 py-2.5 flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <UserCircle
              className="w-6 h-6 text-[#15693b] shrink-0"
              weight="regular"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1f1b16] truncate">
                {currentUser.displayName}
              </p>
              <p className="text-[11px] text-[#5e554a] truncate">
                {currentUser.isGuest ? 'Guest ID · Sign up anytime' : 'Personal Account'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenAuth}
            className="pr-btn h-9 px-3.5 rounded-xl bg-[#15693b] text-[#fdfbf7] text-xs font-semibold hover:bg-[#115530] shrink-0"
          >
            {currentUser.isGuest ? 'Sign up / Sign in' : 'My profile'}
          </button>
        </div>
      </div>

      {/* Main Viewport Area: Full-Height 4-Role Interactive Horizontal Accordion */}
      <div
        onMouseLeave={() => setHoveredRole(null)}
        className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-row gap-3 lg:min-h-[340px]"
      >
        {ROLE_OPTIONS.map(({ id, title, subtitle, hint }) => {
          const alertCount =
            id === 'volunteer'
              ? unreadVolunteerAlerts
              : id === 'neighbour'
              ? unreadReceiverAlerts
              : id === 'hub'
              ? pendingHubAlerts
              : 0;
          const expanded = hoveredRole === id;
          const isPreferred = !currentUser.isGuest && currentUser.preferredRole === id;

          return (
            <button
              key={id}
              type="button"
              onMouseEnter={() => setHoveredRole(id)}
              onFocus={() => setHoveredRole(id)}
              onBlur={() => setHoveredRole(null)}
              onClick={() => onSelectRole(id)}
              className={`pr-role-slice group text-left rounded-2xl border p-5 lg:p-6 flex flex-col justify-between gap-4 overflow-hidden ${
                expanded
                  ? 'lg:flex-[1.45] bg-[#fdfbf7] border-[#15693b]/50'
                  : 'lg:flex-1 bg-[#fdfbf7] border-[#1f1b16]/12'
              }`}
            >
              {/* Soft ambient radial wash on hover/focus */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(21,105,59,0.08),transparent_65%)] opacity-0 transition-opacity duration-500 ease-out group-hover:opacity-100 group-focus-visible:opacity-100"
              />

              <div className="relative flex items-start justify-between gap-2 w-full">
                <div className="pr-role-emblem shrink-0 drop-shadow-[0_6px_12px_rgba(24,24,27,0.14)]">
                  <RoleEmblemLogo role={id} size={62} />
                </div>
                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                  {isPreferred && (
                    <span className="px-2 py-0.5 rounded-full bg-[#15693b]/12 text-[#15693b] text-[10px] font-semibold">
                      Your role
                    </span>
                  )}
                  {alertCount > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#b45309] text-[#fdfbf7] text-xs font-mono font-semibold">
                      {alertCount} new
                    </span>
                  )}
                </div>
              </div>

              <div className="relative space-y-1.5 my-auto py-1">
                <h2 className="font-display text-xl lg:text-2xl font-semibold text-[#1f1b16] transition-colors duration-300 group-hover:text-[#15693b]">
                  {title[language]}
                </h2>
                <p className="text-xs sm:text-sm text-[#5e554a] leading-snug">
                  {subtitle[language]}
                </p>
              </div>

              <div className="relative flex items-center justify-between pt-3 border-t border-[#1f1b16]/10 text-xs font-semibold text-[#15693b] w-full">
                <span>{hint}</span>
                <ArrowRight
                  className="pr-role-arrow w-4 h-4 shrink-0"
                  weight="bold"
                  aria-hidden="true"
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Compact Single-Row Utility Bar Inside Viewport */}
      <div className="pr-role-slice rounded-2xl border border-[#1f1b16]/10 bg-[#1c1a18] text-[#efe9de] px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <RoleEmblemLogo role="trust" size={28} className="shrink-0" />
          <p className="text-xs sm:text-sm text-[#cfc7ba]">
            Track ranks, collect streak gifts, or test a sample flow:
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenLeaderboard && (
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="pr-btn h-9 px-3.5 rounded-xl bg-[#262421] border border-[#efe9de]/15 text-xs font-medium text-[#fdfbf7] hover:bg-[#34302b] inline-flex items-center gap-1.5"
            >
              <Trophy className="w-3.5 h-3.5 text-[#fbbf24]" weight="fill" aria-hidden="true" />
              <span>Leaderboard</span>
            </button>
          )}
          {onOpenCommunity && (
            <button
              type="button"
              onClick={onOpenCommunity}
              className="pr-btn h-9 px-3.5 rounded-xl bg-[#262421] border border-[#efe9de]/15 text-xs font-medium text-[#fdfbf7] hover:bg-[#34302b] inline-flex items-center gap-1.5"
            >
              <Medal className="w-3.5 h-3.5 text-[#4cc38a]" weight="fill" aria-hidden="true" />
              <span>Badges &amp; Streaks</span>
            </button>
          )}
          <button
            type="button"
            onClick={onStartDemo}
            className="pr-btn h-9 px-3.5 rounded-xl bg-[#15693b] text-xs font-semibold text-[#fdfbf7] hover:bg-[#115530] inline-flex items-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5" weight="fill" aria-hidden="true" />
            <span>Try Demo</span>
          </button>
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open display settings"
              className="h-9 px-2.5 rounded-xl border border-[#efe9de]/15 text-xs text-[#aaa398] hover:text-[#fdfbf7] inline-flex items-center gap-1"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" weight="regular" aria-hidden="true" />
              <span className="hidden sm:inline">Display</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
