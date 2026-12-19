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
      <div id="home-about" className="pr-home-content w-full max-w-[1380px] mx-auto flex flex-col gap-4 sm:gap-6">
        <section className="pr-home-hero-section grid grid-cols-1 lg:grid-cols-12 items-center gap-4 sm:gap-8 lg:gap-6">
          <div className="pr-home-copy lg:col-span-5 flex flex-col items-start">
            <div className="inline-flex items-center gap-2 bg-[#E6F2E2] text-[#195E38] px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full text-[12px] sm:text-[12.5px] font-semibold mb-3.5 sm:mb-5">
              <Leaf className="w-3.5 h-3.5 fill-[#4CAF50] text-[#195E38]" />
              <span>{home.eyebrow}</span>
            </div>

            <h1 className="pr-home-headline w-full max-w-full text-[32px] sm:text-[46px] xl:text-[50px] leading-[1.12] font-extrabold tracking-[-0.025em] text-[#134B2D] mb-2.5 sm:mb-4">
              <span className="block">{home.headlineLine1}</span>
              <span className="inline-flex items-baseline flex-wrap gap-x-2">
                <span>{home.headlineLine2Prefix}</span>{' '}
                <span className="relative inline-flex items-baseline whitespace-normal text-[#F08A24]">
                  <span>{home.headlineAccent}</span>
                  <svg
                    viewBox="0 0 180 14"
                    fill="none"
                    className="pointer-events-none absolute -bottom-1.5 sm:-bottom-2 left-0 h-2.5 sm:h-3 w-full overflow-visible"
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
                    className="ml-1 sm:ml-1.5 h-5 w-6 sm:h-6 sm:w-7 shrink-0 -translate-y-2 sm:-translate-y-3 overflow-visible"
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

            <p className="text-[14px] sm:text-[16.5px] leading-[1.55] sm:leading-[1.6] text-[#45564D] max-w-[440px] mb-1 sm:mb-7 font-normal">
              {home.description}
            </p>
          </div>

          <div className="pr-home-hero-photo lg:col-span-7 relative lg:-mr-[max(1.5rem,calc((100vw-1380px)/2+1.5rem))] lg:-mt-6">
            <div className="relative w-full h-[210px] sm:h-[340px] lg:h-[390px] overflow-hidden rounded-2xl lg:rounded-none lg:[mask-composite:intersect] lg:[mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.4)_12%,#000_28%),linear-gradient(to_bottom,#000_86%,transparent_100%)] lg:[-webkit-mask-composite:source-in] lg:[-webkit-mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.4)_12%,#000_28%),linear-gradient(to_bottom,#000_86%,transparent_100%)]">
              <img
                src={heroMealImage}
                alt={translate('Traditional meal served on a fresh green banana leaf')}
                fetchPriority="high"
                decoding="async"
                className="w-full h-full object-cover object-[35%_55%]"
              />

              <div className="absolute inset-0 bg-gradient-to-bl from-black/50 via-transparent to-transparent pointer-events-none" />

              <div
                className="absolute top-4 right-4 sm:top-8 sm:right-10 text-right select-none pointer-events-none transform -rotate-3"
                style={{ fontFamily: "'Caveat', cursive" }}
              >
                <p className="text-white text-[15px] sm:text-[18px] leading-[1.08] font-bold drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]">
                  {home.together}
                  <br />
                  {home.forKinder}
                  <br />
                  {home.community}
                </p>
                <svg
                  viewBox="0 0 110 12"
                  fill="none"
                  className="w-20 sm:w-28 h-2.5 sm:h-3 ml-auto mt-0.5"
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
                  className="w-6 h-6 sm:w-8 sm:h-8 ml-auto mr-0.5 sm:mr-1 mt-0.5 sm:mt-1 drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]"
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
          aria-labelledby="choose-role-title"
          className="pr-home-role-grid grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5"
        >
          {roleCards.map(({ id, title, subtitle, bgClass, hoverBgClass, btnBgClass, image, imageAlt }) => (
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
              className={`pr-home-role-card relative ${bgClass} ${hoverBgClass} rounded-[20px] sm:rounded-[24px] p-3.5 sm:p-6 flex flex-col justify-between transition-all duration-200 cursor-pointer group hover:-translate-y-1 hover:shadow-[0_10px_24px_rgba(23,43,33,0.07)] active:scale-[0.98]`}
            >
              {taskCounts[id] > 0 && (
                <span
                  className="absolute right-2.5 top-2.5 sm:right-4 sm:top-4 z-10 inline-flex h-6 min-w-6 sm:h-8 sm:min-w-8 items-center justify-center rounded-full border border-white/80 bg-white px-1.5 sm:px-2 text-[11px] sm:text-[12px] font-extrabold tabular-nums text-[#172B21] shadow-sm"
                  title={`${taskCounts[id]} ${translate('available tasks')}`}
                  aria-label={`${taskCounts[id]} ${translate('available tasks')}`}
                >
                  {taskCounts[id]}
                </span>
              )}

              <div className="pr-home-role-image flex h-[96px] items-center justify-center px-1 pt-0.5 pb-2 sm:h-[156px] sm:pb-3">
                <img
                  src={image}
                  alt={imageAlt}
                  draggable={false}
                  className="h-full w-full max-w-[120px] sm:max-w-[190px] select-none object-contain transition-transform duration-300 ease-out group-hover:scale-[1.045]"
                />
              </div>

              <div className="pr-home-role-copy flex items-end justify-between gap-2 pt-0.5 sm:pt-1">
                <div className="min-w-0 text-left">
                  <h2 className="text-[15px] sm:text-[19px] font-extrabold text-[#172B21] leading-snug truncate">
                    {title}
                  </h2>
                  <p className="text-[11.5px] sm:text-[13px] font-medium text-[#4B5B53] leading-tight mt-0.5 line-clamp-2">
                    {subtitle}
                  </p>
                </div>

                <span
                  className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full ${btnBgClass} text-white flex items-center justify-center shrink-0 shadow-xs transition-transform duration-200 group-hover:translate-x-0.5`}
                >
                  <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5]" />
                </span>
              </div>
            </div>
          ))}
        </section>

       <section className="pr-home-impact bg-[#F4F8F1] dark:bg-[#17231d] border border-[#DDE9D9] dark:border-[#34483c] rounded-[20px] sm:rounded-[24px] px-3 py-3 sm:px-8 sm:py-5 shadow-[0_4px_20px_rgba(23,43,33,0.03)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.18)] flex flex-col lg:flex-row items-center justify-between gap-3 sm:gap-6">
  <div className="w-full lg:w-auto grid !grid-cols-3 gap-1 sm:gap-10 lg:gap-12">
    <div className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-1 sm:gap-3.5 px-1 sm:pr-8 border-r border-[#ECE8DE] dark:border-[#3a4c40]">
      <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-[#EBF5E8] flex items-center justify-center shrink-0">
        <Leaf className="w-4 h-4 sm:w-6 sm:h-6 fill-[#195E38] text-[#195E38]" />
      </div>
      <div>
        <div className="text-[17px] sm:text-[22px] font-extrabold text-[#172B21] dark:text-[#f4f7f4] leading-none">
          {stats.mealsShared}
        </div>
        <div className="text-[10px] sm:text-[12.5px] font-medium text-[#405249] dark:text-[#D6E2D9] mt-0.5 sm:mt-1 leading-tight">
          {home.mealsShared}
        </div>
      </div>
    </div>

    <div className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-1 sm:gap-3.5 px-1 sm:pr-8 border-r border-[#ECE8DE] dark:border-[#3a4c40]">
      <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-[#EBF5E8] flex items-center justify-center shrink-0">
        <Users className="w-4 h-4 sm:w-6 sm:h-6 fill-[#195E38] text-[#195E38]" />
      </div>
      <div>
        <div className="text-[17px] sm:text-[22px] font-extrabold text-[#172B21] dark:text-[#F4F7F4] leading-none">
          {stats.peopleHelped}
        </div>
        <div className="text-[10px] sm:text-[12.5px] font-semibold text-[#405249] dark:text-[#D6E2D9] mt-0.5 sm:mt-1 leading-tight">
          {home.peopleHelped}
        </div>
      </div>
    </div>

    <div className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-1 sm:gap-3.5 px-1">
      <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-[#EBF5E8] flex items-center justify-center shrink-0">
        <Globe className="w-4 h-4 sm:w-6 sm:h-6 text-[#195E38] stroke-[2.2]" />
      </div>
      <div>
        <div className="text-[17px] sm:text-[22px] font-extrabold text-[#172B21] dark:text-[#F4F7F4] leading-none">
          {stats.volunteerHours}
        </div>
        <div className="text-[10px] sm:text-[12.5px] font-semibold text-[#405249] dark:text-[#D6E2D9] mt-0.5 sm:mt-1 leading-tight">
          {stats.volunteerHours === 1 ? 'Volunteer Hour' : home.volunteerHours}
        </div>
      </div>
    </div>
  </div>

  

          <div className="w-full lg:w-auto flex flex-col sm:flex-row items-center justify-between lg:justify-end gap-3 sm:gap-7 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#ECE8DE] dark:border-[#3a4c40]">
            <div
              className="text-center sm:text-right select-none transform -rotate-2"
              style={{ fontFamily: "'Caveat', cursive" }}
            >
              <p className="text-[#195E38] dark:text-[#9bd5ad] text-[22px] sm:text-[26px] leading-[1.02] font-bold">
                {home.smallGestures}
                <br />
                {home.bigImpact}
              </p>
              <svg
                viewBox="0 0 110 10"
                fill="none"
                className="w-20 sm:w-24 h-2.5 mx-auto sm:ml-auto sm:mr-0 mt-0.5"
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
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#195E38] hover:bg-[#13492b] text-white font-semibold text-[13.5px] px-5 py-3 rounded-full shadow-xs transition-all cursor-pointer whitespace-nowrap"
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