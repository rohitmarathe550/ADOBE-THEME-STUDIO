import React from 'react';

interface LogoProps {
  size?: number;
}

export const Logo: React.FC<LogoProps> = ({ size = 32 }) => (
  <img
    src="./assets/brand/ats-logo.png"
    alt="Adobe Theme Studio"
    width={size}
    height={size}
    style={{
      width: size,
      height: size,
      borderRadius: Math.round(size * 0.24),
      flexShrink: 0,
      display: 'block',
      objectFit: 'contain'
    }}
    draggable={false}
  />
);
