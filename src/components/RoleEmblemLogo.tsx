import React, { useId } from 'react';
import type { OperationalRole } from './RoleSelectorScreen';

export type RoleEmblemId = OperationalRole | 'trust';

interface RoleEmblemLogoProps {
  role: RoleEmblemId;
  size?: number;
  className?: string;
}

/**
 * Refined vector emblem marks matching Plate Relay's visual system:
 * - donor: Rounded emerald hexagon crest with cloche dome & celebratory burst
 * - volunteer: Glossy platinum badge with balanced road relay bike & speed arcs
 * - hub: Midnight obsidian badge with sculpted caring hands cradling the Hub house
 * - neighbour: Brushed-silver hexagon crest with cupped hand & radiant green star
 * - trust: Circular double-ring engraved handshake seal
 */
export const RoleEmblemLogo: React.FC<RoleEmblemLogoProps> = ({
  role,
  size = 64,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');

  switch (role) {
    case 'donor':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 80 80"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`${uid}-bg`} x1="16" y1="6" x2="64" y2="74" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F5FFF8" />
              <stop offset="100%" stopColor="#D7F7E3" />
            </linearGradient>
            <linearGradient id={`${uid}-dome`} x1="24" y1="24" x2="56" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#DCF7E6" />
            </linearGradient>
            <linearGradient id={`${uid}-rays`} x1="18" y1="12" x2="60" y2="26" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FF6B2C" />
              <stop offset="100%" stopColor="#E65100" />
            </linearGradient>
          </defs>

          {/* True rounded-corner hexagon crest */}
          <path
            d="M36.5 6.8a7 7 0 0 1 7 0l22.1 12.8a7 7 0 0 1 3.5 6.1v25.6a7 7 0 0 1-3.5 6.1L43.5 70.2a7 7 0 0 1-7 0L14.4 57.4a7 7 0 0 1-3.5-6.1V25.7a7 7 0 0 1 3.5-6.1L36.5 6.8Z"
            fill={`url(#${uid}-bg)`}
            stroke="#0F6A3C"
            strokeWidth="3.4"
          />
          <path
            d="M37.4 10.6a5.2 5.2 0 0 1 5.2 0l19.4 11.2a5.2 5.2 0 0 1 2.6 4.5v22.4a5.2 5.2 0 0 1-2.6 4.5L42.6 64.4a5.2 5.2 0 0 1-5.2 0L18 53.2a5.2 5.2 0 0 1-2.6-4.5V26.3a5.2 5.2 0 0 1 2.6-4.5l19.4-11.2Z"
            stroke="#FFFFFF"
            strokeOpacity="0.8"
            strokeWidth="1.2"
          />

          <g transform="rotate(-10 40 42)">
            {/* Clean celebratory rays */}
            <path d="M23.5 23.2 19 16.8l3.1-1.5 3.6 6.8-2.2 1.1Z" fill={`url(#${uid}-rays)`} />
            <path d="M30.5 20.2 28.6 13.6l3.3-.7.8 6.8-2.2.5Z" fill={`url(#${uid}-rays)`} />
            <path d="M49.2 20.2l2.6-6.4 3.1 1.3-3.4 6.1-2.3-1Z" fill={`url(#${uid}-rays)`} />
            <path d="M55 24.4l5.2-3.9 1.8 2.6-5.5 3.1-1.5-1.8Z" fill={`url(#${uid}-rays)`} />

            {/* Handle knob + highlight */}
            <circle cx="40" cy="23.8" r="3.3" fill="#0F6A3C" />
            <circle cx="38.9" cy="22.8" r="1.1" fill="#FFFFFF" opacity="0.85" />

            {/* Sculpted cloche dome */}
            <path
              d="M21.5 41.2c0-9.6 8.3-15.6 18.5-15.6s18.5 6 18.5 15.6H21.5Z"
              fill={`url(#${uid}-dome)`}
              stroke="#0F6A3C"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d="M25.6 38c1.4-4.8 4.8-7.8 9.6-9"
              stroke="#14B15C"
              strokeWidth="2.3"
              strokeLinecap="round"
            />
            {/* Refined shade hatch lines */}
            <path
              d="M47 29.8l4.5 1.3M48.8 33l5.5 1.4M50.2 36.2l5 1.1"
              stroke="#0F6A3C"
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity="0.55"
            />

            {/* Rim & serving dish */}
            <rect x="19" y="40.2" width="42" height="3.2" rx="1.6" fill="#0F6A3C" />
            <path
              d="M17.5 46.2c6.5 3.6 38.5 3.6 45 0-2.5 5.4-42.5 5.4-45 0Z"
              fill="#0F6A3C"
            />
            <ellipse cx="40" cy="46.9" rx="16.5" ry="1.4" fill="#DCFCE7" opacity="0.85" />

            {/* Motion speed arcs */}
            <path
              d="M34.5 54.6c5.8 1 12.8.2 17.8-2.4M39.5 58c4.6.5 9.6-.4 13.4-2.4"
              stroke="#14B15C"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        </svg>
      );

    case 'volunteer':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 80 80"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`${uid}-bg`} x1="10" y1="6" x2="70" y2="74" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#E6EDF4" />
            </linearGradient>
            <linearGradient id={`${uid}-green`} x1="24" y1="22" x2="50" y2="60" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#22C55E" />
              <stop offset="100%" stopColor="#14803C" />
            </linearGradient>
          </defs>

          {/* Glossy platinum squircle */}
          <rect
            x="4"
            y="4"
            width="72"
            height="72"
            rx="20"
            fill={`url(#${uid}-bg)`}
            stroke="#CBD5E1"
            strokeWidth="2"
          />
          <rect
            x="6.5"
            y="6.5"
            width="67"
            height="67"
            rx="17.5"
            stroke="#FFFFFF"
            strokeWidth="1.2"
          />

          {/* Balanced road-bike wheels */}
          <circle cx="22.5" cy="50" r="12.5" stroke="#475569" strokeWidth="4" />
          <circle cx="57.5" cy="50" r="12.5" stroke="#475569" strokeWidth="4" />
          <circle cx="22.5" cy="50" r="2.2" fill="#475569" />
          <circle cx="57.5" cy="50" r="2.2" fill="#475569" />

          {/* Clean green inner motion arcs */}
          <path
            d="M15.8 44.5a8.5 8.5 0 0 1 11-1.3M29 55.8a8.5 8.5 0 0 1-11.2 1.1"
            stroke="#16A34A"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M50.8 44.5a8.5 8.5 0 0 1 11-1.3M64 55.8a8.5 8.5 0 0 1-11.2 1.1"
            stroke="#16A34A"
            strokeWidth="2.2"
            strokeLinecap="round"
          />

          {/* Diamond frame triangle + fork */}
          <path
            d="M22.5 50 32.8 32.5h17L57.5 50M32.8 32.5 38.5 50H22.5M49.8 32.5 38.5 50"
            stroke="#475569"
            strokeWidth="3.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Seatpost & drop handlebar */}
          <path d="M30.6 26.5l2.2 6" stroke="#475569" strokeWidth="3.6" strokeLinecap="round" />
          <path
            d="M48.8 27.5h7.2a3.3 3.3 0 0 1 0 6.6h-2"
            stroke="#475569"
            strokeWidth="3.4"
            strokeLinecap="round"
          />

          {/* Fresh green aero saddle & chainring crank */}
          <path
            d="M24.2 25.4c4 1 8.8.8 12 0-2.2 2.3-7.6 2.6-12 0Z"
            fill={`url(#${uid}-green)`}
          />
          <circle cx="38.5" cy="50" r="4" fill="#FFFFFF" stroke="#475569" strokeWidth="2.8" />
          <path
            d="M38.5 50l7.2 7.2"
            stroke={`url(#${uid}-green)`}
            strokeWidth="3.8"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'hub':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 80 80"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={`${uid}-bg`} cx="40" cy="30" r="46" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#262D3B" />
              <stop offset="100%" stopColor="#131720" />
            </radialGradient>
            <linearGradient id={`${uid}-leftHand`} x1="12" y1="18" x2="36" y2="66" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#B8D4FF" />
              <stop offset="100%" stopColor="#7DAEF8" />
            </linearGradient>
            <linearGradient id={`${uid}-rightHand`} x1="44" y1="18" x2="68" y2="66" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#43D2EA" />
              <stop offset="100%" stopColor="#119AB4" />
            </linearGradient>
          </defs>

          {/* Midnight obsidian squircle */}
          <rect
            x="4"
            y="4"
            width="72"
            height="72"
            rx="20"
            fill={`url(#${uid}-bg)`}
            stroke="#334155"
            strokeWidth="2"
          />

          {/* Left caring palm */}
          <path
            d="M36.8 64.5H26.4c-1.8-6.4-7.4-11.2-10-17.8-2.4-6-.8-14.4 4.8-22.4 2.4-3.4 6-6.2 8.2-6.5 1.5-.2 2.4.8 1.8 2.4-.9 2.6-3.2 5.4-4.2 9.4l6.2-6.6c1.5-1.6 3.5-.6 3.2 1.5-.4 2.6-2 5.8-4.5 9.2 1.8.8 3.6 2.8 3.2 5.4-.5 3-3.6 7-4.8 11.4 3.4 4.2 5.8 8.8 6.5 14Z"
            fill={`url(#${uid}-leftHand)`}
          />
          {/* Left sculpted thumb silhouette */}
          <path
            d="M27.6 46.8c-3-4-5-8.2-4.6-12.5.4-3.4 2.8-5.4 5-4 1.8 1.2 1.6 4.4 2.8 7.5 1.2 3.2 4.4 7.6 5.6 12"
            stroke="#151A24"
            strokeWidth="1.6"
            strokeLinecap="round"
          />

          {/* Right caring palm */}
          <path
            d="M43.2 64.5h10.4c1.8-6.4 7.4-11.2 10-17.8 2.4-6 .8-14.4-4.8-22.4-2.4-3.4-6-6.2-8.2-6.5-1.5-.2-2.4.8-1.8 2.4.9 2.6 3.2 5.4 4.2 9.4l-6.2-6.6c-1.5-1.6-3.5-.6-3.2 1.5.4 2.6 2 5.8 4.5 9.2-1.8.8-3.6 2.8-3.2 5.4.5 3 3.6 7 4.8 11.4-3.4 4.2-5.8 8.8-6.5 14Z"
            fill={`url(#${uid}-rightHand)`}
          />
          {/* Right sculpted thumb silhouette */}
          <path
            d="M52.4 46.8c3-4 5-8.2 4.6-12.5-.4-3.4-2.8-5.4-5-4-1.8 1.2-1.6 4.4-2.8 7.5-1.2 3.2-4.4 7.6-5.6 12"
            stroke="#151A24"
            strokeWidth="1.6"
            strokeLinecap="round"
          />

          {/* Centered sheltered Hub house + warm lit 4-pane window */}
          <path
            d="M24.2 36.2L40 23.4l15.8 12.8h-4v12.6H28.2V36.2h-4Z"
            fill="#151A24"
            stroke="#38BDF8"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="35.6" y="35.2" width="3.8" height="3.8" rx="0.7" fill="#38BDF8" />
          <rect x="40.6" y="35.2" width="3.8" height="3.8" rx="0.7" fill="#FFC824" />
          <rect x="35.6" y="40.2" width="3.8" height="3.8" rx="0.7" fill="#FFC824" />
          <rect x="40.6" y="40.2" width="3.8" height="3.8" rx="0.7" fill="#38BDF8" />
        </svg>
      );

    case 'neighbour':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 80 80"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`${uid}-bg`} x1="16" y1="6" x2="64" y2="74" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#262932" />
              <stop offset="100%" stopColor="#14161B" />
            </linearGradient>
            <linearGradient id={`${uid}-star`} x1="40" y1="18" x2="40" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6EE7B7" />
              <stop offset="100%" stopColor="#22C55E" />
            </linearGradient>
          </defs>

          {/* Rounded hexagon crest matching donor crest geometry */}
          <path
            d="M36.5 6.8a7 7 0 0 1 7 0l22.1 12.8a7 7 0 0 1 3.5 6.1v25.6a7 7 0 0 1-3.5 6.1L43.5 70.2a7 7 0 0 1-7 0L14.4 57.4a7 7 0 0 1-3.5-6.1V25.7a7 7 0 0 1 3.5-6.1L36.5 6.8Z"
            fill={`url(#${uid}-bg)`}
            stroke="#CBD5E1"
            strokeWidth="3.4"
          />

          {/* Three crisp sparkle rays above star */}
          <path
            d="M40 16v5.2M29.5 20.5l3.6 3.6M50.5 20.5l-3.6 3.6"
            stroke="#4ADE80"
            strokeWidth="2.8"
            strokeLinecap="round"
          />

          {/* Soft-cornered radiant 5-point meal star */}
          <path
            d="M40 23.8l2.8 5.6 6.2.9c.7.1 1 1 .5 1.5l-4.5 4.4 1.1 6.2c.1.7-.6 1.2-1.2.9L40 40.4l-5.5 2.9c-.6.3-1.4-.2-1.2-.9l1.1-6.2-4.5-4.4c-.5-.5-.2-1.4.5-1.5l6.2-.9 2.8-5.6c.3-.6 1.2-.6 1.5 0Z"
            fill={`url(#${uid}-star)`}
          />

          {/* Graceful open cupped palm beneath star */}
          <path
            d="M17 50.8c5.6-5.2 12-6.2 18.2-4.4l9.6-.2c2.2 0 3.2 2.4 1.5 4l-3.6 3.2"
            stroke="#E2E8F0"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M34.5 53.5h12.2l8.5-7.6c1.6-1.5 4.2-.2 3.8 2-.5 3-3.5 7.4-6.8 10.2-3 2.5-6.8 3.7-11.2 3.7H27.2l-10.2-3.8"
            stroke="#E2E8F0"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'trust':
    default:
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 80 80"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-hidden="true"
        >
          <defs>
            <clipPath id={`${uid}-clip`}>
              <circle cx="40" cy="40" r="28" />
            </clipPath>
            <linearGradient id={`${uid}-ring`} x1="10" y1="10" x2="70" y2="70" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#D96B27" />
            </linearGradient>
          </defs>

          <circle cx="40" cy="40" r="35" fill="#181B22" stroke={`url(#${uid}-ring)`} strokeWidth="3.4" />
          <circle cx="40" cy="40" r="29.5" fill="#181B22" stroke="#CBD5E1" strokeWidth="2.2" />

          {/* Top & bottom community burst ticks */}
          <path
            d="M40 16v5.2M31 18l2 4.6M49 18l-2 4.6M40 64v-5.2M31 62l2-4.6M49 62l-2-4.6"
            stroke="#EB8934"
            strokeWidth="2.6"
            strokeLinecap="round"
          />

          <g clipPath={`url(#${uid}-clip)`}>
            {/* Left & right cuffs + engraved hatch marks */}
            <path d="M8 29l17 6-4 14-14-4 1-16Z" fill="#CBD5E1" />
            <path d="M72 29l-17 6 4 14 14-4-1-16Z" fill="#CBD5E1" />
            <path
              d="M12 34l8 2.5M11 38l8 2.5M10 42l8 2.5M60 36.5l8-2.5M61 40.5l8-2.5M62 44.5l8-2.5"
              stroke="#181B22"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            {/* Interlocked hands & clean fingers */}
            <path
              d="M25 35.5c4.5-2.6 10-2.6 15.2.4l7.6 5.4c1.6 1.2 1.8 3.2.4 4.4-1.2 1-3 .8-4.4-.4l-5.6-4.2"
              fill="#181B22"
              stroke="#E2E8F0"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M55 35.5c-4.5-2.6-9.6-2.4-14 .6l-4.2 3.2c-1.5 1.1-1.6 3.1-.3 4.2 1.2 1 3 .9 4.4-.2l4.4-3.4"
              fill="#181B22"
              stroke="#E2E8F0"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Aligned 4 clasp fingers */}
            <rect x="27" y="45" width="4.4" height="8" rx="2.2" transform="rotate(-38 27 45)" fill="#181B22" stroke="#E2E8F0" strokeWidth="2.1" />
            <rect x="31" y="47.5" width="4.4" height="8" rx="2.2" transform="rotate(-38 31 47.5)" fill="#181B22" stroke="#E2E8F0" strokeWidth="2.1" />
            <rect x="35" y="50" width="4.4" height="7.4" rx="2.2" transform="rotate(-38 35 50)" fill="#181B22" stroke="#E2E8F0" strokeWidth="2.1" />
          </g>
        </svg>
      );
  }
};
