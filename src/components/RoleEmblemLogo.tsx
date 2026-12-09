import React from 'react';
import type { OperationalRole } from './RoleSelectorScreen';

export type RoleEmblemId = OperationalRole | 'trust';

interface RoleEmblemLogoProps {
  role: RoleEmblemId;
  size?: number;
  className?: string;
}

/**
 * Custom vector role emblems rebuilt cleanly after the selected community marks:
 * - donor: Hexagonal serving cloche & sunburst rays
 * - volunteer: Road relay bicycle with green saddle, crank & wheel speed arcs
 * - hub: Cupped community hands cradling the neighbourhood hub house
 * - neighbour: Hexagonal receiving hand holding a radiant star
 * - trust: Circular hatched handshake seal
 */
export const RoleEmblemLogo: React.FC<RoleEmblemLogoProps> = ({
  role,
  size = 64,
  className = '',
}) => {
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
          {/* Rounded hexagon crest with warm fresh green & orange tint */}
          <path
            d="M40 5.5L69 22.2V55.8L40 72.5L11 55.8V22.2L40 5.5Z"
            fill="#ECFDF3"
            stroke="#0F6A3C"
            strokeWidth="3.6"
            strokeLinejoin="round"
          />
          <g transform="rotate(-11 40 42)">
            {/* Celebratory burst wedges */}
            <path d="M23 23l-4.5-6.2 3.4-1.6L25.4 22 23 23Z" fill="#FF5722" />
            <path d="M30 20l-2-6.5 3.6-.8L32.4 19.6 30 20Z" fill="#FF5722" />
            <path d="M49 20l2.8-6.4 3.4 1.4-3.7 6-2.5-1Z" fill="#FF5722" />
            <path d="M55 24.5l5.4-4 2 2.9-5.8 3.1-1.6-2Z" fill="#FF5722" />
            {/* Cloche knob & dome */}
            <circle cx="40" cy="24" r="3.4" fill="#0F6A3C" />
            <path
              d="M21 41.5c0-10 8.5-16.5 19-16.5s19 6.5 19 16.5H21Z"
              fill="#FFFFFF"
              stroke="#0F6A3C"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d="M25.5 38.5c1.5-5.5 5.2-8.8 10.5-10"
              stroke="#14B15C"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M47 29.5l5 1.8M49 33l6 1.8M50.5 36.5l5.5 1.5"
              stroke="#0F6A3C"
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity="0.7"
            />
            {/* Tilted serving plate + motion arcs */}
            <ellipse
              cx="40"
              cy="47.5"
              rx="21"
              ry="4.2"
              fill="#0F6A3C"
            />
            <ellipse
              cx="40"
              cy="46.4"
              rx="18.2"
              ry="2.2"
              fill="#ECFDF3"
            />
            <path
              d="M34 55.2c6 1.1 13.5.3 18.8-2.6M39 58.6c5 .6 10.5-.4 14.5-2.6"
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
          <rect width="80" height="80" rx="20" fill="#F1F5F9" />
          {/* Rear & front wheels */}
          <circle cx="22.5" cy="50" r="13" stroke="#475569" strokeWidth="4.2" />
          <circle cx="57.5" cy="50" r="13" stroke="#475569" strokeWidth="4.2" />
          {/* Green inner rim motion arcs */}
          <path
            d="M15.5 44a9 9 0 0 1 11.5-1.5M29 56.5a9 9 0 0 1-11.8 1.2"
            stroke="#16A34A"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M50.5 44a9 9 0 0 1 11.5-1.5M64 56.5a9 9 0 0 1-11.8 1.2"
            stroke="#16A34A"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Bicycle frame */}
          <path
            d="M22.5 50L35 32h16l6.5 18M35 32l4 18H22.5M51 32l-12 18"
            stroke="#475569"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Drop handlebar + seat post */}
          <path
            d="M49.5 26.5h6.5a3.5 3.5 0 0 1 0 7h-2.2"
            stroke="#475569"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <path d="M32 26.5l3 5.5" stroke="#475569" strokeWidth="3.8" strokeLinecap="round" />
          {/* Vibrant green saddle & crank arm */}
          <path d="M25.5 25.5c4.5 1.2 9 .8 12.2 0-2.5 2.4-7.8 2.8-12.2 0Z" fill="#16A34A" />
          <circle cx="39" cy="50" r="4.2" fill="#FFFFFF" stroke="#475569" strokeWidth="3.2" />
          <path d="M39 50l7.5 7.5" stroke="#16A34A" strokeWidth="4" strokeLinecap="round" />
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
          <rect width="80" height="80" rx="20" fill="#18181B" />
          {/* Twin caring cupped hands */}
          <path
            d="M36 63H26.5c-2.5-8.5-9.5-13-11.5-21.5-1.5-6.5 1.2-15.5 7-22.5 1.5-1.8 3.6-1 3.6 1.2v12.5c0 1.4 1.6 2 2.4.8l4.5-6.5c1.3-1.8 3.8-.8 3.6 1.4-.3 5.5-5.5 11.8-6.2 18.2 3.8 5.2 6 10.6 6.1 16.4Z"
            fill="#93C5FD"
          />
          <path
            d="M44 63h9.5c2.5-8.5 9.5-13 11.5-21.5 1.5-6.5-1.2-15.5-7-22.5-1.5-1.8-3.6-1-3.6 1.2v12.5c0 1.4-1.6 2-2.4.8l-4.5-6.5c-1.3-1.8-3.8-.8-3.6 1.4.3 5.5 5.5 11.8 6.2 18.2-3.8 5.2-6 10.6-6.1 16.4Z"
            fill="#22B8CF"
          />
          {/* Central neighbourhood Hub house roof + 4-pane lit window */}
          <path
            d="M25.5 34.5L40 23.5l14.5 11h-3.5V47H29V34.5h-3.5Z"
            fill="#18181B"
            stroke="#38BDF8"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <rect x="35.5" y="34" width="4" height="4" rx="0.6" fill="#38BDF8" />
          <rect x="40.5" y="34" width="4" height="4" rx="0.6" fill="#FFC824" />
          <rect x="35.5" y="39" width="4" height="4" rx="0.6" fill="#FFC824" />
          <rect x="40.5" y="39" width="4" height="4" rx="0.6" fill="#38BDF8" />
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
          {/* Dark rounded hexagon crest with green radiant star */}
          <path
            d="M40 5.5L69 22.2V55.8L40 72.5L11 55.8V22.2L40 5.5Z"
            fill="#18181B"
            stroke="#CBD5E1"
            strokeWidth="3.6"
            strokeLinejoin="round"
          />
          {/* Shimmer rays above star */}
          <path
            d="M40 16v5.5M29 21l3.5 4M51 21l-3.5 4"
            stroke="#4ADE80"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          {/* 5-point meal star */}
          <path
            d="M40 24l3.1 6.3 6.9 1-5 4.8 1.2 6.9L40 39.7 33.8 43l1.2-6.9-5-4.8 6.9-1L40 24Z"
            fill="#4ADE80"
          />
          {/* Open cupped receiving hand */}
          <path
            d="M17.5 52.5c5.5-5.5 12-6.5 18.5-4.8l9.5-4.5c2.2-1 4.2 1.2 2.8 3.2l-6 7.2h10.5l7-8.2c2-2 5 .2 3.5 2.8l-7.2 10.5c-2.5 3.6-6.6 5.8-11 5.8H26l-8.5-3.8v-8.2Z"
            fill="none"
            stroke="#CBD5E1"
            strokeWidth="3.2"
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
          <circle cx="40" cy="40" r="35" fill="#18181B" stroke="#E07A2E" strokeWidth="3.4" />
          <circle cx="40" cy="40" r="30.5" fill="none" stroke="#CBD5E1" strokeWidth="2.4" />
          <path d="M40 15v5M30 17.5l2.2 4.2M50 17.5l-2.2 4.2M40 65v-5M30 62.5l2.2-4.2M50 62.5l-2.2-4.2" stroke="#E07A2E" strokeWidth="2.8" strokeLinecap="round" />
          <path
            d="M14 31l14 4-4 14-12-3 2-15ZM66 31l-14 4 4 14 12-3-2-15Z"
            fill="#CBD5E1"
          />
          <path
            d="M28 36c6-3 11-1 15 3l6 6c2 2-1 5-3 3l-4-4M52 36c-5-2-9-1-13 2l-9 9c-2 2 1 5 3 3l4-4"
            stroke="#CBD5E1"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
      );
  }
};
