import React, { useState } from 'react';
import {
  Home,
  Info,
  Trophy,
  BarChart2,
  Globe,
  ChevronDown,
  User,
  SlidersHorizontal,
  Leaf,
  Heart,
  ArrowRight,
  Play,
  Users,
} from 'lucide-react';

export type UserRole = 'donor' | 'volunteer' | 'hub' | 'recipient';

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
  stats?: {
    mealsShared: number;
    peopleHelped: number;
    volunteerHours: number;
  };
}

/* ============================================================================
   CUSTOM VECTOR ILLUSTRATIONS (Pixel-matched to reference)
   ============================================================================ */

const BrandLogoSVG = () => (
  <svg viewBox="0 0 48 48" className="w-11 h-11 shrink-0 rounded-xl overflow-hidden shadow-xs">
    <defs>
      <linearGradient id="logoBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#65B741" />
        <stop offset="100%" stopColor="#1B5E3A" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="12" fill="url(#logoBg)" />
    {/* Warm orange/yellow accent swooshes */}
    <path d="M0 32 C12 28, 22 36, 30 48 L0 48 Z" fill="#F58220" />
    <path d="M16 48 C22 38, 34 34, 48 38 L48 48 Z" fill="#FBB03B" opacity="0.9" />
    {/* Stylized white bowl / leaf relay */}
    <path d="M12 24 C12 31, 36 31, 36 24 Z" fill="#FFFFFF" />
    <path
      d="M23 22 C23 15, 31 12, 35 14 C34 20, 28 23, 23 22 Z"
      fill="#D9F2B4"
    />
    <path
      d="M16 19 C19 16, 23 17, 24 21"
      stroke="#FFFFFF"
      strokeWidth="2.2"
      strokeLinecap="round"
      fill="none"
    />
  </svg>
);

const ShareFoodIllustration = () => (
  <svg viewBox="0 0 220 115" className="w-48 h-26 mx-auto overflow-visible">
    {/* Radiating motion lines */}
    <g stroke="#1B5E3A" strokeWidth="2.2" strokeLinecap="round">
      <line x1="78" y1="22" x2="70" y2="12" />
      <line x1="65" y1="30" x2="54" y2="26" />
      <line x1="142" y1="22" x2="150" y2="12" />
      <line x1="155" y1="30" x2="166" y2="26" />
    </g>
    {/* Left Hand */}
    <path
      d="M24 64 L62 66 C70 66, 76 70, 82 75 L76 83 C66 81, 56 80, 44 79 L24 77 Z"
      fill="#E89B6C"
    />
    <path
      d="M58 66 C65 65, 72 67, 77 70"
      stroke="#C97A4B"
      strokeWidth="1.5"
      fill="none"
    />
    {/* Right Hand */}
    <path
      d="M196 64 L158 66 C150 66, 144 70, 138 75 L144 83 C154 81, 164 80, 176 79 L196 77 Z"
      fill="#E89B6C"
    />
    {/* Cardboard Box - Top Flaps & Body */}
    <polygon points="110,10 152,22 110,36 68,22" fill="#E3B376" stroke="#8C5828" strokeWidth="1.2" />
    <polygon points="68,22 110,36 110,76 68,60" fill="#D49B54" stroke="#8C5828" strokeWidth="1.2" />
    <polygon points="152,22 110,36 110,76 152,60" fill="#C2863E" stroke="#8C5828" strokeWidth="1.2" />
    {/* Box Tape */}
    <polygon points="89,16 131,29 124,32 82,19" fill="#F3D5A5" opacity="0.85" />
    {/* Front supporting fingers */}
    <path
      d="M72 72 C78 70, 88 73, 92 78 C86 82, 76 81, 70 77 Z"
      fill="#F0A87B"
      stroke="#C97A4B"
      strokeWidth="1"
    />
    <path
      d="M148 72 C142 70, 132 73, 128 78 C134 82, 144 81, 150 77 Z"
      fill="#F0A87B"
      stroke="#C97A4B"
      strokeWidth="1"
    />
  </svg>
);

const DeliverFoodIllustration = () => (
  <svg viewBox="0 0 220 115" className="w-48 h-26 mx-auto overflow-visible">
    {/* Speed lines behind */}
    <g stroke="#D97724" strokeWidth="2" strokeLinecap="round" opacity="0.75">
      <line x1="36" y1="58" x2="54" y2="58" />
      <line x1="28" y1="68" x2="50" y2="68" />
      <line x1="42" y1="78" x2="56" y2="78" />
    </g>
    {/* Spark lines front right */}
    <g stroke="#D97724" strokeWidth="2" strokeLinecap="round">
      <line x1="164" y1="22" x2="170" y2="12" />
      <line x1="171" y1="27" x2="180" y2="20" />
      <line x1="174" y1="34" x2="184" y2="32" />
    </g>
    {/* Shadow under scooter */}
    <ellipse cx="115" cy="96" rx="54" ry="5" fill="#E5C8A8" />
    {/* Wheels */}
    <g>
      <circle cx="78" cy="83" r="13" fill="#263238" />
      <circle cx="78" cy="83" r="6" fill="#CFD8DC" />
      <circle cx="152" cy="83" r="13" fill="#263238" />
      <circle cx="152" cy="83" r="6" fill="#CFD8DC" />
    </g>
    {/* Delivery Box on Back */}
    <rect x="57" y="42" width="28" height="26" rx="3" fill="#2E7D32" stroke="#1B5E20" strokeWidth="1.5" />
    {/* Leaf icon on delivery box */}
    <path d="M67 57 C67 51, 74 49, 77 51 C76 56, 71 58, 67 57 Z" fill="#A5D6A7" />
    {/* Scooter Body */}
    <path
      d="M64 76 L92 76 L104 84 L132 84 L142 54 L132 42 L124 42 L128 56 L116 74 L94 74 L86 68 L64 68 Z"
      fill="#F59E0B"
      stroke="#B45309"
      strokeWidth="1.2"
    />
    {/* Front Fender */}
    <path d="M138 78 C144 68, 158 68, 162 78 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="1.2" />
    {/* Rider Legs & Pants */}
    <path d="M102 56 L118 58 L122 80 L113 80 L110 65 L98 63 Z" fill="#2E4053" />
    {/* Rider Torso (Green Jacket) */}
    <path d="M98 34 L112 34 L116 57 L96 57 Z" fill="#388E3C" />
    {/* Rider Arm */}
    <path d="M108 38 L131 46 L129 51 L105 44 Z" fill="#4CAF50" />
    {/* Rider Head & Cap */}
    <circle cx="106" cy="24" r="7" fill="#E89B6C" />
    <path d="M99 22 C99 16, 113 16, 113 22 L119 23 L99 23 Z" fill="#2E7D32" />
  </svg>
);

const HelpAtHubIllustration = () => (
  <svg viewBox="0 0 220 115" className="w-48 h-26 mx-auto overflow-visible">
    {/* Ground Base */}
    <rect x="28" y="92" width="164" height="5" rx="2.5" fill="#90A4AE" />
    {/* Left & Right Trees */}
    <g>
      <rect x="42" y="78" width="4" height="14" fill="#6D4C41" />
      <circle cx="44" cy="70" r="11" fill="#66BB6A" />
      <rect x="174" y="78" width="4" height="14" fill="#6D4C41" />
      <circle cx="176" cy="70" r="11" fill="#66BB6A" />
    </g>
    {/* Main Building Walls */}
    <rect x="54" y="46" width="112" height="46" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="1.2" />
    {/* Roof */}
    <polygon points="48,47 110,16 172,47" fill="#455A64" />
    <polygon points="55,47 110,20 165,47" fill="#546E7A" />
    {/* Center Gable */}
    <polygon points="88,47 110,27 132,47" fill="#ECEFF1" stroke="#455A64" strokeWidth="2" />
    {/* Green Heart-Leaf Emblem in Gable */}
    <circle cx="110" cy="40" r="8" fill="#1B5E3A" />
    <path d="M107 42 C107 38, 112 36, 114 38 C113 41, 110 43, 107 42 Z" fill="#A5D6A7" />
    {/* Center Wooden Double Door */}
    <rect x="99" y="64" width="22" height="28" fill="#8D6E63" stroke="#5D4037" strokeWidth="1.2" />
    <line x1="110" y1="64" x2="110" y2="92" stroke="#5D4037" strokeWidth="1.2" />
    {/* Windows (2 left, 2 right) */}
    {[62, 79, 129, 146].map((wx) => (
      <g key={wx}>
        <rect x={wx} y="63" width="12" height="14" fill="#B3E5FC" stroke="#546E7A" strokeWidth="1.2" />
        <line x1={wx + 6} y1="63" x2={wx + 6} y2="77" stroke="#546E7A" strokeWidth="1" />
        <line x1={wx} y1="70" x2={wx + 12} y2="70" stroke="#546E7A" strokeWidth="1" />
        {/* Window flower box */}
        <rect x={wx - 1} y="77" width="14" height="4" rx="1" fill="#4CAF50" />
      </g>
    ))}
  </svg>
);

const FindMealIllustration = () => (
  <svg viewBox="0 0 220 115" className="w-48 h-26 mx-auto overflow-visible">
    {/* Shadow */}
    <ellipse cx="110" cy="94" rx="46" ry="6" fill="#DCE7C8" />
    {/* Background leafy herbs */}
    <path d="M66 44 C56 32, 62 22, 74 34 Z" fill="#689F38" />
    <path d="M76 38 C70 24, 80 18, 86 32 Z" fill="#8BC34A" />
    <path d="M154 44 C164 32, 158 22, 146 34 Z" fill="#689F38" />
    <path d="M144 38 C150 24, 140 18, 134 32 Z" fill="#8BC34A" />
    {/* Golden Curry / Stew Mound */}
    <path d="M66 48 C72 26, 148 26, 154 48 Z" fill="#E67E22" />
    {/* Curry chunks & veggies */}
    <circle cx="92" cy="40" r="8" fill="#F39C12" />
    <circle cx="112" cy="36" r="9" fill="#D35400" />
    <circle cx="130" cy="41" r="7" fill="#F1C40F" />
    <circle cx="80" cy="44" r="6" fill="#E74C3C" />
    <circle cx="122" cy="45" r="6" fill="#27AE60" />
    <circle cx="102" cy="44" r="6" fill="#2ECC71" />
    {/* White Ceramic Bowl */}
    <path
      d="M62 48 L158 48 C155 78, 134 90, 110 90 C86 90, 65 78, 62 48 Z"
      fill="#F8FAFC"
      stroke="#CBD5E1"
      strokeWidth="1.5"
    />
    {/* Bowl Rim & Subtle Shading */}
    <ellipse cx="110" cy="48" rx="48" ry="6" fill="none" stroke="#E2E8F0" strokeWidth="2" />
    <path d="M88 90 L132 90 L128 94 L92 94 Z" fill="#E2E8F0" />
  </svg>
);

/* ============================================================================
   MAIN COMPONENT (Named + Default Export)
   ============================================================================ */

export function RoleSelectorScreen({
  onSelectRole,
  onNavigate,
  onOpenAbout,
  onOpenLeaderboard,
  onOpenImpact,
  onOpenSettings,
  onOpenHowItWorks,
  guestId,
  currentUser,
  language,
  onLanguageChange,
  stats = {
    mealsShared: 0,
    peopleHelped: 0,
    volunteerHours: 0,
  },
}: RoleSelectorScreenProps) {
  const [activeNav, setActiveNav] = useState<'Home' | 'About' | 'Leaderboard' | 'Impact'>('Home');
  const [internalLang, setInternalLang] = useState<'EN' | 'SI' | 'TA'>('EN');
  const [showLangMenu, setShowLangMenu] = useState(false);

  const displayLang = (language?.toUpperCase() as 'EN' | 'SI' | 'TA') || internalLang;
  const displayGuest = currentUser?.name || guestId || 'Guest #3570';

  const handleNavClick = (tab: 'Home' | 'About' | 'Leaderboard' | 'Impact') => {
    setActiveNav(tab);
    onNavigate?.(tab.toLowerCase());
    if (tab === 'About') onOpenAbout?.();
    if (tab === 'Leaderboard') onOpenLeaderboard?.();
    if (tab === 'Impact') onOpenImpact?.();
  };

  const handleLangSelect = (code: 'EN' | 'SI' | 'TA') => {
    setInternalLang(code);
    onLanguageChange?.(code.toLowerCase());
    setShowLangMenu(false);
  };

  const roleCards: Array<{
    id: UserRole;
    title: string;
    subtitle: string;
    bgClass: string;
    hoverBgClass: string;
    btnBgClass: string;
    Illustration: React.FC;
  }> = [
    {
      id: 'donor',
      title: 'Share Food',
      subtitle: 'Donate your surplus food',
      bgClass: 'bg-[#E3F3DF]',
      hoverBgClass: 'hover:bg-[#d8eed2]',
      btnBgClass: 'bg-[#195E38] hover:bg-[#13492b]',
      Illustration: ShareFoodIllustration,
    },
    {
      id: 'volunteer',
      title: 'Deliver Food',
      subtitle: 'Be a volunteer',
      bgClass: 'bg-[#FBEAD8]',
      hoverBgClass: 'hover:bg-[#f7e0c7]',
      btnBgClass: 'bg-[#F08A24] hover:bg-[#d97716]',
      Illustration: DeliverFoodIllustration,
    },
    {
      id: 'hub',
      title: 'Help at a Hub',
      subtitle: 'Verify & distribute',
      bgClass: 'bg-[#E6ECFB]',
      hoverBgClass: 'hover:bg-[#d8e2f8]',
      btnBgClass: 'bg-[#5B45F8] hover:bg-[#4934e0]',
      Illustration: HelpAtHubIllustration,
    },
    {
      id: 'recipient',
      title: 'Find a Meal',
      subtitle: 'Get food near you',
      bgClass: 'bg-[#EEF6D8]',
      hoverBgClass: 'hover:bg-[#e4f0c5]',
      btnBgClass: 'bg-[#7FB414] hover:bg-[#6c9b0f]',
      Illustration: FindMealIllustration,
    },
  ];

  return (
    <div
      className="min-h-screen w-full bg-[#FBF9F4] text-[#172B21] flex flex-col justify-between selection:bg-[#195E38] selection:text-white"
      style={{ fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif" }}
    >
      {/* =====================================================================
          TOP NAVIGATION BAR
         ===================================================================== */}
      <header className="w-full max-w-[1380px] mx-auto px-4 sm:px-8 pt-5 pb-3 flex flex-wrap items-center justify-between gap-4">
        {/* Left: Logo + Brand Title */}
        <div
          onClick={() => handleNavClick('Home')}
          className="flex items-center gap-3 cursor-pointer select-none"
        >
          <BrandLogoSVG />
          <div className="flex flex-col">
            <div className="text-[22px] leading-tight font-extrabold tracking-tight">
              <span className="text-[#195E38]">Plate </span>
              <span className="text-[#F08A24]">Relay</span>
            </div>
            <span className="text-[11.5px] font-medium text-[#5C6B63] tracking-wide">
              Share • Care • Nourish
            </span>
          </div>
        </div>

        {/* Center: Navigation Links */}
        <nav className="order-3 lg:order-2 w-full lg:w-auto flex items-center justify-center gap-1 sm:gap-2 overflow-x-auto py-1">
          {[
            { id: 'Home' as const, icon: Home, label: 'Home' },
            { id: 'About' as const, icon: Info, label: 'About' },
            { id: 'Leaderboard' as const, icon: Trophy, label: 'Leaderboard' },
            { id: 'Impact' as const, icon: BarChart2, label: 'Impact' },
          ].map(({ id, icon: Icon, label }) => {
            const isActive = activeNav === id;
            return (
              <button
                key={id}
                onClick={() => handleNavClick(id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-[13.5px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#195E38] text-white shadow-xs'
                    : 'text-[#33443B] hover:bg-[#EFECE4]'
                }`}
              >
                <Icon className="w-4 h-4 stroke-[2.2]" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Language, Guest Pill, Settings */}
        <div className="order-2 lg:order-3 flex items-center gap-2.5 sm:gap-3">
          {/* Language Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowLangMenu((prev) => !prev)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[13px] font-semibold text-[#2E3D35] hover:bg-[#EFECE4] transition-colors cursor-pointer"
            >
              <Globe className="w-4 h-4 text-[#4B5B53]" />
              <span>{displayLang}</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#4B5B53]" />
            </button>
            {showLangMenu && (
              <div className="absolute right-0 mt-1.5 w-24 bg-white border border-[#E6E2D8] rounded-xl shadow-lg py-1 z-30">
                {(['EN', 'SI', 'TA'] as const).map((code) => (
                  <button
                    key={code}
                    onClick={() => handleLangSelect(code)}
                    className={`w-full text-left px-3 py-1.5 text-xs font-semibold hover:bg-[#F5F2EA] ${
                      displayLang === code ? 'text-[#195E38]' : 'text-[#33443B]'
                    }`}
                  >
                    {code === 'EN' ? 'English' : code === 'SI' ? 'සිංහල' : 'தமிழ்'}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Guest Pill */}
          <div className="flex items-center gap-2 bg-white border border-[#E6E2D8] px-3.5 py-1.5 rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <span className="w-5 h-5 rounded-full bg-[#1F3A2E] text-white flex items-center justify-center">
              <User className="w-3 h-3" />
            </span>
            <span className="text-[13px] font-semibold text-[#1F3A2E]">{displayGuest}</span>
          </div>

          {/* Settings Button */}
          <button
            onClick={() => {
              onNavigate?.('settings');
              onOpenSettings?.();
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[13px] font-semibold text-[#2E3D35] hover:bg-[#EFECE4] transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#4B5B53]" />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </header>

      {/* =====================================================================
          MAIN CONTENT CONTAINER
         ===================================================================== */}
      <main className="w-full max-w-[1380px] mx-auto px-4 sm:px-8 py-4 sm:py-6 flex-1 flex flex-col justify-center gap-6">
        {/* -------------------------------------------------------------------
            HERO SECTION (2-Column Asymmetric Split)
           ------------------------------------------------------------------- */}
        <section className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-6">
          {/* Left Copy Column (5 cols on lg) */}
          <div className="lg:col-span-5 flex flex-col items-start">
            {/* Pill Badge */}
            <div className="inline-flex items-center gap-2 bg-[#E6F2E2] text-[#195E38] px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold mb-5">
              <Leaf className="w-3.5 h-3.5 fill-[#4CAF50] text-[#195E38]" />
              <span>A Zero Food Waste Community</span>
            </div>

            {/* Hero Headline */}
            <h1 className="text-[38px] sm:text-[46px] xl:text-[50px] leading-[1.12] font-extrabold tracking-[-0.025em] text-[#134B2D] mb-4">
              <span className="block whitespace-nowrap">Good Food Deserves</span>
              <span className="inline-flex items-baseline flex-wrap gap-x-2.5">
                <span>a Second</span>
                <span className="relative inline-block text-[#F08A24]">
                  Chance
                  {/* Hand-drawn orange underline */}
                  <svg
                    viewBox="0 0 180 14"
                    fill="none"
                    className="absolute -bottom-2 left-0 w-full h-3 overflow-visible"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M3 9.5C52 3.5 126 3.5 177 9.5"
                      stroke="#F08A24"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                  </svg>
                  {/* Three golden burst rays at top-right */}
                  <svg
                    viewBox="0 0 36 32"
                    fill="none"
                    className="w-8 h-7 absolute -top-9 -right-10 hidden sm:block"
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

            {/* Hero Subtext */}
            <p className="text-[15.5px] sm:text-[16.5px] leading-[1.6] text-[#45564D] max-w-[440px] mb-7 font-normal">
              Share surplus food, help those in need, and build a hunger-free
              community together.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-wrap items-center gap-4">
              <button
                onClick={() => onSelectRole?.('donor')}
                className="inline-flex items-center gap-2.5 bg-[#195E38] hover:bg-[#13492b] text-white font-semibold text-[14.5px] px-6 py-3.5 rounded-full shadow-[0_6px_16px_rgba(25,94,56,0.22)] transition-all cursor-pointer active:scale-[0.99]"
              >
                <Heart className="w-4 h-4 fill-white text-white" />
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4 stroke-[2.4]" />
              </button>

              <button
                onClick={() => {
                  onNavigate?.('how-it-works');
                  onOpenHowItWorks?.();
                }}
                className="inline-flex items-center gap-3 text-[#1F3228] hover:text-[#195E38] font-semibold text-[14.5px] py-2 pr-3 rounded-full transition-colors cursor-pointer group"
              >
                <span className="w-10 h-10 rounded-full bg-white border border-[#E2DFD5] shadow-xs flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Play className="w-3.5 h-3.5 fill-[#195E38] text-[#195E38] ml-0.5" />
                </span>
                <span>Watch How It Works</span>
              </button>
            </div>
          </div>

          {/* Right Hero Image Container (7 cols on lg) */}
          <div className="lg:col-span-7 relative">
            <div className="relative w-full h-[270px] sm:h-[330px] lg:h-[345px] rounded-[28px] overflow-hidden shadow-[0_14px_34px_rgba(23,43,33,0.12)] bg-[#3D2B1F]">
              {/* Traditional Banana Leaf Meal Photo */}
              <img
                src="https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=1400&q=85"
                alt="Traditional meal served on a fresh green banana leaf"
                className="w-full h-full object-cover object-center scale-[1.01]"
              />
              {/* Subtle vignette on top-right so handwritten overlay pops */}
              <div className="absolute inset-0 bg-gradient-to-bl from-black/55 via-black/10 to-transparent pointer-events-none" />

              {/* Handwritten Overlay Badge (Top Right) */}
              <div
                className="absolute top-4 right-5 sm:top-6 sm:right-7 text-right select-none pointer-events-none transform -rotate-3"
                style={{ fontFamily: "'Caveat', cursive" }}
              >
                <p className="text-white text-[22px] sm:text-[26px] leading-[1.05] font-bold drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]">
                  Together
                  <br />
                  for a kinder
                  <br />
                  community
                </p>
                {/* Curved white underline */}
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
                {/* Hand-drawn white heart */}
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

        {/* -------------------------------------------------------------------
            4-CARD ROLE SELECTION GRID
           ------------------------------------------------------------------- */}
        <section
          aria-label="Choose your role"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
        >
          {roleCards.map(({ id, title, subtitle, bgClass, hoverBgClass, btnBgClass, Illustration }) => (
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
              className={`${bgClass} ${hoverBgClass} rounded-[24px] p-5 sm:p-6 flex flex-col justify-between transition-all duration-200 cursor-pointer group hover:-translate-y-1 hover:shadow-[0_10px_24px_rgba(23,43,33,0.07)]`}
            >
              {/* Top Custom Illustration */}
              <div className="pt-1 pb-4 flex items-center justify-center">
                <Illustration />
              </div>

              {/* Bottom Text + Circular Action Button */}
              <div className="flex items-end justify-between gap-3 pt-1">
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

        {/* -------------------------------------------------------------------
            BOTTOM COMMUNITY IMPACT & STATS BAR
           ------------------------------------------------------------------- */}
        <section className="bg-white border border-[#ECE8DE] rounded-[24px] px-6 py-4 sm:px-8 sm:py-5 shadow-[0_4px_20px_rgba(23,43,33,0.03)] flex flex-col lg:flex-row items-center justify-between gap-6">
          {/* 3 Metric Blocks */}
          <div className="w-full lg:w-auto grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-10 lg:gap-12">
            {/* Stat 1: Meals Shared */}
            <div className="flex items-center gap-3.5 sm:pr-8 sm:border-r sm:border-[#ECE8DE]">
              <div className="w-11 h-11 rounded-2xl bg-[#EBF5E8] flex items-center justify-center shrink-0">
                <Leaf className="w-6 h-6 fill-[#195E38] text-[#195E38]" />
              </div>
              <div>
                <div className="text-[22px] font-extrabold text-[#172B21] leading-none">
                  {stats.mealsShared}
                </div>
                <div className="text-[12.5px] font-medium text-[#5C6B63] mt-1">
                  Meals Shared
                </div>
              </div>
            </div>

            {/* Stat 2: People Helped */}
            <div className="flex items-center gap-3.5 sm:pr-8 sm:border-r sm:border-[#ECE8DE]">
              <div className="w-11 h-11 rounded-2xl bg-[#EBF5E8] flex items-center justify-center shrink-0">
                <Users className="w-6 h-6 fill-[#195E38] text-[#195E38]" />
              </div>
              <div>
                <div className="text-[22px] font-extrabold text-[#172B21] leading-none">
                  {stats.peopleHelped}
                </div>
                <div className="text-[12.5px] font-medium text-[#5C6B63] mt-1">
                  People Helped
                </div>
              </div>
            </div>

            {/* Stat 3: Volunteer Hours */}
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#EBF5E8] flex items-center justify-center shrink-0">
                <Globe className="w-6 h-6 text-[#195E38] stroke-[2.2]" />
              </div>
              <div>
                <div className="text-[22px] font-extrabold text-[#172B21] leading-none">
                  {stats.volunteerHours}
                </div>
                <div className="text-[12.5px] font-medium text-[#5C6B63] mt-1">
                  Volunteer Hours
                </div>
              </div>
            </div>
          </div>

          {/* Right: Handwritten Tagline + CTA Button */}
          <div className="w-full lg:w-auto flex flex-col sm:flex-row items-center justify-between lg:justify-end gap-5 sm:gap-7 pt-4 lg:pt-0 border-t lg:border-t-0 border-[#ECE8DE]">
            <div
              className="text-center sm:text-right select-none transform -rotate-2"
              style={{ fontFamily: "'Caveat', cursive" }}
            >
              <p className="text-[#195E38] text-[24px] sm:text-[26px] leading-[1.02] font-bold">
                Small gestures.
                <br />
                Big impact.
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
              onClick={() => handleNavClick('Impact')}
              className="inline-flex items-center gap-2 bg-[#195E38] hover:bg-[#13492b] text-white font-semibold text-[13.5px] px-5 py-3 rounded-full shadow-xs transition-all cursor-pointer whitespace-nowrap"
            >
              <span>View Community Impact</span>
              <ArrowRight className="w-4 h-4 stroke-[2.3]" />
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}

export default RoleSelectorScreen;