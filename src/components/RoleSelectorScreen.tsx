import { ArrowRight, Medal, Trophy, UserCircle } from '@phosphor-icons/react';
import type { Language } from '../types';
import type { UserAccount } from '../logic/auth';
import { useLanguageCopy } from '../logic/languageContext';
import { RoleEmblemLogo } from './RoleEmblemLogo';

export type OperationalRole = 'donor' | 'volunteer' | 'hub' | 'neighbour';

interface RoleSelectorScreenProps {
  currentUser: UserAccount;
  unreadVolunteerAlerts: number;
  unreadReceiverAlerts: number;
  pendingHubAlerts: number;
  onSelectRole: (role: OperationalRole) => void;
  onChangeLanguage: (language: Language) => void;
  onOpenAuth: () => void;
  onOpenCommunity: () => void;
  onOpenLeaderboard: () => void;
}

const ROLE_ORDER = ['donor', 'volunteer', 'hub', 'neighbour'] as const;
const LANGUAGES = [
  { id: 'en', label: 'English' },
  { id: 'si', label: 'සිංහල' },
  { id: 'ta', label: 'தமிழ்' },
] as const;

const HOME_COPY: Record<Language, {
  heading: string;
  intro: string;
  guestNote: string;
  guideHeading: string;
  guide: Record<OperationalRole, string>;
  tasks: Record<OperationalRole, { label: string; description: string }>;
}> = {
  en: {
    heading: 'What would you like to do?',
    intro: 'Share spare food or find a meal near you.',
    guestNote: 'Start as a guest.',
    guideHeading: 'How a meal gets shared',
    guide: {
      donor: 'A donor lists spare food.',
      volunteer: 'A volunteer brings it to a hub.',
      hub: 'The hub checks the food.',
      neighbour: 'A neighbour collects it with a Plate Pass.',
    },
    tasks: {
      donor: { label: 'Share food', description: 'List extra portions for your neighbourhood.' },
      volunteer: { label: 'Deliver food', description: 'Pick up a donation and take it to a hub.' },
      hub: { label: 'Help at a hub', description: 'Check in donations and hand out meals.' },
      neighbour: { label: 'Find a meal', description: 'See what’s available and reserve a portion.' },
    },
  },
  si: {
    heading: 'ඔබට කුමක් කිරීමට අවශ්‍යද?',
    intro: 'ඉතිරි ආහාර බෙදා දෙන්න හෝ අසලින් ආහාර වේලක් සොයා ගන්න.',
    guestNote: 'ඔබට අමුත්තෙකු ලෙස ආරම්භ කළ හැක.',
    guideHeading: 'ආහාර වේලක් බෙදා දෙන ආකාරය',
    guide: {
      donor: 'පරිත්‍යාග කරන්නෙක් ඉතිරි ආහාර ලැයිස්තුගත කරයි.',
      volunteer: 'ස්වේච්ඡා සේවකයෙක් ඒවා මධ්‍යස්ථානයකට ගෙන යයි.',
      hub: 'මධ්‍යස්ථානයේදී ආහාර පරීක්ෂා කරයි.',
      neighbour: 'අසල්වැසියෙක් Plate Pass එකෙන් ආහාර ලබා ගනී.',
    },
    tasks: {
      donor: { label: 'ආහාර බෙදා දෙන්න', description: 'ඔබේ ප්‍රදේශයට ඉතිරි ආහාර කොටස් ලැයිස්තුගත කරන්න.' },
      volunteer: { label: 'ආහාර ප්‍රවාහනය කරන්න', description: 'ආහාර පරිත්‍යාගයක් ලබාගෙන මධ්‍යස්ථානයකට ගෙන යන්න.' },
      hub: { label: 'මධ්‍යස්ථානයේ උදව් කරන්න', description: 'පරිත්‍යාග භාරගෙන පරීක්ෂා කර ආහාර බෙදා දෙන්න.' },
      neighbour: { label: 'ආහාර වේලක් සොයන්න', description: 'ලබාගත හැකි ආහාර බලා කොටසක් වෙන් කරගන්න.' },
    },
  },
  ta: {
    heading: 'நீங்கள் என்ன செய்ய விரும்புகிறீர்கள்?',
    intro: 'மீதமுள்ள உணவைப் பகிருங்கள் அல்லது அருகில் உணவு தேடுங்கள்.',
    guestNote: 'விருந்தினராகத் தொடங்கலாம்.',
    guideHeading: 'உணவு எப்படிப் பகிரப்படுகிறது?',
    guide: {
      donor: 'நன்கொடையாளர் மீதமுள்ள உணவைப் பட்டியலிடுகிறார்.',
      volunteer: 'தன்னார்வலர் உணவை மையத்திற்குக் கொண்டு செல்கிறார்.',
      hub: 'மையத்தில் உணவு சரிபார்க்கப்படுகிறது.',
      neighbour: 'அருகில் வசிப்பவர் Plate Pass மூலம் உணவைப் பெற்றுக்கொள்கிறார்.',
    },
    tasks: {
      donor: { label: 'உணவைப் பகிருங்கள்', description: 'உங்கள் பகுதிக்காகக் கூடுதல் உணவைப் பட்டியலிடுங்கள்.' },
      volunteer: { label: 'உணவைக் கொண்டு செல்லுங்கள்', description: 'நன்கொடை உணவைப் பெற்று மையத்திற்குக் கொண்டு செல்லுங்கள்.' },
      hub: { label: 'மையத்தில் உதவுங்கள்', description: 'நன்கொடைகளைச் சரிபார்த்து உணவை வழங்குங்கள்.' },
      neighbour: { label: 'உணவு தேடுங்கள்', description: 'கிடைக்கும் உணவைப் பார்த்து ஒரு பங்கை முன்பதிவு செய்யுங்கள்.' },
    },
  },
};


const HERO_COPY: Record<Language, {
  eyebrow: string;
  title: string;
  accent: string;
  description: string;
  primary: string;
  secondary: string;
  actionsHeading: string;
  impactHeading: string;
  impactText: string;
  impactAction: string;
}> = {
  en: {
    eyebrow: 'A zero food waste community',
    title: 'Good Food Deserves a Second',
    accent: 'Chance',
    description: 'Share surplus food, help those in need, and build a hunger-free community together.',
    primary: 'Get Started',
    secondary: 'See how it works',
    actionsHeading: 'What would you like to do today?',
    impactHeading: 'Small gestures. Big impact.',
    impactText: 'Every safe handover helps good food reach someone nearby.',
    impactAction: 'Explore community impact',
  },
  si: {
    eyebrow: 'ආහාර නාස්තියෙන් තොර ප්‍රජාවක්',
    title: 'හොඳ ආහාරයට තවත්',
    accent: 'අවස්ථාවක්',
    description: 'ඉතිරි ආහාර බෙදාගෙන, අවශ්‍ය අයට උදව් කර, කුසගින්නෙන් තොර ප්‍රජාවක් ගොඩනඟමු.',
    primary: 'ආරම්භ කරන්න',
    secondary: 'ක්‍රියා කරන ආකාරය',
    actionsHeading: 'අද ඔබට කළ හැක්කේ කුමක්ද?',
    impactHeading: 'කුඩා ක්‍රියාවක්. විශාල බලපෑමක්.',
    impactText: 'සෑම ආරක්ෂිත භාරදීමකින්ම හොඳ ආහාරයක් අසල සිටින අයෙකු වෙත ළඟා වේ.',
    impactAction: 'ප්‍රජා බලපෑම බලන්න',
  },
  ta: {
    eyebrow: 'உணவு வீணாவதைத் தடுக்கும் சமூகம்',
    title: 'நல்ல உணவுக்கு இன்னொரு',
    accent: 'வாய்ப்பு',
    description: 'மீதமுள்ள உணவைப் பகிர்ந்து, தேவைப்படுவோருக்கு உதவி, பசியில்லா சமூகத்தை உருவாக்குவோம்.',
    primary: 'தொடங்குங்கள்',
    secondary: 'எப்படிச் செயல்படுகிறது',
    actionsHeading: 'இன்று நீங்கள் என்ன செய்ய விரும்புகிறீர்கள்?',
    impactHeading: 'சிறிய செயல். பெரிய தாக்கம்.',
    impactText: 'ஒவ்வொரு பாதுகாப்பான ஒப்படைப்பும் நல்ல உணவை அருகிலுள்ள ஒருவரிடம் சேர்க்கிறது.',
    impactAction: 'சமூகத் தாக்கத்தைப் பாருங்கள்',
  },
};

const utilityControl = 'inline-flex min-h-11 items-center gap-2 rounded-lg px-2 py-1 text-sm font-medium text-[#1f1b16] hover:bg-[#efe9df] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current';

export function RoleSelectorScreen({
  currentUser,
  unreadVolunteerAlerts,
  unreadReceiverAlerts,
  pendingHubAlerts,
  onSelectRole,
  onChangeLanguage,
  onOpenAuth,
  onOpenCommunity,
  onOpenLeaderboard,
}: RoleSelectorScreenProps) {
  const { language, copy } = useLanguageCopy();
  const home = HOME_COPY[language];
  const alerts: Record<OperationalRole, number> = {
    donor: 0,
    volunteer: unreadVolunteerAlerts,
    hub: pendingHubAlerts,
    neighbour: unreadReceiverAlerts,
  };

  const hero = HERO_COPY[language];

  return (
    <section aria-labelledby="role-selector-heading" className="space-y-7 sm:space-y-9">
      <div className="flex justify-end">
        <div role="group" aria-label={copy.modals.languageLabel} className="inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-[#dfe5dc] bg-white/90 p-1 shadow-sm">
          {LANGUAGES.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              lang={id}
              onClick={() => onChangeLanguage(id)}
              aria-pressed={language === id}
              className={`min-h-10 rounded-lg px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#17613d] ${language === id ? 'bg-[#eaf1e9] text-[#173f2c]' : 'text-[#59675e] hover:bg-[#f4f6f1]'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid items-center gap-7 lg:grid-cols-[0.92fr_1.08fr] lg:gap-10">
        <div className="space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#e8f2df] px-3.5 py-2 text-xs font-semibold tracking-wide text-[#245c38]">
            <span aria-hidden="true">✦</span>
            <span>{hero.eyebrow}</span>
          </div>
          <div className="space-y-4">
            <h1 id="role-selector-heading" className="max-w-2xl font-display text-4xl font-bold leading-[1.04] tracking-[-0.045em] text-[#123d2d] sm:text-5xl lg:text-[3.65rem]">
              {hero.title}{' '}
              <span className="relative inline-block text-[#ef7d22]">
                {hero.accent}
                <span aria-hidden="true" className="absolute -bottom-1 left-0 h-[3px] w-full rounded-full bg-[#ef7d22]" />
              </span>
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[#58665d] sm:text-lg">
              {hero.description}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onSelectRole('donor')}
              className="pr-btn inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-[#12613d] px-6 text-sm font-semibold text-white shadow-[0_8px_20px_-10px_rgba(18,97,61,0.55)] hover:bg-[#0e5032] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12613d]"
            >
              {hero.primary}
              <ArrowRight className="size-4" weight="bold" aria-hidden="true" />
            </button>
            <a
              href="#relay-guide-heading"
              className="inline-flex min-h-12 items-center gap-2 rounded-full px-3 text-sm font-semibold text-[#284b39] transition-colors hover:bg-[#eaf1e9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12613d]"
            >
              <span className="grid size-9 place-items-center rounded-full border border-[#cbd9cc] bg-white text-[#12613d]" aria-hidden="true">▶</span>
              {hero.secondary}
            </a>
          </div>
        </div>

        <div className="relative min-h-[250px] overflow-hidden rounded-[2rem] bg-[#e9e6d8] shadow-[0_18px_42px_-28px_rgba(25,54,36,0.45)] sm:min-h-[330px]">
          <img
            src="https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1400&q=88"
            alt="A freshly prepared colourful meal made with vegetables and rice"
            className="absolute inset-0 h-full w-full object-cover"
            loading="eager"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#183b2b]/15 via-transparent to-[#183b2b]/10" />
          <div className="absolute bottom-4 right-4 rounded-2xl border border-white/50 bg-white/90 px-4 py-3 shadow-lg backdrop-blur-sm sm:bottom-6 sm:right-6">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#66806d]">Plate Relay</p>
            <p className="mt-0.5 text-sm font-bold text-[#173f2c]">Share · Care · Nourish</p>
          </div>
        </div>
      </div>

      <div className="space-y-4" id="choose-action">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#d97722]">Choose your next step</p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#173f2c] sm:text-[1.8rem]">
              {hero.actionsHeading}
            </h2>
          </div>
          {currentUser.isGuest && (
            <span className="rounded-full bg-[#f1f4eb] px-3 py-1.5 text-xs font-medium text-[#637263]">
              {home.guestNote}
            </span>
          )}
        </div>

        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {ROLE_ORDER.map((role, index) => {
            const task = home.tasks[role];
            const isPreferred = !currentUser.isGuest && currentUser.preferredRole === role;
            const alertCount = alerts[role];
            const palettes = [
              'bg-[#eaf3df] border-[#d8e8c9]',
              'bg-[#fff0dc] border-[#f8dfbd]',
              'bg-[#eaf1ed] border-[#d7e5dc]',
              'bg-[#fff5dc] border-[#f3e5bc]',
            ];
            const arrowPalettes = ['bg-[#17613d]', 'bg-[#ef7d22]', 'bg-[#17613d]', 'bg-[#7b8f20]'];

            return (
              <li key={role} className="list-none">
                <button
                  type="button"
                  aria-labelledby={`role-${role}-label`}
                  aria-describedby={`role-${role}-description${isPreferred || alertCount > 0 ? ` role-${role}-status` : ''}`}
                  onClick={() => onSelectRole(role)}
                  className={`pr-card-interactive group relative flex min-h-[205px] w-full flex-col items-start rounded-[1.5rem] border p-5 text-left shadow-[0_8px_22px_-18px_rgba(25,54,36,0.45)] transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17613d] sm:min-h-[220px] ${palettes[index]}`}
                >
                  <div className="mb-3 flex h-[92px] w-full items-center justify-center">
                    <RoleEmblemLogo role={role} size={88} className="text-[#17613d] transition-transform duration-200 group-hover:scale-105" />
                  </div>
                  <span className="mt-auto block w-full">
                    <span className="flex items-center justify-between gap-2">
                      <span id={`role-${role}-label`} className="text-lg font-bold tracking-tight text-[#173f2c]">
                        {task.label}
                      </span>
                      <span className={`grid size-10 shrink-0 place-items-center rounded-full text-white shadow-sm transition-transform duration-200 group-hover:translate-x-1 ${arrowPalettes[index]}`}>
                        <ArrowRight className="size-5" weight="bold" aria-hidden="true" />
                      </span>
                    </span>
                    <span id={`role-${role}-description`} className="mt-1 block pr-2 text-sm leading-snug text-[#59675e]">
                      {task.description}
                    </span>
                    {(isPreferred || alertCount > 0) && (
                      <span id={`role-${role}-status`} className="mt-2 flex flex-wrap gap-x-2 text-xs font-semibold text-[#17613d]">
                        {isPreferred && <span>{copy.roles.yourRoleTag}</span>}
                        {alertCount > 0 && <span>{alertCount} {copy.roles.newAlertSuffix}</span>}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="grid gap-4 rounded-[1.75rem] border border-[#e8eadf] bg-[#fffdf6] p-5 shadow-[0_8px_28px_-24px_rgba(25,54,36,0.35)] sm:grid-cols-[1fr_auto] sm:items-center sm:px-7 sm:py-6">
        <div className="flex items-center gap-4">
          <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[#e8f2df] text-[#17613d]">
            <span className="text-3xl" aria-hidden="true">🌱</span>
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-[#173f2c] sm:text-2xl">{hero.impactHeading}</h2>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-[#657168]">{hero.impactText}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenCommunity}
          className="pr-btn inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#17613d] px-5 text-sm font-semibold text-white hover:bg-[#104d30] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17613d]"
        >
          {hero.impactAction}
          <ArrowRight className="size-4" weight="bold" aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-wrap gap-x-2 gap-y-1 border-t border-[#dfe5dc] pt-3">
        <button type="button" onClick={onOpenAuth} className={utilityControl}>
          <UserCircle className="size-4" aria-hidden="true" />
          {currentUser.isGuest ? copy.roles.signUpInBtn : copy.roles.myProfileBtn}
        </button>
        <button type="button" onClick={onOpenCommunity} className={utilityControl}>
          <Medal className="size-4" aria-hidden="true" />
          {copy.roles.badgesBtn}
        </button>
        <button type="button" onClick={onOpenLeaderboard} className={utilityControl}>
          <Trophy className="size-4" aria-hidden="true" />
          {copy.roles.leaderboardBtn}
        </button>
      </div>
    </section>
  );
}
}
