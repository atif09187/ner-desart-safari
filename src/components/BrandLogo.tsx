interface BrandLogoProps {
  tone?: 'light' | 'dark';
  showFullTitle?: boolean;
  label?: string;
  className?: string;
}

export function BrandLogo({
  tone = 'dark',
  showFullTitle = false,
  label,
  className = '',
}: BrandLogoProps) {
  const isLight = tone === 'light';
  const displayLabel =
    label || (showFullTitle ? 'Dubai Desert Safari Tours' : 'Dubai Desert Safari');

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="34"
        height="34"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="h-8 w-8 sm:h-9 sm:w-9 shrink-0"
      >
        <rect
          width="64"
          height="64"
          rx="16"
          fill={isLight ? '#1D1916' : '#141210'}
          stroke={isLight ? '#E4B36C' : '#C68B3C'}
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        <circle cx="32" cy="21" r="7.5" fill="#E4B36C" />
        <path d="M32 10.5L33.4 14.5L32 15.5L30.6 14.5L32 10.5Z" fill="#FAF7F2" />
        <path
          d="M11 43C18.5 34.5 26 31.5 34.5 35.5C40.5 38.4 45.8 39 53 33.5V48C53 50.8 50.8 53 48 53H16C13.2 53 11 50.8 11 48V43Z"
          fill="#B8531E"
        />
        <path
          d="M11 47.5C20 42 29.5 41.5 39 45.5C44.5 47.8 49 47.5 53 44.5V49C53 51.2 51.2 53 49 53H15C12.8 53 11 51.2 11 49V47.5Z"
          fill="#E4B36C"
          fillOpacity="0.92"
        />
      </svg>

      <span
        className={`font-display text-lg sm:text-2xl font-semibold tracking-tight leading-none ${
          isLight ? 'text-white' : 'text-[#141210]'
        }`}
      >
        {displayLabel}
      </span>
    </span>
  );
}
