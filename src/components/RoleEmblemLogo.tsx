import React from 'react';
import type { OperationalRole } from './RoleSelectorScreen';

export type RoleEmblemId = OperationalRole | 'trust';

interface RoleEmblemLogoProps {
  role: RoleEmblemId;
  size?: number;
  className?: string;
}

/**
 * Clean architectural fine-line forest-green emblems matching the minimal
 * card UI system (crisp 1.9px rounded outlines + delicate mint accent fill).
 */
export const RoleEmblemLogo: React.FC<RoleEmblemLogoProps> = ({
  role,
  size = 54,
  className = '',
}) => {
  switch (role) {
    case 'donor':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`text-[#1b5e3f] dark:text-[#4cc38a] ${className}`}
          aria-hidden="true"
        >
          {/* Three gentle rising steam wisps */}
          <path
            d="M24 19c-1.5-2.2 1.5-4.4 0-6.6M32 17.5c-1.5-2.2 1.5-4.4 0-6.6M40 19c-1.5-2.2 1.5-4.4 0-6.6"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          {/* Handle knob */}
          <circle
            cx="32"
            cy="24.5"
            r="2.4"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="1.9"
          />
          {/* Serving cloche dome */}
          <path
            d="M14 43c0-9.6 8.1-16 18-16s18 6.4 18 16H14Z"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M20 39.5c1.5-4.8 5-7.6 9.5-8.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.7"
          />
          {/* Platter rim & dish base */}
          <path
            d="M10.5 43h43M13 43c2.5 5.2 9 7.8 19 7.8s16.5-2.6 19-7.8"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'volunteer':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`text-[#1b5e3f] dark:text-[#4cc38a] ${className}`}
          aria-hidden="true"
        >
          {/* Rear cargo box on carrier rack */}
          <rect
            x="10"
            y="18"
            width="13"
            height="11"
            rx="2"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M14.5 22h4"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          {/* Rear & front spoked-rim wheels */}
          <circle
            cx="17.5"
            cy="44"
            r="9.5"
            fill="currentColor"
            fillOpacity="0.06"
            stroke="currentColor"
            strokeWidth="2"
          />
          <circle
            cx="46.5"
            cy="44"
            r="9.5"
            fill="currentColor"
            fillOpacity="0.06"
            stroke="currentColor"
            strokeWidth="2"
          />
          <circle cx="17.5" cy="44" r="1.8" fill="currentColor" />
          <circle cx="46.5" cy="44" r="1.8" fill="currentColor" />
          {/* Carrier rack & diamond frame */}
          <path
            d="M10.5 31h14M17.5 44 26 30h14l6.5 14M26 30l5 14H17.5M40 30l-9 14"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Seat & handlebar */}
          <path
            d="M24 25l2 5M21.5 24.8h5.5M38.5 23.5l1.5 6.5M38.5 23.5h5.2a2.5 2.5 0 0 1 0 5"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'hub':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`text-[#1b5e3f] dark:text-[#4cc38a] ${className}`}
          aria-hidden="true"
        >
          {/* Gabled Hub house nestled above hands */}
          <path
            d="M17.5 28 32 16.5 46.5 28"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M22 25.5V40h20V25.5"
            fill="currentColor"
            fillOpacity="0.1"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M39.5 19.5V16h3.5v6.2"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect
            x="28.8"
            y="29"
            width="6.4"
            height="6.4"
            rx="1"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.7"
          />
          {/* Symmetrical cupped caring hands */}
          <path
            d="M28 52h-6.5l-7.2-8.2c-1.8-2.2-2.2-5.4-1-10 .5-1.8 2.8-1.5 2.8.4v6.5l4.2 3.2c1.2.9 2.8-.2 2.4-1.6l-1.4-4.2c-.5-1.6 1.6-2.8 2.7-1.5l5.4 6.6c1 1.3 1.4 3 1.2 4.8L28 52Z"
            fill="currentColor"
            fillOpacity="0.1"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M36 52h6.5l7.2-8.2c1.8-2.2 2.2-5.4 1-10-.5-1.8-2.8-1.5-2.8.4v6.5l-4.2 3.2c-1.2.9-2.8-.2-2.4-1.6l1.4-4.2c.5-1.6-1.6-2.8-2.7-1.5l-5.4 6.6c-1 1.3-1.4 3-1.2 4.8L36 52Z"
            fill="currentColor"
            fillOpacity="0.1"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'neighbour':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`text-[#1b5e3f] dark:text-[#4cc38a] ${className}`}
          aria-hidden="true"
        >
          {/* Takeaway meal cup/box */}
          <path
            d="M21 15h22l-2 19a2 2 0 0 1-2 1.8H25a2 2 0 0 1-2-1.8L21 15Z"
            fill="currentColor"
            fillOpacity="0.12"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M19.5 15h25M20 12h24"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Centered 5-point star on meal container */}
          <path
            d="M32 20.5l1.4 2.9 3.2.5-2.3 2.2.5 3.1-2.8-1.5-2.8 1.5.5-3.1-2.3-2.2 3.2-.5 1.4-2.9Z"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Open cupped receiving hand */}
          <path
            d="M13 41c4-3.6 8.6-4.2 13.5-2.6h9c1.8 0 2.5 2.2 1 3.4l-4 2.2M26 44h12l7.2-5.4c1.5-1.1 3.5.3 2.8 2-.9 2.4-3.4 5.8-6.4 7.8-2.4 1.6-5.6 2.4-9.2 2.4H20.5L13 48"
            stroke="currentColor"
            strokeWidth="2"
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
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`text-[#1b5e3f] dark:text-[#4cc38a] ${className}`}
          aria-hidden="true"
        >
          <circle
            cx="32"
            cy="32"
            r="24"
            fill="currentColor"
            fillOpacity="0.08"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d="M17 31l7-5c3-2 6.5-1.5 9.2 1l6.5 5.4c1.2 1 1 2.8-.4 3.6-1.2.7-2.6.5-3.6-.4L32 32.5M47 31l-7-5c-2.6-1.8-5.8-1.5-8.5.6l-3.2 2.5M23 37l2.5 2.2M26.5 39.5l2.5 2.2M30 41.5l2 1.8"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
};
