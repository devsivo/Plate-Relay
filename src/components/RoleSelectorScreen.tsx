import React from 'react';
import {
  BowlFood,
  Bicycle,
  Storefront,
  Ticket,
  ArrowRight,
  Play,
  UserCircle,
} from '@phosphor-icons/react';
import type { Language } from '../types';
import type { UserAccount } from '../logic/auth';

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
  onStartDemo: () => void;
}

const ROLE_OPTIONS: {
  id: OperationalRole;
  title: Record<Language, string>;
  subtitle: Record<Language, string>;
  Icon: typeof BowlFood;
}[] = [
  {
    id: 'donor',
    title: {
      en: 'Share Food',
      si: 'ආහාර බෙදාගන්න',
      ta: 'உணவு பகிரவும்',
    },
    subtitle: {
      en: 'I have extra food to give. Take a photo and AI fills the rest.',
      si: 'මට බෙදාගැනීමට අතිරික්ත ආහාර ඇත. ඡායාරූපයක් ගන්න.',
      ta: 'என்னிடம் பகிர உணவு உள்ளது. படம் எடுத்தால் AI நிரப்பும்.',
    },
    Icon: BowlFood,
  },
  {
    id: 'volunteer',
    title: {
      en: 'Deliver Food',
      si: 'ආහාර ගෙන යන්න',
      ta: 'உணவு கொண்டு செல்லவும்',
    },
    subtitle: {
      en: 'I can pick up food and take it to the nearby community hall.',
      si: 'මට ආහාර ලබාගෙන ප්‍රජා ශාලාවට ගෙන යා හැක.',
      ta: 'உணவை எடுத்து அருகிலுள்ள மையத்திற்கு கொண்டு செல்லலாம்.',
    },
    Icon: Bicycle,
  },
  {
    id: 'hub',
    title: {
      en: 'Hub Helper',
      si: 'මධ්‍යස්ථාන උදව්කරු',
      ta: 'மைய உதவியாளர்',
    },
    subtitle: {
      en: 'I check food arriving at the hall and give meals by secret code.',
      si: 'ශාලාවට එන ආහාර පරීක්ෂා කර රහස් කේතයෙන් ලබා දෙමි.',
      ta: 'வரும் உணவைச் சரிபார்த்து இரகசிய குறியீட்டால் வழங்குவேன்.',
    },
    Icon: Storefront,
  },
  {
    id: 'neighbour',
    title: {
      en: 'Pick Up a Meal',
      si: 'ආහාර වේලක් ගන්න',
      ta: 'உணவு பெறவும்',
    },
    subtitle: {
      en: 'I want to collect a free meal nearby using a secret 4-digit code.',
      si: 'අසල ඇති ආහාර වේලක් රහස් අංක 4 කේතයෙන් ලබා ගන්න.',
      ta: 'அருகில் உள்ள இலவச உணவை 4 இலக்க குறியீட்டால் பெறவும்.',
    },
    Icon: Ticket,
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
  onStartDemo,
}) => {
  const headingText =
    language === 'si'
      ? 'ඔබ අද කරන්නේ කුමක්ද?'
      : language === 'ta'
      ? 'இன்று நீங்கள் என்ன செய்ய விரும்புகிறீர்கள்?'
      : currentUser.isGuest
      ? 'Who are you today?'
      : `Hi ${currentUser.displayName.split(' ')[0]}, who are you today?`;

  const subheadText =
    language === 'si'
      ? 'පහත බොත්තමක් තෝරන්න. ඕනෑම වේලාවක මාරු කළ හැක.'
      : language === 'ta'
      ? 'கீழே ஒன்றைத் தேர்ந்தெடுக்கவும். எப்போது வேண்டுமானாலும் மாற்றலாம்.'
      : 'Pick one card to start. You can switch anytime.';

  return (
    <section
      aria-labelledby="role-selector-heading"
      className="max-w-2xl mx-auto py-4 sm:py-8 space-y-6"
    >
      {/* Guest / Account Welcome Strip */}
      <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <UserCircle className="w-6 h-6 text-[#15693b] shrink-0" weight="regular" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#1f1b16] truncate">
              {currentUser.isGuest
                ? `Checked in as ${currentUser.displayName}`
                : `Signed in as ${currentUser.displayName}`}
            </p>
            <p className="text-xs text-[#5e554a] truncate">
              {currentUser.isGuest
                ? 'Sign up or sign in to save your name, kitchen & preferences'
                : `${currentUser.kitchenName ? `${currentUser.kitchenName} · ` : ''}${
                    currentUser.dietaryPrefs.length
                      ? currentUser.dietaryPrefs.join(', ')
                      : 'Personalized profile active'
                  }`}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenAuth}
          className="pr-btn h-10 px-3.5 rounded-[10px] bg-[#15693b] text-[#fdfbf7] text-xs font-medium hover:bg-[#115530] shrink-0"
        >
          {currentUser.isGuest ? 'Sign up / Sign in' : 'My profile'}
        </button>
      </div>

      <div className="space-y-2 text-center sm:text-left">
        <span className="inline-flex items-center gap-2 text-xs font-mono font-medium text-[#15693b]">
          <span>{areaLabel}</span>
          {activeBatchCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-[#15693b]/10 border border-[#15693b]/20">
              {activeBatchCount} active {activeBatchCount === 1 ? 'food share' : 'food shares'}
            </span>
          )}
        </span>
        <h1
          id="role-selector-heading"
          className="text-3xl sm:text-4xl font-medium tracking-[-0.02em] leading-[1.15] text-[#1f1b16]"
        >
          {headingText}
        </h1>
        <p className="text-sm text-[#5e554a]">{subheadText}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {ROLE_OPTIONS.map(({ id, title, subtitle, Icon }, idx) => {
          const alertCount =
            id === 'volunteer'
              ? unreadVolunteerAlerts
              : id === 'neighbour'
              ? unreadReceiverAlerts
              : id === 'hub'
              ? pendingHubAlerts
              : 0;
          const isPreferred = !currentUser.isGuest && currentUser.preferredRole === id;
          const iconBg =
            idx === 0
              ? 'bg-gradient-to-br from-[#ff6e27] to-[#fa3823] text-white shadow-[0_6px_14px_-4px_rgba(250,56,35,0.42)]'
              : idx === 1
              ? 'bg-gradient-to-br from-[#1ecb6b] to-[#10a352] text-white shadow-[0_6px_14px_-4px_rgba(16,163,82,0.42)]'
              : idx === 2
              ? 'bg-gradient-to-br from-[#ffd43b] to-[#ffa914] text-[#451a03] shadow-[0_6px_14px_-4px_rgba(255,169,20,0.42)]'
              : 'bg-gradient-to-br from-[#ff7a2f] to-[#f9531e] text-white shadow-[0_6px_14px_-4px_rgba(249,83,30,0.42)]';
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectRole(id)}
              className={`pr-card-interactive group text-left rounded-2xl border bg-[#fdfbf7] p-6 flex flex-col justify-between gap-4 hover:border-[#15693b]/50 min-h-[150px] ${
                isPreferred ? 'border-[#15693b]/40' : 'border-[#1f1b16]/10'
              }`}
            >
              <div className="flex items-center justify-between gap-3 w-full">
                <span
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${iconBg}`}
                >
                  <Icon className="w-6 h-6" weight="fill" aria-hidden="true" />
                </span>
                <div className="flex items-center gap-2">
                  {isPreferred && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#15693b]/10 text-[#15693b] text-[11px] font-medium">
                      Your role
                    </span>
                  )}
                  {alertCount > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#15693b] text-[#fdfbf7] text-xs font-medium">
                      {alertCount} new
                    </span>
                  )}
                  <ArrowRight
                    className="w-5 h-5 text-[#5c5347] group-hover:text-[#15693b] transition-colors"
                    weight="regular"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <h2 className="text-lg font-medium text-[#1f1b16]">{title[language]}</h2>
                <p className="text-sm text-[#5e554a] leading-snug">{subtitle[language]}</p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-[#1f1b16]/10 bg-[#efe9df]/60 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#5e554a]">Just exploring? Try a pretend sample flow first.</p>
        <button
          type="button"
          onClick={onStartDemo}
          className="pr-btn h-11 px-4 rounded-[10px] border border-[#1f1b16]/15 bg-[#fdfbf7] text-sm font-medium text-[#1f1b16] hover:bg-[#efe9df] inline-flex items-center gap-2"
        >
          <Play className="w-4 h-4 text-[#15693b]" weight="fill" aria-hidden="true" />
          <span>Try Demo</span>
        </button>
      </div>
    </section>
  );
};
