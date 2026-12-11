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

  return (
    <section aria-labelledby="role-selector-heading" className="space-y-7 sm:space-y-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <h1 id="role-selector-heading" className="font-display text-[2rem] font-bold leading-tight tracking-[-0.035em] text-[#111827] sm:text-[2.35rem]">
            {home.heading}
          </h1>
          <p className="text-base leading-relaxed text-[#596579] sm:text-lg">
            {home.intro} {home.guestNote}
          </p>
        </div>

        <div role="group" aria-label={copy.modals.languageLabel} className="inline-flex w-fit shrink-0 items-center gap-1 rounded-2xl border border-[#dedfe2] bg-white p-1.5 shadow-sm">
          {LANGUAGES.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              lang={id}
              onClick={() => onChangeLanguage(id)}
              aria-pressed={language === id}
              className={`min-h-11 rounded-xl px-3.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#17613d] sm:px-4 ${language === id ? 'bg-[#f0f1f4] text-[#18212f] underline underline-offset-4' : 'text-[#30394a] hover:bg-[#f6f7f8]'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1.85fr_1fr] xl:gap-9">
        <div className="overflow-hidden rounded-[1.35rem] border border-[#e0e4e9] bg-white shadow-[0_2px_7px_rgba(15,23,42,0.05)]">
          <ul>
            {ROLE_ORDER.map((role, index) => {
              const task = home.tasks[role];
              const isPreferred = !currentUser.isGuest && currentUser.preferredRole === role;
              const alertCount = alerts[role];
              return (
                <li key={role} className={index === ROLE_ORDER.length - 1 ? '' : 'border-b border-[#dedfe2]'}>
                  <button
                    type="button"
                    aria-labelledby={`role-${role}-label`}
                    aria-describedby={`role-${role}-description${isPreferred || alertCount > 0 ? ` role-${role}-status` : ''}`}
                    onClick={() => onSelectRole(role)}
                    className="group flex min-h-[100px] w-full items-center gap-5 px-5 py-4 text-left transition-colors hover:bg-[#f8faf9] focus-visible:relative focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#17613d] sm:min-h-[101px] sm:px-7"
                  >
                    <span className="flex w-11 shrink-0 items-center justify-center text-[#17613d]">
                      <RoleEmblemLogo role={role} size={43} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span id={`role-${role}-label`} className="block text-[1.1rem] font-bold leading-snug text-[#18212f]">
                        {task.label}
                      </span>
                      <span id={`role-${role}-description`} className="mt-1 block text-[0.98rem] leading-snug text-[#596579]">
                        {task.description}
                      </span>
                      {(isPreferred || alertCount > 0) && (
                        <span id={`role-${role}-status`} className="mt-1 block text-xs font-semibold text-[#17613d]">
                          {isPreferred && copy.roles.yourRoleTag}
                          {isPreferred && alertCount > 0 ? ' · ' : ''}
                          {alertCount > 0 && `${alertCount} ${copy.roles.newAlertSuffix}`}
                        </span>
                      )}
                    </span>
                    <ArrowRight className="mr-1 size-5 shrink-0 text-[#17613d] transition-transform group-hover:translate-x-1" weight="regular" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <aside aria-labelledby="relay-guide-heading" className="rounded-[1.35rem] border border-[#e0e8e3] bg-[#e7eeea] px-6 py-7 shadow-[0_2px_7px_rgba(15,23,42,0.04)] sm:px-8">
          <h2 id="relay-guide-heading" className="font-display text-xl font-bold tracking-tight text-[#18212f]">
            {home.guideHeading}
          </h2>
          <ol className="relative mt-6 space-y-5 before:absolute before:bottom-1 before:left-[5px] before:top-1 before:w-px before:bg-[#b9c9bf]">
            {ROLE_ORDER.map((role) => (
              <li key={role} className="relative flex items-start gap-4">
                <span className="relative z-10 mt-[5px] size-[11px] shrink-0 rounded-full bg-[#17613d] ring-4 ring-[#e7eeea]" aria-hidden="true" />
                <span className="text-[0.98rem] leading-relaxed text-[#596579]">{home.guide[role]}</span>
              </li>
            ))}
          </ol>
        </aside>
      </div>

      <div className="flex flex-wrap items-center gap-x-7 gap-y-2 border-t border-[#d5d9dd] pt-5 sm:gap-x-8">
        <button type="button" onClick={onOpenAuth} className={utilityControl}>
          <UserCircle className="size-[18px]" aria-hidden="true" />
          {currentUser.isGuest ? copy.roles.signUpInBtn : copy.roles.myProfileBtn}
        </button>
        <button type="button" onClick={onOpenCommunity} className={utilityControl}>
          <Medal className="size-[18px]" aria-hidden="true" />
          {copy.roles.badgesBtn}
        </button>
        <button type="button" onClick={onOpenLeaderboard} className={utilityControl}>
          <Trophy className="size-[18px]" aria-hidden="true" />
          {copy.roles.leaderboardBtn}
        </button>
      </div>
    </section>

}
