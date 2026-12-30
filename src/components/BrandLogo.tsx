interface BrandLogoProps {
  className?: string;
}

export default function BrandLogo({ className = 'w-8 h-8' }: BrandLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="eg-gate-grad" x1="4" y1="6" x2="36" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ff4d3d" />
          <stop offset="100%" stopColor="#f5a623" />
        </linearGradient>
      </defs>
      {/* Top curved Shinobi Gate beam */}
      <path
        d="M5 10.5C13 13 27 13 35 10.5"
        stroke="url(#eg-gate-grad)"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      {/* Inner tie beam */}
      <path d="M8.5 18H31.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      {/* Twin gate pillars */}
      <path d="M12 13.5V33M28 13.5V33" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      {/* Glowing EightGates core */}
      <circle cx="20" cy="25.5" r="3.4" fill="url(#eg-gate-grad)" />
    </svg>
  );
}
