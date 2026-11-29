import type { CSSProperties } from "react"

import styles from "./arabic-backdrop.module.css"

const LETTERS = [
  "ا",
  "ب",
  "ت",
  "ث",
  "ج",
  "ح",
  "خ",
  "د",
  "ذ",
  "ر",
  "ز",
  "س",
  "ش",
  "ص",
  "ض",
  "ط",
  "ظ",
  "ع",
  "غ",
  "ف",
  "ق",
  "ك",
  "ل",
  "م",
  "ن",
  "ه",
  "و",
  "ي",
]

// Seeded so the server render and the client hydration produce identical positions.
function seeded(seed: number) {
  let t = seed
  return () => {
    t = (t + 0x6d2b79f5) | 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

const round = (value: number) => Math.round(value * 100) / 100
const random = seeded(1447)

const FLOATERS = LETTERS.map((letter, index) => {
  const duration = round(16 + random() * 16)
  const gold = index % 3 === 0
  return {
    letter,
    style: {
      "--x": `${round(2 + ((index * 37) % 92) + random() * 3)}%`,
      "--y": `${round(6 + random() * 82)}%`,
      "--s": `${round(20 + random() * 48)}px`,
      "--d": `${duration}s`,
      "--delay": `${round(-random() * duration)}s`,
      "--o": `${round(gold ? 0.32 + random() * 0.3 : 0.1 + random() * 0.14)}`,
      "--c": gold ? "var(--gold)" : "#ffffff",
      "--sway": `${round(-28 + random() * 56)}px`,
      "--r0": `${round(-12 + random() * 24)}deg`,
      "--r1": `${round(-12 + random() * 24)}deg`,
    } as CSSProperties,
  }
})

/** Just the drifting letters, for other emerald panels. The parent sets --travel and --scale. */
export function LetterField({ limit }: { limit?: number }) {
  return (
    <>
      {FLOATERS.slice(0, limit ?? FLOATERS.length).map((item) => (
        <span key={item.letter} aria-hidden lang="ar" className={styles.letter} style={item.style}>
          {item.letter}
        </span>
      ))}
    </>
  )
}

function StarOutline({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className}>
      <g fill="none" stroke="currentColor" strokeWidth="1.2">
        <rect x="45" y="45" width="110" height="110" />
        <rect
          x="45"
          y="45"
          width="110"
          height="110"
          transform="rotate(45 100 100)"
        />
        <circle cx="100" cy="100" r="40" />
      </g>
    </svg>
  )
}

export function ArabicBackdrop() {
  return (
    <aside
      aria-hidden
      className={`${styles.panel} relative isolate shrink-0 overflow-hidden bg-emerald-deep text-white`}
    >
      <div className="absolute inset-0 pattern-girih opacity-80" />
      <div className="absolute inset-0 bg-[radial-gradient(55%_45%_at_50%_46%,rgba(217,165,33,0.30),transparent_72%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(4,40,33,0.35),transparent_30%,transparent_65%,rgba(4,40,33,0.7))]" />

      {FLOATERS.map((item, index) => (
        <span
          key={item.letter}
          lang="ar"
          className={`${styles.letter} ${index >= 14 ? styles.desktopOnly : ""}`}
          style={item.style}
        >
          {item.letter}
        </span>
      ))}

      <div className="relative z-10 flex h-full flex-col items-center justify-center gap-1 px-6 text-center lg:gap-3">
        <div className="relative flex items-center justify-center">
          <StarOutline
            className={`${styles.star} absolute size-[190px] text-gold/35 lg:size-[440px]`}
          />
          <StarOutline
            className={`${styles.starReverse} absolute size-[130px] text-white/15 lg:size-[300px]`}
          />
          <svg
            viewBox="0 0 360 210"
            className={`${styles.iqra} relative h-[96px] w-auto lg:h-[230px]`}
          >
            <text
              x="180"
              y="148"
              textAnchor="middle"
              direction="rtl"
              className={styles.iqraText}
              style={{ fontFamily: "var(--font-quran), serif", fontSize: 150 }}
            >
              سَبَق
            </text>
          </svg>
        </div>
        <p
          className={`${styles.rise} text-[10px] font-semibold tracking-[0.35em] text-gold-soft/80 uppercase lg:text-xs`}
          style={{ animationDelay: "1.6s" }}
        >
          Read · Recite · Rise
        </p>
        <p
          className={`${styles.rise} font-heading text-2xl leading-tight lg:mt-2 lg:text-5xl`}
          style={{ animationDelay: "1.9s" }}
        >
          Sabaq
        </p>
        <p
          className={`${styles.rise} hidden max-w-sm text-base text-white/75 lg:block`}
          style={{ animationDelay: "2.2s" }}
        >
          Qur&apos;an, Tajweed and Islamic Studies for your class.
        </p>
      </div>

      <span className="absolute inset-x-0 bottom-0 h-1 illumination lg:hidden" />
      <span className="absolute inset-y-0 right-0 hidden w-px bg-gradient-to-b from-transparent via-gold/60 to-transparent lg:block" />
    </aside>
  )
}
