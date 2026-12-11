import { ArrowRight, Medal, Trophy, UserCircle, Leaf, Heart, Users, GlobeHemisphereWest } from '@phosphor-icons/react';
import type { Language } from '../types';
import type { UserAccount } from '../logic/auth';
import { useLanguageCopy } from '../logic/languageContext';

export type OperationalRole = 'donor' | 'volunteer' | 'hub' | 'neighbour';

interface RoleSelectorScreenProps {
  currentUser: UserAccount;
  unreadVolunteerAlerts: number;
  unreadReceiverAlerts: number;
  pendingHubAlerts: number;
  impactStats: { meals: number; people: number; hours: number };
  onSelectRole: (role: OperationalRole) => void;
  onOpenAuth: () => void;
  onOpenCommunity: () => void;
  onOpenLeaderboard: () => void;
}

const ROLE_ORDER = ['donor', 'volunteer', 'hub', 'neighbour'] as const;

const HOME_COPY: Record<Language, {
  eyebrow: string;
  title: string;
  accent: string;
  description: string;
  start: string;
  how: string;
  actionsHeading: string;
  impactHeading: string;
  impactButton: string;
  stats: [string, string, string];
  tasks: Record<OperationalRole, { label: string; description: string }>;
}> = {
  en: {
    eyebrow: 'A Zero Food Waste Community',
    title: 'Good Food Deserves a Second',
    accent: 'Chance',
    description: 'Share surplus food, help those in need, and build a hunger-free community together.',
    start: 'Get Started',
    how: 'Watch How It Works',
    actionsHeading: 'Choose how you want to help',
    impactHeading: 'Small gestures. Big impact.',
    impactButton: 'View Community Impact',
    stats: ['Meals Shared', 'People Helped', 'Volunteer Hours'],
    tasks: {
      donor: { label: 'Share Food', description: 'Donate your surplus food' },
      volunteer: { label: 'Deliver Food', description: 'Be a volunteer' },
      hub: { label: 'Help at a Hub', description: 'Verify & distribute' },
      neighbour: { label: 'Find a Meal', description: 'Get food near you' },
    },
  },
  si: {
    eyebrow: 'ආහාර නාස්තියෙන් තොර ප්‍රජාවක්',
    title: 'හොඳ ආහාරයට තවත්',
    accent: 'අවස්ථාවක්',
    description: 'ඉතිරි ආහාර බෙදාගෙන, අවශ්‍ය අයට උදව් කර, කුසගින්නෙන් තොර ප්‍රජාවක් ගොඩනඟමු.',
    start: 'ආරම්භ කරන්න',
    how: 'ක්‍රියා කරන ආකාරය',
    actionsHeading: 'ඔබට උදව් කළ හැකි ආකාරය තෝරන්න',
    impactHeading: 'කුඩා ක්‍රියාවක්. විශාල බලපෑමක්.',
    impactButton: 'ප්‍රජා බලපෑම බලන්න',
    stats: ['බෙදාදුන් ආහාර', 'උදව් ලැබූ අය', 'ස්වේච්ඡා පැය'],
    tasks: {
      donor: { label: 'ආහාර බෙදා දෙන්න', description: 'අමතර ආහාර පරිත්‍යාග කරන්න' },
      volunteer: { label: 'ආහාර ගෙන යන්න', description: 'ස්වේච්ඡා සේවකයෙකු වන්න' },
      hub: { label: 'මධ්‍යස්ථානයේ උදව් කරන්න', description: 'පරීක්ෂා කර බෙදා දෙන්න' },
      neighbour: { label: 'ආහාර සොයන්න', description: 'ඔබ අසල ආහාර සොයන්න' },
    },
  },
  ta: {
    eyebrow: 'உணவு வீணாவதைத் தடுக்கும் சமூகம்',
    title: 'நல்ல உணவுக்கு இன்னொரு',
    accent: 'வாய்ப்பு',
    description: 'மீதமுள்ள உணவைப் பகிர்ந்து, தேவைப்படுவோருக்கு உதவி, பசியில்லா சமூகத்தை உருவாக்குவோம்.',
    start: 'தொடங்குங்கள்',
    how: 'எப்படிச் செயல்படுகிறது',
    actionsHeading: 'நீங்கள் உதவ விரும்பும் வழியைத் தேர்ந்தெடுக்கவும்',
    impactHeading: 'சிறிய செயல். பெரிய தாக்கம்.',
    impactButton: 'சமூகத் தாக்கத்தைப் பாருங்கள்',
    stats: ['பகிர்ந்த உணவு', 'உதவி பெற்றோர்', 'தன்னார்வ நேரம்'],
    tasks: {
      donor: { label: 'உணவைப் பகிருங்கள்', description: 'கூடுதல் உணவை நன்கொடையாக வழங்குங்கள்' },
      volunteer: { label: 'உணவைக் கொண்டு செல்லுங்கள்', description: 'தன்னார்வலராகுங்கள்' },
      hub: { label: 'மையத்தில் உதவுங்கள்', description: 'சரிபார்த்து விநியோகியுங்கள்' },
      neighbour: { label: 'உணவு தேடுங்கள்', description: 'அருகிலுள்ள உணவைக் கண்டறியுங்கள்' },
    },
  },
};

function ActionArt({ role }: { role: OperationalRole }) {
  if (role === 'donor') return (
    <svg viewBox="0 0 220 104" className="h-[92px] w-full" role="img" aria-label="Hands offering a food parcel">
      <ellipse cx="111" cy="91" rx="65" ry="7" fill="#b7d4a0" opacity=".35"/>
      <path d="M43 68c-10-7-17-7-22 0l-7 9c-3 4 1 9 6 7l19-10 15 13h35L71 68Z" fill="#d89a68"/>
      <path d="M177 68c10-7 17-7 22 0l7 9c3 4-1 9-6 7l-19-10-15 13h-35l18-19Z" fill="#d89a68"/>
      <path d="M54 42h111l-10 46H64Z" fill="#d9a45f" stroke="#9a6735" strokeWidth="2"/>
      <path d="m54 42 29-22h53l29 22-55 13Z" fill="#f0c17a" stroke="#9a6735" strokeWidth="2"/>
      <path d="m83 20 28 35 25-35" fill="#e8b66e" stroke="#9a6735" strokeWidth="2"/>
      <path d="M105 17c-3-13 7-17 17-11-1 10-7 14-17 11Z" fill="#3c8b4e"/>
      <path d="M111 16c0-8 8-13 16-12" fill="none" stroke="#276c3b" strokeWidth="2"/>
      <path d="M33 24 25 14m-1 27-13-2m166-15 9-11m1 30 13-3" stroke="#70a54d" strokeWidth="3" strokeLinecap="round"/>
    </svg>
  );
  if (role === 'volunteer') return (
    <svg viewBox="0 0 220 104" className="h-[92px] w-full" role="img" aria-label="Volunteer delivering a food parcel by bicycle">
      <ellipse cx="112" cy="91" rx="76" ry="7" fill="#e9c69e" opacity=".4"/>
      <circle cx="64" cy="76" r="20" fill="none" stroke="#244c37" strokeWidth="4"/>
      <circle cx="165" cy="76" r="20" fill="none" stroke="#244c37" strokeWidth="4"/>
      <path d="m64 76 28-38 28 38H64l18-27h49l34 27-24-39" fill="none" stroke="#28754a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="m93 38 18-5m-24 0 10 5" stroke="#244c37" strokeWidth="3" strokeLinecap="round"/>
      <path d="M112 29c-1-12 7-18 17-15 8 3 8 13 2 19l-10 4Z" fill="#e5a46f"/>
      <path d="m115 32 20 9-9 19-19-12Z" fill="#247b4a"/>
      <path d="m124 47 22 9-7 8-22-8" fill="#e7a16a"/>
      <path d="m111 60-13 16m20-14 17 14" stroke="#244c37" strokeWidth="6" strokeLinecap="round"/>
      <rect x="143" y="20" width="30" height="24" rx="4" fill="#78ad43" stroke="#2c7144" strokeWidth="2"/>
      <path d="M150 27h16v10h-16z" fill="#f7f3df"/>
      <path d="m156 30 4 4 4-4" stroke="#2c7144" strokeWidth="2" fill="none"/>
      <path d="m184 13 7-8m-3 21 12-1" stroke="#ef8b24" strokeWidth="3" strokeLinecap="round"/>
    </svg>
  );
  if (role === 'hub') return (
    <svg viewBox="0 0 220 104" className="h-[92px] w-full" role="img" aria-label="Community food hub building">
      <ellipse cx="110" cy="91" rx="77" ry="7" fill="#a8c5b1" opacity=".35"/>
      <path d="M39 45 110 12l72 33v43H39Z" fill="#f5f1df" stroke="#527c58" strokeWidth="2.5" strokeLinejoin="round"/>
      <path d="m29 47 81-39 81 39" fill="none" stroke="#2c7447" strokeWidth="7" strokeLinejoin="round"/>
      <path d="M88 88V57h43v31" fill="#9bc28a" stroke="#527c58" strokeWidth="2"/>
      <path d="M49 57h27v20H49zm96 0h27v20h-27z" fill="#b8d9cf" stroke="#527c58" strokeWidth="2"/>
      <path d="M101 68h17" stroke="#527c58" strokeWidth="2"/>
      <circle cx="110" cy="34" r="10" fill="#eaf4dd" stroke="#527c58" strokeWidth="2"/>
      <path d="M110 40c-7-8-1-13 5-13-1 6-2 10-5 13Z" fill="#39864e"/>
      <path d="M110 40c-7-1-10-5-9-9 5 1 8 4 9 9Z" fill="#78a94c"/>
      <path d="M22 88h176" stroke="#73977a" strokeWidth="3" strokeLinecap="round"/>
    </svg>
  );
  return (
    <svg viewBox="0 0 220 104" className="h-[92px] w-full" role="img" aria-label="A bowl of freshly prepared food">
      <ellipse cx="111" cy="87" rx="68" ry="8" fill="#d7d69a" opacity=".45"/>
      <path d="M47 45c3 34 27 48 64 48s61-14 64-48Z" fill="#fff8df" stroke="#c5b779" strokeWidth="3"/>
      <ellipse cx="111" cy="45" rx="64" ry="24" fill="#f5e8c5" stroke="#c5b779" strokeWidth="3"/>
      <ellipse cx="111" cy="43" rx="51" ry="17" fill="#e6b24d"/>
      <path d="M77 43c7-13 16-14 23-5 7-12 21-9 22 2 11-8 24-2 23 8-20 8-48 8-68-5Z" fill="#4c974b"/>
      <path d="M91 38c9-12 20-11 27-1 8-9 18-7 23 1-16 9-34 9-50 0Z" fill="#f0a22c"/>
      <circle cx="94" cy="48" r="5" fill="#d95e28"/><circle cx="130" cy="39" r="5" fill="#d95e28"/>
      <path d="M79 26c-5-10 3-17 11-12m43 9c4-10 13-10 17-3" stroke="#69a34c" strokeWidth="3" fill="none" strokeLinecap="round"/>
    </svg>
  );
}

export function RoleSelectorScreen({
  currentUser,
  unreadVolunteerAlerts,
  unreadReceiverAlerts,
  pendingHubAlerts,
  impactStats,
  onSelectRole,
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
  const roles = [
    { id: 'donor' as const, tone: 'donor', arrow: 'green' },
    { id: 'volunteer' as const, tone: 'volunteer', arrow: 'orange' },
    { id: 'hub' as const, tone: 'hub', arrow: 'blue' },
    { id: 'neighbour' as const, tone: 'neighbour', arrow: 'lime' },
  ];
  const number = (n: number) => n.toLocaleString(language === 'si' ? 'si-LK' : language === 'ta' ? 'ta-LK' : 'en-US');

  return (
    <section aria-labelledby="home-heading" className="pr-home space-y-5 sm:space-y-6">
      <section id="home-about" className="pr-home-hero relative grid items-center gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="pr-home-copy relative z-10 order-2 space-y-3 lg:order-1">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#e5f1d7] px-3 py-1.5 text-[11px] font-semibold tracking-wide text-[#245b38]">
            <Leaf size={14} weight="fill" aria-hidden="true" />
            {home.eyebrow}
          </span>
          <h1 id="home-heading" className="max-w-[570px] font-display text-[2.6rem] font-bold leading-[0.98] tracking-[-0.045em] text-[#073e2c] sm:text-5xl xl:text-[3.15rem]">
            {home.title}{' '}
            <span className="relative inline-block text-[#f47b16]">
              {home.accent}
              <span className="absolute -bottom-1 left-0 h-[3px] w-full rounded-full bg-[#f47b16]" aria-hidden="true" />
            </span>
          </h1>
          <p className="max-w-[390px] text-[14px] leading-[1.45] text-[#536057] sm:text-[15px]">
            {home.description}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button type="button" onClick={() => onSelectRole('donor')} className="pr-btn inline-flex min-h-11 items-center gap-2 rounded-full bg-[#075b37] px-5 text-sm font-semibold text-white shadow-[0_7px_18px_-9px_rgba(7,91,55,.65)] transition hover:-translate-y-0.5 hover:bg-[#06492e]">
              <Heart size={16} weight="fill" aria-hidden="true" />
              {home.start}
              <ArrowRight size={16} weight="bold" aria-hidden="true" />
            </button>
            <a href="#home-impact" className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-xs font-semibold text-[#263c2e] hover:bg-white/60">
              <span className="grid size-8 place-items-center rounded-full border border-[#e6dfca] bg-white/70 text-[#245b38]">▶</span>
              {home.how}
            </a>
          </div>
        </div>

        <div className="pr-home-photo relative order-1 min-h-[210px] overflow-hidden rounded-[34%_2rem_34%_2rem] bg-[#d8d0a6] lg:order-2 lg:min-h-[290px]">
          <img
            src="https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1500&q=90"
            alt="A freshly prepared meal with rice and vegetables, ready to be shared"
            className="absolute inset-0 h-full w-full object-cover"
            loading="eager"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#173e2c]/10 via-transparent to-[#173e2c]/20" />
          <div className="absolute right-5 top-5 max-w-[150px] rotate-[-5deg] text-right font-display text-xl font-semibold italic leading-tight text-white drop-shadow-[0_2px_6px_rgba(0,0,0,.55)] sm:right-7 sm:top-8">
            Together<br/>for a kinder<br/>community
            <span className="block text-3xl leading-none">♡</span>
          </div>
        </div>
      </section>

      <section aria-labelledby="home-actions-heading" className="space-y-3">
        <h2 id="home-actions-heading" className="sr-only">{home.actionsHeading}</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {roles.map(({ id, tone, arrow }) => {
            const task = home.tasks[id];
            const preferred = !currentUser.isGuest && currentUser.preferredRole === id;
            const alertCount = alerts[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectRole(id)}
                className={`pr-home-action pr-home-action--${tone} group relative flex min-h-[126px] flex-col items-stretch overflow-hidden rounded-[19px] border border-white/65 px-4 pb-3 pt-1 text-left shadow-[0_7px_18px_-12px_rgba(46,68,38,.38)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_12px_22px_-12px_rgba(46,68,38,.42)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17613d]`}
                aria-label={`${task.label}. ${task.description}`}
              >
                <div className="flex h-[83px] items-center justify-center">
                  <ActionArt role={id} />
                </div>
                <span className="flex items-center justify-between gap-2">
                  <span className="min-w-0">
                    <span className="block text-[15px] font-bold leading-tight text-[#123d2d]">{task.label}</span>
                    <span className="mt-0.5 block text-[11px] leading-tight text-[#526052]">{task.description}</span>
                    {(preferred || alertCount > 0) && <span className="mt-1 block text-[10px] font-semibold text-[#17613d]">{preferred ? copy.roles.yourRoleTag : ''}{preferred && alertCount > 0 ? ' · ' : ''}{alertCount > 0 ? `${alertCount} ${copy.roles.newAlertSuffix}` : ''}</span>}
                  </span>
                  <span className={`grid size-8 shrink-0 place-items-center rounded-full text-white shadow-sm transition group-hover:translate-x-0.5 ${arrow === 'orange' ? 'bg-[#ff790e]' : arrow === 'blue' ? 'bg-[#4030d9]' : arrow === 'lime' ? 'bg-[#789414]' : 'bg-[#08603a]'}`}>
                    <ArrowRight size={17} weight="bold" aria-hidden="true" />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section id="home-impact" aria-label="Plate Relay community impact" className="pr-home-impact grid items-center gap-4 rounded-[22px] border border-white/70 bg-white/55 px-5 py-4 shadow-[0_8px_22px_-18px_rgba(58,66,43,.35)] backdrop-blur-sm sm:grid-cols-[1fr_auto] sm:px-7">
        <div className="grid grid-cols-3 gap-3 sm:gap-5">
          <div className="flex items-center gap-2">
            <Leaf className="hidden size-8 shrink-0 text-[#4e8a4d] sm:block" weight="fill" aria-hidden="true" />
            <div><strong className="block text-lg font-bold leading-none text-[#16442f] sm:text-xl">{number(impactStats.meals)}</strong><span className="text-[10px] leading-tight text-[#586357] sm:text-[11px]">{home.stats[0]}</span></div>
          </div>
          <div className="flex items-center gap-2 border-l border-[#d8d5c8] pl-3 sm:pl-5">
            <Users className="hidden size-8 shrink-0 text-[#668a4b] sm:block" weight="fill" aria-hidden="true" />
            <div><strong className="block text-lg font-bold leading-none text-[#16442f] sm:text-xl">{number(impactStats.people)}</strong><span className="text-[10px] leading-tight text-[#586357] sm:text-[11px]">{home.stats[1]}</span></div>
          </div>
          <div className="flex items-center gap-2 border-l border-[#d8d5c8] pl-3 sm:pl-5">
            <GlobeHemisphereWest className="hidden size-8 shrink-0 text-[#4e8a4d] sm:block" weight="fill" aria-hidden="true" />
            <div><strong className="block text-lg font-bold leading-none text-[#16442f] sm:text-xl">{number(impactStats.hours)}</strong><span className="text-[10px] leading-tight text-[#586357] sm:text-[11px]">{home.stats[2]}</span></div>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <p className="hidden max-w-[170px] text-center font-display text-lg font-semibold italic leading-tight text-[#245b38] sm:block">Small gestures.<br/>Big impact.</p>
          <button type="button" onClick={onOpenCommunity} className="pr-btn inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#075b37] px-4 text-[11px] font-semibold text-white shadow-md transition hover:bg-[#06492e]">
            {home.impactButton}<ArrowRight size={14} weight="bold" aria-hidden="true"/>
          </button>
        </div>
      </section>

      <div className="sr-only">
        <button type="button" onClick={onOpenAuth}>{currentUser.isGuest ? copy.roles.signUpInBtn : copy.roles.myProfileBtn}</button>
        <button type="button" onClick={onOpenLeaderboard}>{copy.roles.leaderboardBtn}</button>
        <button type="button" onClick={onOpenCommunity}>{copy.roles.badgesBtn}</button>
      </div>
    </section>
  );
}
