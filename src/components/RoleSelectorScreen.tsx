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
import { useLanguageCopy } from '../logic/languageContext';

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
}[] = [
  {
    id: 'donor',
    title: {
      en: 'Share Food',
      si: 'ආහාර දෙන්න',
      ta: 'உணவு பகிர்க',
    },
    subtitle: {
      en: 'Post extra food with one photo. Vision AI checks freshness and fills details for you.',
      si: 'ඡායාරූපයක් ගෙන ඉතිරි ආහාර දෙන්න. AI විසින් විස්තර පුරවයි.',
      ta: 'ஒரு படம் எடுத்து மீதமுள்ள உணவைப் பகிருங்கள். AI விவரங்களை நிரப்பும்.',
    },
  },
  {
    id: 'volunteer',
    title: {
      en: 'Deliver Food',
      si: 'ගෙන යන්න',
      ta: 'கொண்டு செல்க',
    },
    subtitle: {
      en: 'Accept nearby Hub rides or optional home deliveries with Google Maps routing.',
      si: 'අසල මධ්‍යස්ථානයට හෝ නිවසට ගෙන යාමේ ගමන් Google Maps සමඟ භාරගන්න.',
      ta: 'Google Maps வழிகாட்டுதலுடன் அருகில் உணவுப் பயணங்களை ஏற்றுக்கொள்ளுங்கள்.',
    },
  },
  {
    id: 'hub',
    title: {
      en: 'Hub Helper',
      si: 'මධ්‍යස්ථානය',
      ta: 'மைய உதவியாளர்',
    },
    subtitle: {
      en: 'Reserve Hub portions first, inspect arriving food, and hand out meals by 4-digit code.',
      si: 'මධ්‍යස්ථානයට අවශ්‍ය කොටස් වෙන් කර, ආහාර පරීක්ෂා කර අංක 4 කේතයෙන් දෙන්න.',
      ta: 'மையப் பங்கை ஒதுக்கி, உணவைச் சரிபார்த்து 4 இலக்க எண்ணால் வழங்குங்கள்.',
    },
  },
  {
    id: 'neighbour',
    title: {
      en: 'Collect Meal',
      si: 'ආහාර ගන්න',
      ta: 'உணவு பெறுக',
    },
    subtitle: {
      en: 'Claim open meals nearby, follow Google Maps to the Hub, or request delivery if needed.',
      si: 'අසල ඇති ආහාර බලන්න, Google Maps මගින් ලබාගන්න හෝ නිවසට ගෙන්වා ගන්න.',
      ta: 'அருகில் உள்ள உணவைப் பார்த்து, Google Maps வழியாகப் பெறுங்கள் அல்லது விநியோகம் கேளுங்கள்.',
    },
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
  const { copy } = useLanguageCopy();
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

  const headingLine = currentUser.isGuest
    ? `${copy.roles.whoAreYou} ${copy.roles.inAreaPrefix} ${areaLabel}?`
    : `${copy.roles.pickYourRolePrefix} ${currentUser.displayName.split(' ')[0]} · ${areaLabel}`;

  return (
    <section
      ref={containerRef}
      aria-labelledby="role-selector-heading"
      className="flex-1 flex flex-col justify-between gap-5 lg:gap-6 lg:min-h-[calc(100dvh-7rem)]"
    >
      {/* Top Bar: Clean Editorial Headline + Compact Account Pill */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 space-y-1 max-w-2xl">
          <h1
            id="role-selector-heading"
            className="font-display font-bold tracking-tight text-[#1f1b16]"
            style={{ fontSize: 'clamp(1.65rem, 2.9vw, 2.5rem)', lineHeight: 1.1 }}
          >
            {headingLine}
          </h1>
          <p className="text-xs sm:text-sm text-[#5e554a]">
            {activeBatchCount === 1
              ? copy.roles.activeRelaysOne
              : activeBatchCount > 1
              ? `${activeBatchCount} ${copy.roles.activeRelaysMany}`
              : copy.roles.selectToBegin}
          </p>
        </div>

        {/* Guest / Signed-in Quick Control */}
        <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] px-3.5 py-2.5 flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <UserCircle
              className="w-6 h-6 text-[#5c5347] shrink-0"
              weight="regular"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1f1b16] truncate">
                {currentUser.displayName}
              </p>
              <p className="text-[11px] text-[#5e554a] truncate">
                {currentUser.isGuest ? copy.roles.guestSubtitle : copy.roles.personalSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenAuth}
            className="pr-btn h-9 px-4 rounded-xl bg-[#15693b] text-[#fdfbf7] text-xs font-semibold hover:bg-[#115530] shrink-0"
          >
            {currentUser.isGuest ? copy.roles.signUpInBtn : copy.roles.myProfileBtn}
          </button>
        </div>
      </div>

      {/* Main Viewport Area: Clean Minimalist 4-Role Airy Cards */}
      <div
        onMouseLeave={() => setHoveredRole(null)}
        className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-row gap-4 lg:min-h-90"
      >
        {ROLE_OPTIONS.map(({ id, title, subtitle }) => {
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
              className={`pr-role-slice group text-left rounded-2xl border p-6 lg:p-7 flex flex-col justify-between gap-4 overflow-hidden ${
                expanded
                  ? 'lg:flex-[1.28] bg-[#fdfbf7] border-[#15693b]/40'
                  : 'lg:flex-1 bg-[#fdfbf7] border-[#1f1b16]/10'
              }`}
            >
              {/* Subtle radial highlight tint on hover */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(21,105,59,0.045),transparent_65%)] opacity-0 transition-opacity duration-500 ease-out group-hover:opacity-100 group-focus-visible:opacity-100"
              />

              <div className="relative flex items-start justify-between gap-2 w-full mb-8 lg:mb-14">
                <div className="pr-role-emblem shrink-0">
                  <RoleEmblemLogo role={id} size={54} />
                </div>
                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                  {isPreferred && (
                    <span className="px-2 py-0.5 rounded-full bg-[#15693b]/10 text-[#15693b] text-[10px] font-semibold">
                      {copy.roles.yourRoleTag}
                    </span>
                  )}
                  {alertCount > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#b45309] text-[#fdfbf7] text-xs font-mono font-semibold">
                      {alertCount} {copy.roles.newAlertSuffix}
                    </span>
                  )}
                </div>
              </div>

              <div className="relative space-y-2 mt-auto">
                <h2 className="font-display text-xl lg:text-2xl font-semibold text-[#1f1b16] transition-colors duration-300 group-hover:text-[#15693b]">
                  {title[language]}
                </h2>
                <p className="text-xs sm:text-sm text-[#5e554a] leading-relaxed">
                  {subtitle[language]}
                </p>
              </div>

              <div className="relative pt-4 border-t border-[#1f1b16]/8 w-full flex items-center">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15693b] underline underline-offset-4 decoration-[#15693b]/45 group-hover:decoration-[#15693b]">
                  <span>{copy.roles.hints[id]}</span>
                  <ArrowRight
                    className="pr-role-arrow w-3.5 h-3.5 shrink-0"
                    weight="bold"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Clean White Bottom Utility Bar */}
      <div className="pr-role-slice rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-[#5e554a]">
          {copy.roles.utilityPrompt}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenLeaderboard && (
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="pr-btn h-9 px-3.5 rounded-xl bg-[#fdfbf7] border border-[#1f1b16]/12 text-xs font-medium text-[#1f1b16] hover:bg-[#efe9df] inline-flex items-center gap-1.5"
            >
              <Trophy className="w-3.5 h-3.5 text-[#5c5347]" weight="regular" aria-hidden="true" />
              <span>{copy.roles.leaderboardBtn}</span>
            </button>
          )}
          {onOpenCommunity && (
            <button
              type="button"
              onClick={onOpenCommunity}
              className="pr-btn h-9 px-3.5 rounded-xl bg-[#fdfbf7] border border-[#1f1b16]/12 text-xs font-medium text-[#1f1b16] hover:bg-[#efe9df] inline-flex items-center gap-1.5"
            >
              <Medal className="w-3.5 h-3.5 text-[#5c5347]" weight="regular" aria-hidden="true" />
              <span>{copy.roles.badgesBtn}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onStartDemo}
            className="pr-btn h-9 px-3.5 rounded-xl bg-[#fdfbf7] border border-[#1f1b16]/12 text-xs font-medium text-[#1f1b16] hover:bg-[#efe9df] inline-flex items-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5 text-[#5c5347]" weight="regular" aria-hidden="true" />
            <span>{copy.roles.tryDemoBtn}</span>
          </button>
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label={copy.header.settings}
              className="pr-btn h-9 px-3 rounded-xl bg-[#fdfbf7] border border-[#1f1b16]/12 text-xs font-medium text-[#1f1b16] hover:bg-[#efe9df] inline-flex items-center gap-1.5"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#5c5347]" weight="regular" aria-hidden="true" />
              <span>{copy.roles.displayBtn}</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
