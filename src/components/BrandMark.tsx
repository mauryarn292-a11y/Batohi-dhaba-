interface BrandMarkProps {
  compact?: boolean;
  inverted?: boolean;
}

export function BrandMark({ compact = false, inverted = false }: BrandMarkProps) {
  const strokeColor = inverted ? '#FFFFFF' : '#C83E28';
  const primaryText = inverted ? 'text-white' : 'text-ink';
  const accentText = inverted ? 'text-amber-200' : 'text-gold';

  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap shrink-0">
      <svg
        width={compact ? 26 : 30}
        height={compact ? 26 : 30}
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M11 22V17.5C8.5 17 7 15 7 12.8C7 10.3 9.1 8.4 11.7 8.6C12.8 6.4 15.2 5 18 5C20.8 5 23.2 6.4 24.3 8.6C26.9 8.4 29 10.3 29 12.8C29 15 27.5 17 25 17.5V22"
          stroke={strokeColor}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M9.5 22H26.5V25.5C26.5 26.6 25.6 27.5 24.5 27.5H11.5C10.4 27.5 9.5 26.6 9.5 25.5V22Z"
          stroke={strokeColor}
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M11.5 30.5H24.5"
          stroke={strokeColor}
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity="0.7"
        />
      </svg>
      <span
        className={`font-display font-bold tracking-tight ${primaryText} ${
          compact ? 'text-lg' : 'text-lg sm:text-xl'
        }`}
      >
        Batohi <span className={accentText}>Dhaba</span>
      </span>
    </span>
  );
}
