import { useId } from 'react'

export default function BrandLogo({
  className = 'w-9 h-9',
  showPulseArrow = false,
}) {
  const uid = useId()
  const gradientId = `arahin-logo-bg-${uid}`

  return (
    <svg
      viewBox="0 0 64 64"
      xmlns="http://www.w3.org/2000/svg"
      className={`block shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#047857" />
          <stop offset="55%" stopColor="#065f46" />
          <stop offset="100%" stopColor="#064e3b" />
        </linearGradient>
      </defs>

      {/* Rounded emerald square matching public/favicon.svg + crisp subtle edge border */}
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="15"
        fill={`url(#${gradientId})`}
        stroke="rgba(255, 255, 255, 0.16)"
        strokeWidth="2"
      />

      {/* Bright gold navigation chevron above AR typography */}
      <g className={showPulseArrow ? 'arahin-chevron-pulse' : undefined}>
        <path d="M32 10 40 22 32 19 24 22Z" fill="#fbbf24" />
      </g>

      {/* Bold sharp white AR wordmark */}
      <text
        x="32"
        y="47"
        textAnchor="middle"
        fill="#ffffff"
        fontFamily="Plus Jakarta Sans, Inter, system-ui, -apple-system, sans-serif"
        fontSize="25"
        fontWeight="800"
        letterSpacing="-0.8"
      >
        AR
      </text>
    </svg>
  )
}
