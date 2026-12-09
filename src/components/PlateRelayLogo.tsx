import React from 'react';

interface PlateRelayLogoProps {
  size?: number;
  className?: string;
}

/**
 * Plate Relay glossy squircle app emblem.
 */
export const PlateRelayLogo: React.FC<PlateRelayLogoProps> = ({
  size = 36,
  className = '',
}) => {
  return (
    <img
      src="/app-logo.png"
      alt="Plate Relay emblem"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`inline-block object-cover rounded-[22%] shadow-[0_6px_14px_-4px_rgba(250,56,35,0.42)] select-none ${className}`}
    />
  );
};
