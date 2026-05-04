const Logo = ({ size = 32, className = "", title = "VitalPlasma+ logo" }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    role="img"
    aria-label={title}
    className={className}
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <linearGradient id="vp-grad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#818cf8" />
        <stop offset="100%" stopColor="#4f46e5" />
      </linearGradient>
      <filter id="vp-shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="1" stdDeviation="0.6" floodColor="#1e1b4b" floodOpacity="0.35" />
      </filter>
    </defs>
    <path
      d="M32 5
         C32 5, 12 27, 12 40
         C12 51.5 21 59 32 59
         C43 59 52 51.5 52 40
         C52 27, 32 5, 32 5 Z"
      fill="url(#vp-grad)"
    />
    <path
      d="M14 39 H22 L26 30 L30 47 L34 25 L38 43 L42 39 H50"
      fill="none"
      stroke="#ffffff"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      filter="url(#vp-shadow)"
    />
    <circle cx="50" cy="39" r="2.4" fill="#22d3ee" />
  </svg>
);

export default Logo;
