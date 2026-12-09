import React, { useId } from 'react';

export type BadgeEmblemKind =
  | 'first-donation'
  | 'first-receive'
  | 'first-delivery'
  | 'first-hub-check'
  | 'streak-day-1'
  | 'streak-2'
  | 'streak-3'
  | 'streak-7'
  | 'cold-chain'
  | 'food-handling'
  | 'tier-hero';

interface GameBadgeEmblemProps {
  id: string;
  earned: boolean;
  size?: number;
  className?: string;
}

interface PaletteSpec {
  outer: string;
  inner: string;
  rim: string;
  ink: string;
  accent: string;
}

const PALETTES: Record<BadgeEmblemKind, PaletteSpec> = {
  'first-donation': {
    outer: '#15693b',
    inner: '#ecfdf3',
    rim: '#4cc38a',
    ink: '#115530',
    accent: '#f59e0b',
  },
  'first-receive': {
    outer: '#0f766e',
    inner: '#f0fdfa',
    rim: '#5eead4',
    ink: '#115e59',
    accent: '#fbbf24',
  },
  'first-delivery': {
    outer: '#1c1a18',
    inner: '#fef3c7',
    rim: '#fbbf24',
    ink: '#1f1b16',
    accent: '#15693b',
  },
  'first-hub-check': {
    outer: '#1e40af',
    inner: '#eff6ff',
    rim: '#93c5fd',
    ink: '#1e3a8a',
    accent: '#22c55e',
  },
  'streak-day-1': {
    outer: '#b45309',
    inner: '#fffbeb',
    rim: '#fcd34d',
    ink: '#92400e',
    accent: '#ea580c',
  },
  'streak-2': {
    outer: '#c2410c',
    inner: '#fff7ed',
    rim: '#fdba74',
    ink: '#9a3412',
    accent: '#fbbf24',
  },
  'streak-3': {
    outer: '#15693b',
    inner: '#fefce8',
    rim: '#facc15',
    ink: '#14532d',
    accent: '#f59e0b',
  },
  'streak-7': {
    outer: '#78350f',
    inner: '#fef08a',
    rim: '#f59e0b',
    ink: '#451a03',
    accent: '#ef4444',
  },
  'cold-chain': {
    outer: '#047857',
    inner: '#ecfdf5',
    rim: '#6ee7b7',
    ink: '#065f46',
    accent: '#0284c7',
  },
  'food-handling': {
    outer: '#166534',
    inner: '#f0fdf4',
    rim: '#86efac',
    ink: '#14532d',
    accent: '#eab308',
  },
  'tier-hero': {
    outer: '#1c1a18',
    inner: '#fde68a',
    rim: '#f59e0b',
    ink: '#1f1b16',
    accent: '#15693b',
  },
};

function renderEmblemGlyph(kind: BadgeEmblemKind, p: PaletteSpec) {
  switch (kind) {
    case 'first-donation':
      return (
        <g>
          {/* Warm food bowl + sprout leaf */}
          <path
            d="M17 30c0 6.2 5 11 11 11s11-4.8 11-11H17Z"
            fill={p.ink}
          />
          <path
            d="M28 28c0-6.5 4.2-10.5 9.5-11-.3 5.8-4 10-9.5 11Z"
            fill={p.outer}
          />
          <path
            d="M28 28c0-4.8-3-8.2-7.2-8.8.4 4.8 3.2 8 7.2 8.8Z"
            fill={p.accent}
          />
          <rect x="21" y="42.5" width="14" height="2.4" rx="1.2" fill={p.ink} opacity="0.7" />
        </g>
      );
    case 'first-receive':
      return (
        <g>
          {/* Plate pass ticket + 4-point star */}
          <rect
            x="16"
            y="20"
            width="24"
            height="16"
            rx="3.5"
            fill={p.outer}
          />
          <circle cx="16" cy="28" r="2.8" fill={p.inner} />
          <circle cx="40" cy="28" r="2.8" fill={p.inner} />
          <path
            d="M28 22.5l1.7 3.7 3.8.5-2.8 2.6.7 3.7-3.4-1.8-3.4 1.8.7-3.7-2.8-2.6 3.8-.5 1.7-3.7Z"
            fill={p.accent}
          />
        </g>
      );
    case 'first-delivery':
      return (
        <g>
          {/* Speed relay wheel + motion wing */}
          <circle cx="29" cy="30" r="9.5" fill="none" stroke={p.ink} strokeWidth="3.2" />
          <circle cx="29" cy="30" r="3" fill={p.accent} />
          <path
            d="M14 23h11l-2.5 3.5H16l-2-3.5Zm2.5 6H24l-2 3.2h-4.5L16.5 29Z"
            fill={p.accent}
          />
          <path d="M29 20.5V16m6.5 6.5 3-3" stroke={p.ink} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    case 'first-hub-check':
      return (
        <g>
          {/* Hub roof + verified shield */}
          <path
            d="M16 26L28 16l12 10v13.5a2 2 0 0 1-2 2H18a2 2 0 0 1-2-2V26Z"
            fill={p.outer}
          />
          <path
            d="M23.5 31.2l3.1 3.1 6.4-6.8"
            fill="none"
            stroke="#fdfbf7"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="28" cy="19.5" r="2" fill={p.rim} />
        </g>
      );
    case 'streak-day-1':
      return (
        <g>
          {/* Crisp flame spark */}
          <path
            d="M29 15c1.5 5.5 7 7.8 7 14a8 8 0 1 1-16 0c0-3.4 1.7-6.4 4.2-8.4.4 2.4 1.8 3.6 3.2 4.1-.2-3.7 0-6.8 1.6-9.7Z"
            fill={p.accent}
          />
          <path
            d="M28.5 26.5c1.2 2.4 3 3.5 3 6.2a3.5 3.5 0 1 1-7 0c0-2 1.2-3.5 4-6.2Z"
            fill={p.rim}
          />
        </g>
      );
    case 'streak-2':
      return (
        <g>
          {/* Twin interlocking flames */}
          <path
            d="M23.5 18c1.4 4.2 5 6 5 10.6a6 6 0 1 1-12 0c0-2.6 1.2-4.8 3.1-6.4.4 1.8 1.3 2.7 2.4 3.1-.1-2.7 0-4.9 1.5-7.3Z"
            fill={p.ink}
          />
          <path
            d="M34 15.5c1.6 4.8 5.5 6.8 5.5 12a6.8 6.8 0 1 1-13.5 0c0-2.8 1.4-5.4 3.6-7.2.4 2 1.4 3.1 2.7 3.5-.1-3 0-5.5 1.7-8.3Z"
            fill={p.accent}
          />
        </g>
      );
    case 'streak-3':
      return (
        <g>
          {/* Crowned 3-star constellation */}
          <path
            d="M28 15l2.3 5 5.4.7-4 3.8 1 5.4-4.7-2.6-4.7 2.6 1-5.4-4-3.8 5.4-.7L28 15Z"
            fill={p.accent}
          />
          <circle cx="19" cy="36" r="2.7" fill={p.outer} />
          <circle cx="28" cy="38.5" r="3.2" fill={p.outer} />
          <circle cx="37" cy="36" r="2.7" fill={p.outer} />
        </g>
      );
    case 'streak-7':
      return (
        <g>
          {/* Golden Crown + Inner Flame */}
          <path
            d="M16 35l2.2-13.5 5.8 5.5 4-7.5 4 7.5 5.8-5.5L40 35H16Z"
            fill={p.outer}
          />
          <rect x="16" y="36.5" width="24" height="3.2" rx="1.6" fill={p.ink} />
          <circle cx="28" cy="30" r="3" fill={p.accent} />
        </g>
      );
    case 'cold-chain':
      return (
        <g>
          {/* Timekeeper Shield + Clock Arc */}
          <path
            d="M28 15.5l10 4v8.2c0 6.1-4.1 11.4-10 13.8-5.9-2.4-10-7.7-10-13.8v-8.2l10-4Z"
            fill={p.outer}
          />
          <circle cx="28" cy="27.5" r="5.5" fill="none" stroke="#fdfbf7" strokeWidth="2.2" />
          <path
            d="M28 24.5v3.2l2.4 1.6"
            fill="none"
            stroke={p.rim}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>
      );
    case 'food-handling':
      return (
        <g>
          {/* Hygiene Ribbon Star Seal */}
          <circle cx="28" cy="26" r="9.5" fill={p.outer} />
          <path
            d="M23.5 26l3 3 6-6.2"
            fill="none"
            stroke="#fdfbf7"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M22.5 34.5l-2.2 7.5 5.2-2.6 2.5 2.6v-6.8m5.5-.7l2.2 7.5-5.2-2.6-2.5 2.6v-6.8" fill={p.accent} />
        </g>
      );
    case 'tier-hero':
    default:
      return (
        <g>
          <path
            d="M28 15l3.3 6.8 7.5 1.1-5.4 5.2 1.3 7.4L28 32l-6.7 3.5 1.3-7.4-5.4-5.2 7.5-1.1L28 15Z"
            fill={p.accent}
          />
        </g>
      );
  }
}

export const GameBadgeEmblem: React.FC<GameBadgeEmblemProps> = ({
  id,
  earned,
  size = 52,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const kind: BadgeEmblemKind = id in PALETTES ? (id as BadgeEmblemKind) : 'tier-hero';
  const palette = PALETTES[kind];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${earned ? 'drop-shadow-[0_4px_10px_rgba(24,24,27,0.14)]' : 'opacity-55 grayscale-[65%]'} ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-outer`} x1="6" y1="4" x2="50" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={earned ? palette.rim : '#ded7ca'} />
          <stop offset="100%" stopColor={earned ? palette.outer : '#b7afa1'} />
        </linearGradient>
        <linearGradient id={`${uid}-inner`} x1="10" y1="8" x2="46" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor={earned ? palette.inner : '#ebe4d8'} />
        </linearGradient>
      </defs>

      {/* Smooth rounded-facet octagonal medallion crest */}
      <path
        d="M19.2 4.6a4 4 0 0 1 2.8-1.1h12a4 4 0 0 1 2.8 1.1l14.6 14.6a4 4 0 0 1 1.1 2.8v12a4 4 0 0 1-1.1 2.8L36.8 51.4a4 4 0 0 1-2.8 1.1H22a4 4 0 0 1-2.8-1.1L4.6 36.8a4 4 0 0 1-1.1-2.8V22a4 4 0 0 1 1.1-2.8L19.2 4.6Z"
        fill={`url(#${uid}-outer)`}
      />
      <path
        d="M20.8 8.3a3 3 0 0 1 2.1-.9h10.2a3 3 0 0 1 2.1.9l12.5 12.5a3 3 0 0 1 .9 2.1v10.2a3 3 0 0 1-.9 2.1L35.2 47.7a3 3 0 0 1-2.1.9H22.9a3 3 0 0 1-2.1-.9L8.3 35.2a3 3 0 0 1-.9-2.1V22.9a3 3 0 0 1 .9-2.1L20.8 8.3Z"
        fill={`url(#${uid}-inner)`}
        stroke={earned ? palette.rim : '#b6ae9f'}
        strokeWidth="1.8"
      />
      {/* Top specular glass glint */}
      {earned && (
        <path
          d="M21.5 10.6h13l4.6 4.2H16.9l4.6-4.2Z"
          fill="#ffffff"
          opacity="0.72"
        />
      )}
      {renderEmblemGlyph(kind, earned ? palette : {
        outer: '#8c8376',
        inner: '#efe9df',
        rim: '#c4bcb0',
        ink: '#6e665b',
        accent: '#8c8376',
      })}
    </svg>
  );
};
