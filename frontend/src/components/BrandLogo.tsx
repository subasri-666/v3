import React from 'react';

interface BrandLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showTagline?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'dark',
  size = 'md',
  showTagline = false,
  className = '',
}) => {
  const color = variant === 'light' ? 'text-white' : 'text-[#111111]';
  const sizeMap = {
    sm: { v: 'text-2xl', sup: 'text-[11px] -top-[0.7em]', sub: 'text-[8px]' },
    md: { v: 'text-3xl', sup: 'text-[13px] -top-[0.75em]', sub: 'text-[9px]' },
    lg: { v: 'text-4xl', sup: 'text-[15px] -top-[0.78em]', sub: 'text-[10px]' },
    xl: { v: 'text-6xl', sup: 'text-2xl -top-[0.78em]', sub: 'text-[11px]' },
  }[size];

  return (
    <span className={`inline-flex flex-col items-start select-none ${className}`}>
      <span className={`inline-flex items-baseline font-serif font-medium tracking-[-0.04em] leading-none ${color}`}>
        <span className={sizeMap.v}>V</span>
        <sup className={`relative ml-[1px] font-serif font-semibold text-[#C8A96A] ${sizeMap.sup}`}>
          3
        </sup>
      </span>
      {showTagline && (
        <span
          className={`mt-1 tracking-[0.26em] uppercase font-sans font-medium ${sizeMap.sub} ${
            variant === 'light' ? 'text-white/70' : 'text-[#6E6A63]'
          }`}
        >
          V CUBE
        </span>
      )}
    </span>
  );
};
