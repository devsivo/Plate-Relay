import React from 'react';

interface PlateRelayLogoProps {
  size?: number;
  className?: string;
}

/**
 * Original Plate Relay geometric mark:
 * Two interlocking relay arcs forming a circular plate around a central hub ring,
 * with twin handoff nodes representing Donor -> Volunteer -> Hub -> Neighbour.
 */
export const PlateRelayLogo: React.FC<PlateRelayLogoProps> = ({
  size = 34,
  className = '',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="9" fill="#047857" />
      <path
        d="M7.79 13.8A8.5 8.5 0 0 1 23.36 11.75"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M24.21 18.2A8.5 8.5 0 0 1 8.64 20.25"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="16" cy="16" r="3.1" stroke="#FFFFFF" strokeWidth="2.2" />
      <circle cx="23.36" cy="11.75" r="2.1" fill="#FDE68A" />
      <circle cx="8.64" cy="20.25" r="2.1" fill="#FFFFFF" />
    </svg>
  );
};
