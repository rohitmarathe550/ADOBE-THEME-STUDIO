import React from 'react';

interface LogoProps {
  size?: number;
}

export const Logo: React.FC<LogoProps> = ({ size = 34 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    style={{ flexShrink: 0, display: 'block' }}
    aria-label="Adobe Theme Studio Logo"
  >
    <defs>
      <linearGradient id="atsBgGrad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#26262B" />
        <stop offset="100%" stopColor="#09090B" />
      </linearGradient>
      <linearGradient id="atsRedGrad" x1="12" y1="12" x2="52" y2="52" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FF3B5C" />
        <stop offset="100%" stopColor="#B91C1C" />
      </linearGradient>
    </defs>
    <rect
      x="2"
      y="2"
      width="60"
      height="60"
      rx="14"
      fill="url(#atsBgGrad)"
      stroke="#FF2E4D"
      strokeOpacity="0.6"
      strokeWidth="2"
    />
    {/* Crisp geometric A-prism */}
    <path
      d="M18 41L27.5 17H36.5L46 41H40L37.8 35H26.2L24 41H18ZM27.9 30H36.1L32 18.6L27.9 30Z"
      fill="#FFFFFF"
      fillOpacity="0.96"
    />
    {/* Color bar accent */}
    <rect x="15" y="45.5" width="34" height="5" rx="2.5" fill="url(#atsRedGrad)" />
    {/* Live dot */}
    <circle cx="47.5" cy="17" r="4.5" fill="#FF2E4D" />
  </svg>
);
