import {
  Leaf,
  ArrowRight,
  Users,
  Globe,
} from 'lucide-react';
import { useLanguageCopy } from '../logic/languageContext';
const heroMealImage = '/bg.jpeg';

export type OperationalRole = 'donor' | 'volunteer' | 'hub' | 'neighbour';
export type UserRole = OperationalRole;

export interface RoleSelectorScreenProps {
  onSelectRole?: (role: UserRole) => void;
  onNavigate?: (tab: string) => void;
  onOpenAbout?: () => void;
  onOpenLeaderboard?: () => void;
  onOpenImpact?: () => void;
  onOpenSettings?: () => void;
  onOpenHowItWorks?: () => void;
  guestId?: string;
  currentUser?: { name?: string; id?: string } | null;
  language?: string;
  onLanguageChange?: (lang: string) => void;
  taskCounts?: Record<UserRole, number>;
  stats?: {
    mealsShared: number;
    peopleHelped: number;
    volunteerHours: number;
  };
}


export function RoleSelectorScreen({
  onSelectRole,
  onNavigate,
  taskCounts = { donor: 0, volunteer: 0, hub: 0, neighbour: 0 },
  stats = {
    mealsShared: 0,
    peopleHelped: 0,
    volunteerHours: 0,
  },
}: RoleSelectorScreenProps) {
  const { copy, translate } = useLanguageCopy();
  const home = copy.home;
  const roleCards: Array<{
    id: UserRole;
    title: string;
    subtitle: string;
    bgClass: string;
    hoverBgClass: string;
    btnBgClass: string;
    image: string;
    imageAlt: string;
  }> = [
    {
      id: 'donor',
      title: home.cards.donor.title,
      subtitle: home.cards.donor.subtitle,
      bgClass: 'bg-[#E3F3DF]',
      hoverBgClass: 'hover:bg-[#d8eed2]',
      btnBgClass: 'bg-[#195E38] hover:bg-[#13492b]',
      image: '/images/roles/share-food.webp',
      imageAlt: home.cards.donor.imageAlt,
    },
    {
      id: 'volunteer',
      title: home.cards.volunteer.title,
      subtitle: home.cards.volunteer.subtitle,
      bgClass: 'bg-[#FBEAD8]',
      hoverBgClass: 'hover:bg-[#f7e0c7]',
      btnBgClass: 'bg-[#F08A24] hover:bg-[#d97716]',
      image: '/images/roles/deliver-food.webp',
      imageAlt: home.cards.volunteer.imageAlt,
    },
    {
      id: 'hub',
      title: home.cards.hub.title,
      subtitle: home.cards.hub.subtitle,
      bgClass: 'bg-[#E6ECFB]',
      hoverBgClass: 'hover:bg-[#d8e2f8]',
      btnBgClass: 'bg-[#5B45F8] hover:bg-[#4934e0]',
      image: '/images/roles/help-at-hub.webp',
      imageAlt: home.cards.hub.imageAlt,
    },
    {
      id: 'neighbour',
      title: home.cards.neighbour.title,
      subtitle: home.cards.neighbour.subtitle,
      bgClass: 'bg-[#EEF6D8]',
      hoverBgClass: 'hover:bg-[#e4f0c5]',
      btnBgClass: 'bg-[#7FB414] hover:bg-[#6c9b0f]',
      image: '/images/roles/find-a-meal.webp',
      imageAlt: home.cards.neighbour.imageAlt,
    },
  ];

  return (
    <div
      className="w-full overflow-x-hidden text-[#172B21] selection:bg-[#F08A24] selection:text-[#172B21]"
      style={{ fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif" }}
    >
      
      <div id="home-about" className="pr-home-content w-full max-w-[1380px] mx-auto flex flex-col gap-6">
        
        <section className="pr-home-hero-section grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-6">
          
          <div className="pr-home-copy lg:col-span-5 flex flex-col items-start">
            
            <div className="inline-flex items-center gap-2 bg-[#E6F2E2] text-[#195E38] px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold mb-5">
              <Leaf className="w-3.5 h-3.5 fill-[#4CAF50] text-[#195E38]" />
              <span>{home.eyebrow}</span>
            </div>

            
            <h1 className="pr-home-headline w-full max-w-full text-[38px] sm:text-[46px] xl:text-[50px] leading-[1.12] font-extrabold tracking-[-0.025em] text-[#134B2D] mb-4">
              <span className="block">{home.headlineLine1}</span>
              <span className="inline-flex items-baseline flex-wrap gap-x-2.5">
                <span>{home.headlineLine2Prefix}</span>{' '}
                <span className="relative inline-flex items-baseline whitespace-normal text-[#F08A24]">
                  <span>{home.headlineAccent}</span>
                  
                  <svg
                    viewBox="0 0 180 14"
                    fill="none"
                    className="pointer-events-none absolute -bottom-2 left-0 h-3 w-full overflow-visible"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M3 9.5C52 3.5 126 3.5 177 9.5"
                      stroke="#F08A24"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                  </svg>
                  
                  <svg
                    viewBox="0 0 36 32"
                    fill="none"
                    className="ml-1.5 h-6 w-7 shrink-0 -translate-y-3 overflow-visible"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 16 L12 4 M12 21 L25 11 M16 28 L31 25"
                      stroke="#EAB308"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </span>
            </h1>

            
            <p className="text-[15.5px] sm:text-[16.5px] leading-[1.6] text-[#45564D] max-w-[440px] mb-7 font-normal">
              {home.description}
            </p>
          </div>

          
          <div className="pr-home-hero-photo lg:col-span-7 relative lg:-mr-[max(1.5rem,calc((100vw-1380px)/2+1.5rem))] lg:-mt-6">
            <div
              className="relative w-full h-[290px] sm:h-[350px] lg:h-[390px] overflow-hidden"
              style={{
                WebkitMaskImage:
                  'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.4) 12%, #000 28%), linear-gradient(to bottom, #000 86%, transparent 100%)',
                WebkitMaskComposite: 'source-in',
                maskImage:
                  'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.4) 12%, #000 28%), linear-gradient(to bottom, #000 86%, transparent 100%)',
                maskComposite: 'intersect',
              }}
            >
              
              <img
                src={heroMealImage}
                alt={translate('Traditional meal served on a fresh green banana leaf')}
                fetchPriority="high"
                decoding="async"
                className="w-full h-full object-cover object-[35%_55%]"
              />

              
              <div className="absolute inset-0 bg-gradient-to-bl from-black/45 via-transparent to-transparent pointer-events-none" />

              
              <div
                className="absolute top-6 right-6 sm:top-8 sm:right-10 text-right select-none pointer-events-none transform -rotate-3"
                style={{ fontFamily: "'Caveat', cursive" }}
              >
                <p className="text-white text-[16px] sm:text-[18px] leading-[1.08] font-bold drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]">
                  {home.together}
                  <br />
                  {home.forKinder}
                  <br />
                  {home.community}
                </p>
                
                <svg
                  viewBox="0 0 110 12"
                  fill="none"
                  className="w-24 sm:w-28 h-3 ml-auto mt-0.5"
                >
                  <path
                    d="M4 9 C38 3, 74 3, 106 7"
                    stroke="#FFFFFF"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                </svg>
                
                <svg
                  viewBox="0 0 36 34"
                  fill="none"
                  className="w-7 h-7 sm:w-8 sm:h-8 ml-auto mr-1 mt-1 drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]"
                >
                  <path
                    d="M18 30 C18 30 4 20.5 4 11.5 C4 7 7.5 4 11.5 4 C14.5 4 16.8 5.8 18 8 C19.2 5.8 21.5 4 24.5 4 C28.5 4 32 7 32 11.5 C32 20.5 18 30 18 30 Z"
                    stroke="#FFFFFF"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
          </div>
        </section>

        
        <section
          aria-label={translate('How Plate Relay works')}
          className="rounded-[22px] border border-[#dce8d7] bg-white/85 px-5 py-4 shadow-[0_4px_18px_rgba(23,43,33,0.03)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-[15px] font-bold text-[#134B2D]">
                {translate('How Plate Relay works — 4 simple steps')}
              </h2>
              <p className="text-[12.5px] text-[#53645B]">
                {translate('Pick any role below, or start with Step 1 (Share Food) to try the full relay.')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectRole?.('donor')}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#195E38] hover:bg-[#13492b] px-3.5 py-1.5 text-[12.5px] font-semibold text-white transition-colors cursor-pointer"
            >
              <span>{translate('Start with Share Food')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-[12.5px]">
            {[
              { step: '1', role: 'donor' as UserRole, label: home.cards.donor.title, desc: translate('Post surplus food with a quick photo & time') },
              { step: '2', role: 'volunteer' as UserRole, label: home.cards.volunteer.title, desc: translate('Accept pickup & deliver to the local hub') },
              { step: '3', role: 'hub' as UserRole, label: home.cards.hub.title, desc: translate('Inspect food quality & confirm meal count') },
              { step: '4', role: 'neighbour' as UserRole, label: home.cards.neighbour.title, desc: translate('Reserve a meal & collect with Plate Pass') },
            ].map((item) => (
              <li key={item.step}>
                <button
                  type="button"
                  onClick={() => onSelectRole?.(item.role)}
                  className="w-full h-full text-left flex items-start gap-2.5 rounded-xl border border-[#ece8de] bg-[#fbfaf6] hover:bg-[#f1f6ee] hover:border-[#b7d1b2] px-3 py-2.5 transition-colors cursor-pointer"
                >
                  <span className="w-6 h-6 rounded-full bg-[#195E38] text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {item.step}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-bold text-[#172B21]">{item.label}</span>
                    <span className="block text-[11.5px] text-[#53645B] leading-snug mt-0.5">{item.desc}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>

        <h2 id="choose-role-title" className="shrink-0 text-lg font-bold text-[#164a31]">{home.chooseRole}</h2>
        <section
          aria-labelledby="choose-role-title"
          className="pr-home-role-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
        >
          {roleCards.map(({ id, title, subtitle, bgClass, hoverBgClass, btnBgClass, image, imageAlt }, index) => (
            <div
              key={id}
              onClick={() => onSelectRole?.(id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectRole?.(id);
                }
              }}
              className={`pr-home-role-card relative ${bgClass} ${hoverBgClass} rounded-[24px] p-5 sm:p-6 flex flex-col justify-between transition-all duration-200 cursor-pointer group hover:-translate-y-1 hover:shadow-[0_10px_24px_rgba(23,43,33,0.07)]`}
            >
              <span className="absolute left-4 top-4 z-10 inline-flex items-center rounded-full bg-white/85 px-2.5 py-0.5 text-[11px] font-bold text-[#315540] border border-white">
                {translate('Step')} {index + 1}
              </span>
              {taskCounts[id] > 0 && (
                <span
                  className="absolute right-4 top-4 z-10 inline-flex h-7 items-center justify-center gap-1.5 rounded-full border border-[#195E38]/20 bg-white px-2.5 text-[11.5px] font-extrabold tabular-nums text-[#195E38] shadow-sm"
                  title={`${taskCounts[id]} ${translate('available tasks')}`}
                  aria-label={`${taskCounts[id]} ${translate('available tasks')}`}
                >
                  <span className="h-2 w-2 rounded-full bg-[#F08A24]" aria-hidden="true" />
                  {taskCounts[id]} {translate('ready')}
                </span>
              )}

              
              <div className="pr-home-role-image flex h-[148px] items-center justify-center px-1 pt-1 pb-3 sm:h-[156px]">
                <img
                  src={image}
                  alt={imageAlt}
                  draggable={false}
                  className="h-full w-full max-w-[190px] select-none object-contain transition-transform duration-300 ease-out group-hover:scale-[1.045]"
                />
              </div>

              
              <div className="pr-home-role-copy flex items-end justify-between gap-3 pt-1">
                <div>
                  <h2 className="text-[19px] font-extrabold text-[#172B21] leading-snug">
                    {title}
                  </h2>
                  <p className="text-[13px] font-medium text-[#4B5B53] mt-0.5">
                    {subtitle}
                  </p>
                </div>

                <span
                  className={`w-10 h-10 rounded-full ${btnBgClass} text-white flex items-center justify-center shrink-0 shadow-xs transition-transform duration-200 group-hover:translate-x-0.5`}
                >
                  <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                </span>
              </div>
            </div>
          ))}
        </section>

        
        <section className="pr-home-impact bg-white border border-[#ECE8DE] rounded-[24px] px-6 py-4 sm:px-8 sm:py-5 shadow-[0_4px_20px_rgba(23,43,33,0.03)] flex flex-col lg:flex-row items-center justify-between gap-6">
          
          <div className="pr-home-stats-grid w-full lg:w-auto grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-10 lg:gap-12">
            
            <div className="flex items-center gap-3.5 sm:pr-8 sm:border-r sm:border-[#ECE8DE]">
              <div className="w-11 h-11 rounded-2xl bg-[#EBF5E8] flex items-center justify-center shrink-0">
                <Leaf className="w-6 h-6 fill-[#195E38] text-[#195E38]" />
              </div>
              <div>
                <div className="text-[22px] font-extrabold text-[#172B21] leading-none">
                  {stats.mealsShared}
                </div>
                <div className="text-[12.5px] font-medium text-[#5C6B63] mt-1">
                  {home.mealsShared}
                </div>
              </div>
            </div>

            
            <div className="flex items-center gap-3.5 sm:pr-8 sm:border-r sm:border-[#ECE8DE]">
              <div className="w-11 h-11 rounded-2xl bg-[#EBF5E8] flex items-center justify-center shrink-0">
                <Users className="w-6 h-6 fill-[#195E38] text-[#195E38]" />
              </div>
              <div>
                <div className="text-[22px] font-extrabold text-[#172B21] leading-none">
                  {stats.peopleHelped}
                </div>
                <div className="text-[12.5px] font-medium text-[#5C6B63] mt-1">
                  {home.peopleHelped}
                </div>
              </div>
            </div>

            
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#EBF5E8] flex items-center justify-center shrink-0">
                <Globe className="w-6 h-6 text-[#195E38] stroke-[2.2]" />
              </div>
              <div>
                <div className="text-[22px] font-extrabold text-[#172B21] leading-none">
                  {stats.volunteerHours}
                </div>
                <div className="text-[12.5px] font-medium text-[#5C6B63] mt-1">
                  {home.volunteerHours}
                </div>
              </div>
            </div>
          </div>

          
          <div className="w-full lg:w-auto flex flex-col sm:flex-row items-center justify-between lg:justify-end gap-5 sm:gap-7 pt-4 lg:pt-0 border-t lg:border-t-0 border-[#ECE8DE]">
            <div
              className="text-center sm:text-right select-none transform -rotate-2"
              style={{ fontFamily: "'Caveat', cursive" }}
            >
              <p className="text-[#195E38] text-[24px] sm:text-[26px] leading-[1.02] font-bold">
                {home.smallGestures}
                <br />
                {home.bigImpact}
              </p>
              <svg
                viewBox="0 0 110 10"
                fill="none"
                className="w-24 h-2.5 ml-auto mt-0.5"
              >
                <path
                  d="M4 7 C38 2, 74 2, 106 7"
                  stroke="#F08A24"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <button
              onClick={() => onNavigate?.('impact')}
              className="inline-flex items-center gap-2 bg-[#195E38] hover:bg-[#13492b] text-white font-semibold text-[13.5px] px-5 py-3 rounded-full shadow-xs transition-all cursor-pointer whitespace-nowrap"
            >
              <span>{home.viewImpact}</span>
              <ArrowRight className="w-4 h-4 stroke-[2.3]" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

export default RoleSelectorScreen;
