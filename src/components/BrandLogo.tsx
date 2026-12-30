interface BrandLogoProps {
  className?: string;
}

export default function BrandLogo({ className = 'w-8 h-8' }: BrandLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="eg-logo-grad" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ff4d3d" />
          <stop offset="100%" stopColor="#f5a623" />
        </linearGradient>
      </defs>
      {/* Regular 8-sided outer gate frame */}
      <polygon
        points="12,3.5 24,3.5 32.5,12 32.5,24 24,32.5 12,32.5 3.5,24 3.5,12"
        stroke="url(#eg-logo-grad)"
        strokeWidth="2.4"
        strokeLinejoin="round"
        fill="var(--surface-subtle)"
      />
      {/* Inner gate ring */}
      <polygon
        points="14.2,8.8 21.8,8.8 27.2,14.2 27.2,21.8 21.8,27.2 14.2,27.2 8.8,21.8 8.8,14.2"
        stroke="currentColor"
        strokeOpacity="0.24"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Stylized Eight core */}
      <circle cx="18" cy="14.5" r="2.7" stroke="currentColor" strokeWidth="2.1" />
      <circle cx="18" cy="21.5" r="3.1" fill="url(#eg-logo-grad)" />
    </svg>
  );
}
