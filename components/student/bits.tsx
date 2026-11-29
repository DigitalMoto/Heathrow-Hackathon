"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import {
  ArrowRightIcon,
  BookOpenIcon,
  ChevronRightIcon,
  ClockIcon,
  PinIcon,
  RotateCcwIcon,
  TrendingUpIcon,
} from "lucide-react"

import { Meta, Pill } from "@/components/meta"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { NextCard } from "@/lib/student/engine"
import { cn } from "cn"

export function Surface({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <section
      className={cn(
        "rounded-xl border border-transparent bg-card elevation",
        className
      )}
    >
      {children}
    </section>
  )
}

export function Stack({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  return <div className={cn("flex flex-col gap-3", className)}>{children}</div>
}

export function ListLink({
  href,
  children,
  onClick,
}: {
  href: string
  children: React.ReactNode
  onClick?: () => void
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="student-press card-interactive flex min-h-12 items-center justify-between gap-4 rounded-xl border border-transparent bg-card px-4 py-3 elevation"
    >
      {children}
    </Link>
  )
}

export function CardTitle({
  title,
  trailing,
}: {
  title: string
  trailing?: React.ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <h2 className="font-heading text-[1.75rem] leading-none">{title}</h2>
      {trailing ? <div className="mt-1 shrink-0">{trailing}</div> : null}
    </div>
  )
}

function factValue(label: string, value: React.ReactNode) {
  if (typeof value !== "string") return value
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  return value.replace(new RegExp(`^${escaped}\\s+`, "i"), "")
}

export function QuranPortion({
  surah,
  from,
  to,
}: {
  surah: number
  from: number
  to: number
}) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="mt-1 font-heading text-2xl leading-none">
          Surah {surah}, ayah {from} to {to}
        </p>
      </div>
      <div className="flex flex-col gap-2 rounded-lg bg-background px-4 py-6">
        <p className="font-heading text-xl leading-none">
          The ayahs are not on this screen yet
        </p>
      </div>
    </div>
  )
}

export function CardFact({
  label,
  value,
  status,
}: {
  label: string
  value?: React.ReactNode
  status?: React.ReactNode
}) {
  const shown = factValue(label, value)
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="min-w-0">
        <p className="font-sans text-sm text-muted-foreground">{label}</p>
        {shown ? <div className="mt-1 font-sans text-base">{shown}</div> : null}
      </div>
      {status ? (
        <div className="shrink-0 font-sans text-sm text-secondary-foreground">
          {status}
        </div>
      ) : null}
    </div>
  )
}

export function CardAction({
  children,
  onClick,
  href,
  variant = "default",
  disabled,
}: {
  children: React.ReactNode
  onClick?: () => void
  href?: string
  variant?: "default" | "outline"
  disabled?: boolean
}) {
  const className = "h-12 w-full justify-between px-4 text-base"
  const inner = (
    <>
      <span>{children}</span>
      <ArrowRightIcon className="rtl:-scale-x-100" />
    </>
  )
  if (href) {
    return (
      <Button
        className={className}
        variant={variant}
        disabled={disabled}
        render={<Link href={href} />}
        nativeButton={false}
      >
        {inner}
      </Button>
    )
  }
  return (
    <Button
      className={className}
      variant={variant}
      disabled={disabled}
      onClick={onClick}
    >
      {inner}
    </Button>
  )
}

export function StudyCard({
  href,
  title,
  label,
  value,
  status,
  stars,
  dim,
  onClick,
  sentence,
}: {
  href: string
  title: string
  label?: string
  value?: string
  status?: string
  stars?: number
  dim?: boolean
  onClick?: () => void
  sentence?: boolean
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="student-press card-interactive flex flex-col gap-6 rounded-xl border border-transparent bg-card p-5 elevation"
    >
      {sentence ? (
        <h2 className="font-heading text-2xl leading-snug">{title}</h2>
      ) : (
        <CardTitle
          title={title}
          trailing={
            stars === undefined ? undefined : <Stars count={stars} dim={dim} />
          }
        />
      )}
      {label || value ? (
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            {label ? (
              <p className="font-sans text-sm text-muted-foreground">{label}</p>
            ) : null}
            {value ? (
              <p className={cn("font-sans text-base", label && "mt-1")}>
                {factValue(label ?? "", value)}
              </p>
            ) : null}
          </div>
          <span className="flex shrink-0 items-center gap-2">
            {status ? <Pill>{status}</Pill> : null}
            <Chevron />
          </span>
        </div>
      ) : (
        <span className="flex justify-end">
          <Chevron />
        </span>
      )}
    </Link>
  )
}

export function BandPill({ word }: { word: string }) {
  const strong = word === "Got it" || word === "Mastered"
  const muted = word === "Not started" || word === "Not in your plan"
  return (
    <Badge
      variant={strong ? "default" : muted ? "outline" : "secondary"}
      className={
        strong
          ? "bg-saffron-soft text-saffron-ink"
          : muted
            ? "text-muted-foreground"
            : "bg-cobalt/10 text-cobalt"
      }
    >
      {word}
    </Badge>
  )
}

export function KindPill({ kind }: { kind: string }) {
  const urgent = kind === "Due work" || kind === "From your teacher"
  const Icon =
    kind === "Due work"
      ? ClockIcon
      : kind === "From your teacher"
        ? PinIcon
        : kind === "Build up"
          ? TrendingUpIcon
          : kind === "Review"
            ? RotateCcwIcon
            : BookOpenIcon
  return (
    <Badge
      variant={urgent ? "default" : "secondary"}
      className={urgent ? "bg-accent/10 text-accent" : undefined}
    >
      <Icon data-icon="inline-start" />
      {kind}
    </Badge>
  )
}

export function Chevron() {
  return (
    <ChevronRightIcon
      className="size-4 shrink-0 text-muted-foreground rtl:-scale-x-100"
      aria-hidden
    />
  )
}

export function joinMeta(parts: Array<string | false | null | undefined>) {
  return parts.filter((part): part is string => Boolean(part)).join(" · ")
}

export function TitleBlock({
  title,
  meta,
  trailing,
  prominent,
}: {
  title: string
  meta?: string
  trailing?: React.ReactNode
  prominent?: boolean
}) {
  return (
    <div className="flex min-w-0 flex-1 items-start justify-between gap-3">
      <div className="min-w-0">
        <p
          className={
            prominent ? "font-heading text-xl" : "font-heading text-base"
          }
        >
          {title}
        </p>
        {meta ? <MetaLine meta={meta} /> : null}
      </div>
      {trailing ? <div className="mt-1 shrink-0">{trailing}</div> : null}
    </div>
  )
}

function MetaLine({ meta }: { meta: string }) {
  return <Meta className="mt-2" parts={meta.split(" · ")} />
}

export function Stars({ count, dim }: { count: number; dim?: boolean }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${count} stars`}>
      {[1, 2, 3].map((star) => {
        const lit = star <= count
        return (
          <svg key={star} viewBox="0 0 16 16" className="size-4" aria-hidden>
            <path
              d="M8 1.6 9.7 6.2 14.6 6.5 10.9 9.5 12.1 14.4 8 11.8 3.9 14.4 5.1 9.5 1.4 6.5 6.3 6.2 Z"
              fill={
                lit ? (dim ? "oklch(0.78 0.14 85 / 0.4)" : "#F6B800") : "none"
              }
              stroke={lit && !dim ? "#9A7400" : "#A3ABBF"}
              strokeWidth="1.5"
            />
          </svg>
        )
      })}
    </span>
  )
}

export function LevelRing({
  level,
  into,
  span,
  size = "md",
}: {
  level: number
  into: number
  span: number
  size?: "md" | "lg"
}) {
  const progress = span === 0 ? 0 : Math.min(1, into / span)
  const dash = 100 - progress * 100
  return (
    <svg
      viewBox="0 0 36 36"
      className={size === "lg" ? "size-20" : "size-14"}
      aria-label={`Level ${level}`}
    >
      <circle
        cx="18"
        cy="18"
        r="15"
        fill="var(--saffron-soft)"
        stroke="var(--muted)"
        strokeWidth="3.5"
      />
      <circle
        className="student-ring"
        cx="18"
        cy="18"
        r="15"
        fill="none"
        stroke="var(--saffron)"
        strokeWidth="3.5"
        pathLength={100}
        strokeDasharray="100"
        strokeDashoffset={dash}
        strokeLinecap="round"
        transform="rotate(-90 18 18)"
      />
      <text
        x="18"
        y="21.5"
        textAnchor="middle"
        className="fill-saffron-ink"
        style={{ fontSize: 11, fontWeight: 700 }}
      >
        {level}
      </text>
    </svg>
  )
}

/** Decorative eight-point star (Rub el Hizb shape). */
export function EightStar({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <rect x="20" y="20" width="60" height="60" fill="currentColor" />
      <rect
        x="20"
        y="20"
        width="60"
        height="60"
        fill="currentColor"
        transform="rotate(45 50 50)"
      />
    </svg>
  )
}

const subjectTones: Record<string, string> = {
  tajweed: "bg-cobalt/10 text-cobalt",
  quran: "bg-saffron-soft text-saffron-ink",
  "qur'an": "bg-saffron-soft text-saffron-ink",
  hifz: "bg-saffron-soft text-saffron-ink",
  fiqh: "bg-plum/10 text-plum",
  aqeedah: "bg-coral/10 text-coral",
  seerah: "bg-turquoise/15 text-[#0b6f67]",
  hadith: "bg-coral/10 text-coral",
  arabic: "bg-turquoise/15 text-[#0b6f67]",
}

export function subjectTone(subject: string) {
  return (
    subjectTones[subject.trim().toLowerCase()] ?? "bg-cobalt/10 text-cobalt"
  )
}

// Rosette order: the centre lights first in saffron, then rings of cobalt, turquoise and plum, like a zellige medallion.
const ringColours = [
  "var(--saffron)",
  "var(--cobalt)",
  "var(--turquoise)",
  "var(--plum)",
]

export function Mosaic({ lit, compact }: { lit: number; compact?: boolean }) {
  const cells = Array.from({ length: 36 }, (_, index) => index)
  const order = cells
    .map((index) => {
      const x = index % 6
      const y = Math.floor(index / 6)
      return { index, distance: Math.hypot(x - 2.5, y - 2.5) }
    })
    .sort((a, b) => a.distance - b.distance)
  const on = new Set(order.slice(0, lit).map((item) => item.index))
  const ringOf = new Map(
    order.map((item) => [item.index, Math.min(3, Math.floor(item.distance))])
  )
  return (
    <div
      className={
        compact
          ? "grid w-28 grid-cols-6 gap-0.5"
          : "grid max-w-xs grid-cols-6 gap-1"
      }
    >
      {cells.map((index) => (
        <span
          key={index}
          className="aspect-square rounded-[3px] bg-muted transition-colors duration-200 ease-(--ease-out)"
          style={
            on.has(index)
              ? { background: ringColours[ringOf.get(index) ?? 0] }
              : undefined
          }
        />
      ))}
    </div>
  )
}

function easeOut(t: number) {
  let low = 0
  let high = 1
  for (let step = 0; step < 12; step += 1) {
    const mid = (low + high) / 2
    const x =
      3 * (1 - mid) * (1 - mid) * mid * 0.23 +
      3 * (1 - mid) * mid * mid * 0.32 +
      mid ** 3
    if (x < t) low = mid
    else high = mid
  }
  const mid = (low + high) / 2
  return 3 * (1 - mid) * (1 - mid) * mid + 3 * (1 - mid) * mid * mid + mid ** 3
}

export function CountUp({ to, calm }: { to: number; calm: boolean }) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    if (calm) return
    const start = performance.now()
    let frame = 0
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 800)
      setValue(Math.round(to * easeOut(t)))
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [calm, to])
  return <span className="tabular-nums">+{calm ? to : value} XP</span>
}

function supportLine(card: NextCard, young: boolean) {
  const text = young ? `${card.why.split(". ")[0]}.` : card.why
  if (card.kind !== "Due work") return text
  const line = text
    .split(". ")
    .find(
      (part) => part.startsWith("It practises") || part.startsWith("Late work")
    )
  if (!line) return null
  return line.endsWith(".") ? line : `${line}.`
}

const LONDON = "Europe/London"
const DAY_MS = 24 * 60 * 60 * 1000

function londonDay(date: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: LONDON, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date)
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0)
  return Date.UTC(get("year"), get("month") - 1, get("day"))
}

/** How urgent a due date is, in calendar days (UK time). */
export function dueState(dueAt: string, now: number) {
  const due = new Date(dueAt)
  const gap = Math.round((londonDay(due) - londonDay(new Date(now))) / DAY_MS)
  const late = due.getTime() < now
  const tone: "late" | "soon" | "calm" = late ? "late" : gap <= 3 ? "soon" : "calm"
  const headline = late
    ? gap >= 0
      ? "Late · was due earlier today"
      : gap === -1
        ? "Late · was due yesterday"
        : `Late · was due ${-gap} days ago`
    : gap === 0
      ? "Due today"
      : gap === 1
        ? "Due tomorrow"
        : `Due in ${gap} days`
  return { tone, headline, gap, late }
}

const dueTones = {
  late: { box: "bg-coral/[0.07] ring-1 ring-coral/20", strip: "bg-coral", text: "text-coral" },
  soon: { box: "bg-saffron-soft/70 ring-1 ring-saffron/30", strip: "bg-saffron", text: "text-saffron-ink" },
  calm: { box: "bg-secondary/70 ring-1 ring-cobalt/15", strip: "bg-cobalt", text: "text-cobalt" },
  done: { box: "bg-muted/60 ring-1 ring-border", strip: "bg-secondary-foreground", text: "text-secondary-foreground" },
}

/** Calendar tile + countdown + exact day and time. */
export function DueBlock({ dueAt, now, done }: { dueAt: string; now: number; done?: boolean }) {
  const due = new Date(dueAt)
  const state = dueState(dueAt, now)
  const tone = done ? dueTones.done : dueTones[state.tone]
  const month = new Intl.DateTimeFormat("en-GB", { timeZone: LONDON, month: "short" }).format(due)
  const day = new Intl.DateTimeFormat("en-GB", { timeZone: LONDON, day: "numeric" }).format(due)
  const long = new Intl.DateTimeFormat("en-GB", { timeZone: LONDON, weekday: "long", day: "numeric", month: "long" }).format(due)
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: LONDON, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(due)
  return (
    <div className={cn("flex items-center gap-3 rounded-xl p-2 pe-3", tone.box)}>
      <span className="flex w-12 shrink-0 flex-col overflow-hidden rounded-lg bg-white text-center ring-1 ring-black/5" aria-hidden>
        <span className={cn("py-0.5 text-[10px] font-bold tracking-wider text-white uppercase", tone.strip)}>{month}</span>
        <span className="py-1 font-heading text-xl leading-none text-foreground tabular-nums">{day}</span>
      </span>
      <div className="min-w-0">
        <p className={cn("text-sm font-bold", tone.text)}>{done ? `Was due ${long}` : state.headline}</p>
        <p className="mt-0.5 flex items-center gap-1 text-xs text-secondary-foreground">
          <ClockIcon className="size-3" aria-hidden />
          {done ? `by ${time}` : `${long} · by ${time}`}
        </p>
      </div>
      {!done && state.late ? (
        <span className="ms-auto hidden shrink-0 rounded-full bg-white/85 px-2 py-0.5 text-[11px] font-semibold text-coral sm:inline">Still counts</span>
      ) : null}
    </div>
  )
}

export function NextCards({
  cards,
  young,
  onOpen,
  dueAtOf,
}: {
  cards: NextCard[]
  young: boolean
  onOpen: (card: NextCard) => void
  dueAtOf?: (card: NextCard) => string | undefined
}) {
  const [now] = useState(() => Date.now())
  if (!cards.length) return <p className="text-base">All done for now.</p>
  return (
    <div className="flex flex-col gap-3">
      {cards.map((card, index) => {
        const primary = index === 0
        const detail = supportLine(card, young)
        const eyebrow =
          card.kind === "Due work"
            ? "Due"
            : card.kind === "Focus point"
              ? "From your teacher"
              : card.kind
        const overdue = card.due === "Late"
        const when =
          !overdue && card.due ? card.due.replace(/^Due /, "") : undefined
        const [subject, ...rest] = card.where.split(" · ").filter(Boolean)
        const topic = rest.join(" · ")
        const dueAt = dueAtOf?.(card)
        return (
          <Surface
            key={card.key}
            className={cn(
              "relative flex flex-col gap-8 overflow-hidden p-5",
              primary && "ring-2 ring-saffron/60"
            )}
          >
            {primary ? (
              <span
                aria-hidden
                className="absolute inset-x-0 top-0 h-1.5 illumination"
              />
            ) : null}
            <div className="flex flex-col gap-6">
              {primary ? (
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-saffron-soft px-2.5 py-1 text-xs font-semibold tracking-wide text-saffron-ink uppercase">
                  <EightStar className="size-3 text-saffron" />
                  Up next
                </span>
              ) : null}
              <CardTitle
                title={card.title}
                trailing={<Stars count={card.stars} dim={card.dim} />}
              />
              <div className="flex flex-col gap-3">
                {subject || topic ? (
                  <div className="flex flex-wrap items-center gap-2">
                    {subject ? (
                      <Badge
                        variant="secondary"
                        className={subjectTone(subject)}
                      >
                        {subject}
                      </Badge>
                    ) : null}
                    {topic ? (
                      <span className="font-sans text-sm text-secondary-foreground">
                        {topic}
                      </span>
                    ) : null}
                  </div>
                ) : null}
                {dueAt ? (
                  <DueBlock dueAt={dueAt} now={now} />
                ) : (
                  <CardFact
                    label={eyebrow}
                    value={when}
                    status={overdue ? <Pill tone="accent">Late</Pill> : undefined}
                  />
                )}
                {detail ? <p className="text-sm">{detail}</p> : null}
              </div>
            </div>
            <CardAction
              variant={primary ? "default" : "outline"}
              onClick={() => onOpen(card)}
            >
              {card.action}
            </CardAction>
          </Surface>
        )
      })}
    </div>
  )
}

export function TextLink({
  href,
  children,
}: {
  href: string
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      className="inline-flex h-12 items-center text-base underline"
    >
      {children}
    </Link>
  )
}
