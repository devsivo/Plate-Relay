import React from 'react';
import { useLanguageCopy } from '../logic/languageContext';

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
  const { translate } = useLanguageCopy();
  return (
    <img
      src="/app-logo.png"
      alt={translate("Plate Relay emblem")}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`inline-block object-cover rounded-[22%] shadow-[0_6px_14px_-4px_rgba(250,56,35,0.42)] select-none ${className}`}
    />
  );
};
