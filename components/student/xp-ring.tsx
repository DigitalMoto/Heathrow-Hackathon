import Link from "next/link"

type XpRingProps = {
  level: number
  progress: number
  xpToNextLevel: number
}

export function XpRing({ level, progress, xpToNextLevel }: XpRingProps) {
  const size = 56
  const stroke = 5
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - Math.min(1, Math.max(0, progress)))

  return (
    <Link
      href="/student"
      className="relative flex shrink-0 flex-col items-center"
      aria-label={`Level ${level}. ${xpToNextLevel} XP to the next level.`}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-muted/30"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="text-primary transition-[stroke-dashoffset] duration-500"
        />
      </svg>
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm font-semibold tabular-nums">
        {level}
      </span>
    </Link>
  )
}