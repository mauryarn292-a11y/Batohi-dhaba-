interface RoyalBrandMarkProps {
  inverted?: boolean;
  compact?: boolean;
}

export function RoyalBrandMark({ inverted = true, compact = false }: RoyalBrandMarkProps) {
  const accent = inverted ? '#F5B700' : '#8B0D22';
  const textColor = inverted ? 'text-[#FAF3E6]' : 'text-[#8B0D22]';
  const subColor = inverted ? 'text-[#F5B700]' : 'text-[#5C443E]';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width={compact ? 28 : 34}
        height={compact ? 28 : 34}
        viewBox="0 0 38 38"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <circle cx="19" cy="19" r="17.5" stroke={accent} strokeWidth="1.5" strokeOpacity="0.7" />
        <path
          d="M11 23.5H27M13 20.5C13 17 15.6 14.5 19 14.5C22.4 14.5 25 17 25 20.5H13Z"
          stroke={accent}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M16 11.5C16 10.5 16.5 9.8 17 9M19 11.2C19 10 19.6 9.3 20 8.5M22 11.5C22 10.5 22.5 9.8 23 9"
          stroke={accent}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <circle cx="19" cy="13.8" r="1.1" fill={accent} />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={`font-poster font-extrabold uppercase tracking-wide ${
            compact ? 'text-[19px]' : 'text-[21px] sm:text-[24px]'
          } ${textColor}`}
        >
          BATOHI DHABA
        </span>
        {!compact && (
          <span className={`text-[9px] font-semibold tracking-[0.14em] mt-0.5 ${subColor}`}>
            Pure Veg · Open 24 Hrs
          </span>
        )}
      </span>
    </span>
  );
}
