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
    <section aria-labelledby="role-selector-heading" className="space-y-5 sm:space-y-6">
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:justify-between sm:gap-6">
        <div className="max-w-xl space-y-2">
          <h1 id="role-selector-heading" className="font-display text-2xl font-semibold leading-tight tracking-tight text-[#1f1b16] sm:text-[2rem]">
            {home.heading}
          </h1>
          <p className="text-base leading-relaxed text-[#5e554a]">
            {home.intro}{currentUser.isGuest && ` ${home.guestNote}`}
          </p>
        </div>

        <div role="group" aria-label={copy.modals.languageLabel} className="flex w-fit max-w-full flex-wrap gap-0.5 rounded-xl border border-[#1f1b16]/15 bg-[#fdfbf7] p-1 sm:shrink-0">
          {LANGUAGES.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              lang={id}
              onClick={() => onChangeLanguage(id)}
              aria-pressed={language === id}
              className={`min-h-11 rounded-lg px-2.5 text-sm font-medium text-[#1f1b16] hover:bg-[#efe9df] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-current sm:px-3 ${language === id ? 'bg-[#efe9df] underline underline-offset-4' : ''}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,0.56fr)] lg:gap-7">
        <ul className="overflow-hidden rounded-2xl border border-[#1f1b16]/15 bg-[#fdfbf7] [&>li+li]:border-t [&>li+li]:border-[#1f1b16]/15">
          {ROLE_ORDER.map((role) => {
            const task = home.tasks[role];
            const isPreferred = !currentUser.isGuest && currentUser.preferredRole === role;
            const alertCount = alerts[role];
            const hasStatus = isPreferred || alertCount > 0;

            return (
              <li key={role}>
                <button
                  type="button"
                  aria-labelledby={`role-${role}-label`}
                  aria-describedby={`role-${role}-description${hasStatus ? ` role-${role}-status` : ''}`}
                  onClick={() => onSelectRole(role)}
                  className="group grid min-h-20 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-3.5 py-3 text-left hover:bg-[#efe9df] active:opacity-90 focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-current sm:gap-4 sm:px-5"
                >
                  <RoleEmblemLogo role={role} size={36} />
                  <span className="space-y-0.5">
                    <span id={`role-${role}-label`} className="block text-base font-semibold leading-snug text-[#1f1b16]">
                      {task.label}
                    </span>
                    <span id={`role-${role}-description`} className="block text-sm leading-snug text-[#5e554a]">
                      {task.description}
                    </span>
                    {hasStatus && (
                      <span id={`role-${role}-status`} className="flex flex-wrap gap-x-2 text-sm font-medium">
                        {isPreferred && <span className="text-[#15693b]">{copy.roles.yourRoleTag}</span>}
                        {alertCount > 0 && <span className="text-[#a14d0a]">{alertCount} {copy.roles.newAlertSuffix}</span>}
                      </span>
                    )}
                  </span>
                  <ArrowRight className="size-4 text-[#15693b] motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>

        <aside aria-labelledby="relay-guide-heading" className="rounded-2xl border border-[#1f1b16]/15 bg-[#15693b]/5 p-5 sm:p-6">
          <h2 id="relay-guide-heading" className="text-lg font-semibold leading-snug text-[#1f1b16]">
            {home.guideHeading}
          </h2>
          <ol className="mt-4 space-y-3 border-l border-[#1f1b16]/15 pl-4 text-sm leading-relaxed text-[#5e554a]">
            {ROLE_ORDER.map((role) => (
              <li key={role} className="relative">
                <span aria-hidden="true" className="absolute top-[0.46rem] -left-[1.29rem] size-2 rounded-full bg-current text-[#15693b]" />
                {home.guide[role]}
              </li>
            ))}
          </ol>
        </aside>
      </div>

      <div className="flex flex-wrap gap-x-2 gap-y-1 border-t border-[#1f1b16]/15 pt-2">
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
