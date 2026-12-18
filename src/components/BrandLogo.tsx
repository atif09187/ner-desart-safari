import { useId } from 'react';

interface BrandLogoProps {
  tone?: 'light' | 'dark';
  variant?: 'lockup' | 'mark' | 'transparent';
  showFullTitle?: boolean;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function BrandLogo({
  tone = 'dark',
  variant = 'lockup',
  showFullTitle = false,
  label,
  size = 'md',
  className = '',
}: BrandLogoProps) {
  const clipId = useId();
  const isLight = tone === 'light';
  const displayLabel =
    label || (showFullTitle ? 'Dubai Desert Safari Tours' : 'Dubai Desert Safari');

  const markSizeClasses =
    size === 'sm'
      ? 'h-7 w-7 sm:h-8 sm:w-8'
      : size === 'lg'
      ? 'h-9 w-9 sm:h-10 sm:w-10'
      : 'h-8 w-8 sm:h-9 sm:w-9';

  const textSizeClasses =
    size === 'sm'
      ? 'text-[15px] sm:text-[17px]'
      : size === 'lg'
      ? 'text-[18px] sm:text-[21px]'
      : 'text-[16px] sm:text-[18px]';

  const ringColor = isLight ? '#E4B36C' : '#C68B3C';
  const sunColor = isLight ? '#E4B36C' : '#B8531E';
  const primaryDuneColor = isLight ? '#FAF7F2' : '#141210';
  const secondaryDuneColor = '#B8531E';
  const ridgeAccentColor = isLight ? '#E4B36C' : '#C68B3C';

  const emblem = (
    <svg
      width="36"
      height="36"
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`${markSizeClasses} shrink-0 transition-transform duration-300`}
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="32" cy="32" r="26.5" />
        </clipPath>
      </defs>

      {/* Minimal Architectural Horizon Seal */}
      <circle
        cx="32"
        cy="32"
        r="28"
        stroke={ringColor}
        strokeOpacity={variant === 'transparent' ? 0.65 : 0.78}
        strokeWidth="1.5"
      />

      <g clipPath={`url(#${clipId})`}>
        {/* Setting Arabian Sun */}
        <circle cx="35" cy="22.5" r="8" fill={sunColor} />

        {/* Sweeping Primary Sand Dune Crest */}
        <path
          d="M4 42.5C13.5 30 22.5 27.5 31.5 33.5C38.5 38.2 46 38 60 29V62H4V42.5Z"
          fill={primaryDuneColor}
        />

        {/* Foreground Wind-Carved Terracotta Dune */}
        <path
          d="M4 47.5C15.5 39.5 26 40 37.5 44.8C45.5 48.2 52.8 46.5 60 40.5V62H4V47.5Z"
          fill={secondaryDuneColor}
        />

        {/* Sunlit Crest Hairline */}
        <path
          d="M8 40.5C15.5 32.5 23 30.8 30.5 35.2"
          stroke={ridgeAccentColor}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );

  if (variant === 'mark') {
    return (
      <span className={`inline-flex items-center justify-center shrink-0 ${className}`}>
        {emblem}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      {emblem}
      <span
        className={`font-display ${textSizeClasses} font-semibold tracking-[-0.02em] leading-none ${
          isLight ? 'text-[#FAF7F2]' : 'text-[#141210]'
        }`}
      >
        {displayLabel}
      </span>
    </span>
  );
}
