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

export function Surface({ className, children }: { className?: string; children: React.ReactNode }) {
  return <section className={cn("rounded-xl border border-transparent bg-card elevation", className)}>{children}</section>
}

export function Stack({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("flex flex-col gap-3", className)}>{children}</div>
}

export function ListLink({ href, children, onClick }: { href: string; children: React.ReactNode; onClick?: () => void }) {
  return (
    <Link href={href} onClick={onClick} className="student-press card-interactive flex min-h-12 items-center justify-between gap-4 rounded-xl border border-transparent bg-card px-4 py-3 elevation">
      {children}
    </Link>
  )
}

export function CardTitle({ title, trailing }: { title: string; trailing?: React.ReactNode }) {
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

export function QuranPortion({ surah, from, to }: { surah: number; from: number; to: number }) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="mt-1 font-heading text-2xl leading-none">Surah {surah}, ayah {from} to {to}</p>
      </div>
      <div className="flex flex-col gap-2 rounded-lg bg-background px-4 py-6">
        <p className="font-heading text-xl leading-none">The ayahs are not on this screen yet</p>
      </div>
    </div>
  )
}

export function CardFact({ label, value, status }: { label: string; value?: React.ReactNode; status?: React.ReactNode }) {
  const shown = factValue(label, value)
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="min-w-0">
        <p className="font-sans text-sm text-muted-foreground">{label}</p>
        {shown ? <div className="mt-1 font-sans text-base">{shown}</div> : null}
      </div>
      {status ? <div className="shrink-0 font-sans text-sm text-secondary-foreground">{status}</div> : null}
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
      <Button className={className} variant={variant} disabled={disabled} render={<Link href={href} />} nativeButton={false}>
        {inner}
      </Button>
    )
  }
  return (
    <Button className={className} variant={variant} disabled={disabled} onClick={onClick}>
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
    <Link href={href} onClick={onClick} className="student-press card-interactive flex flex-col gap-6 rounded-xl border border-transparent bg-card p-5 elevation">
      {sentence ? (
        <h2 className="font-heading text-2xl leading-snug">{title}</h2>
      ) : (
        <CardTitle title={title} trailing={stars === undefined ? undefined : <Stars count={stars} dim={dim} />} />
      )}
      {label || value ? (
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            {label ? <p className="font-sans text-sm text-muted-foreground">{label}</p> : null}
            {value ? (
              <p className={cn("font-sans text-base", label && "mt-1")}>{factValue(label ?? "", value)}</p>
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
      className={strong ? "bg-accent/10 text-accent" : muted ? "text-muted-foreground" : undefined}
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
    <Badge variant={urgent ? "default" : "secondary"} className={urgent ? "bg-accent/10 text-accent" : undefined}>
      <Icon data-icon="inline-start" />
      {kind}
    </Badge>
  )
}

export function Chevron() {
  return <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground rtl:-scale-x-100" aria-hidden />
}

export function joinMeta(parts: Array<string | false | null | undefined>) {
  return parts.filter((part): part is string => Boolean(part)).join(" · ")
}

export function TitleBlock({ title, meta, trailing, prominent }: { title: string; meta?: string; trailing?: React.ReactNode; prominent?: boolean }) {
  return (
    <div className="flex min-w-0 flex-1 items-start justify-between gap-3">
      <div className="min-w-0">
        <p className={prominent ? "font-heading text-xl" : "font-heading text-base"}>{title}</p>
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
              fill={lit ? (dim ? "oklch(0.78 0.14 85 / 0.4)" : "#eda100") : "none"}
              stroke={lit && !dim ? "#8a5d00" : "#898781"}
              strokeWidth="1.5"
            />
          </svg>
        )
      })}
    </span>
  )
}

export function LevelRing({ level, into, span }: { level: number; into: number; span: number }) {
  const progress = span === 0 ? 0 : Math.min(1, into / span)
  const dash = 100 - progress * 100
  return (
    <svg viewBox="0 0 36 36" className="size-14" aria-label={`Level ${level}`}>
      <circle cx="18" cy="18" r="15" fill="none" stroke="var(--muted)" strokeWidth="3" />
      <circle
        className="student-ring"
        cx="18"
        cy="18"
        r="15"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="3"
        pathLength={100}
        strokeDasharray="100"
        strokeDashoffset={dash}
        strokeLinecap="butt"
        transform="rotate(-90 18 18)"
      />
      <text x="18" y="20" textAnchor="middle" className="fill-foreground text-[11px]" style={{ fontSize: 11 }}>
        {level}
      </text>
    </svg>
  )
}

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
  return (
    <div className={compact ? "grid w-28 grid-cols-6 gap-0.5" : "grid max-w-xs grid-cols-6 gap-1"}>
      {cells.map((index) => (
        <span key={index} className={on.has(index) ? "aspect-square bg-accent transition-colors duration-200 ease-(--ease-out)" : "aspect-square bg-muted transition-colors duration-200 ease-(--ease-out)"} />
      ))}
    </div>
  )
}

function easeOut(t: number) {
  let low = 0
  let high = 1
  for (let step = 0; step < 12; step += 1) {
    const mid = (low + high) / 2
    const x = 3 * (1 - mid) * (1 - mid) * mid * 0.23 + 3 * (1 - mid) * mid * mid * 0.32 + mid ** 3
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
  const line = text.split(". ").find((part) => part.startsWith("It practises") || part.startsWith("Late work"))
  if (!line) return null
  return line.endsWith(".") ? line : `${line}.`
}

export function NextCards({ cards, young, onOpen }: { cards: NextCard[]; young: boolean; onOpen: (card: NextCard) => void }) {
  if (!cards.length) return <p className="text-base">All done for now.</p>
  return (
    <div className="flex flex-col gap-3">
      {cards.map((card, index) => {
        const primary = index === 0
        const detail = supportLine(card, young)
        const eyebrow = card.kind === "Due work" ? "Due" : card.kind === "Focus point" ? "Focus" : card.kind
        const overdue = card.due === "Late"
        const when = !overdue && card.due ? card.due.replace(/^Due /, "") : undefined
        const [subject, ...rest] = card.where.split(" · ").filter(Boolean)
        const topic = rest.join(" · ")
        return (
          <Surface key={card.key} className="flex flex-col gap-8 p-5">
            <div className="flex flex-col gap-6">
              <CardTitle title={card.title} trailing={<Stars count={card.stars} dim={card.dim} />} />
              <div className="flex flex-col gap-3">
                {subject || topic ? (
                  <div className="flex flex-wrap items-center gap-2">
                    {subject ? <Badge variant="secondary" className="bg-accent/10 text-accent">{subject}</Badge> : null}
                    {topic ? <span className="font-sans text-sm text-secondary-foreground">{topic}</span> : null}
                  </div>
                ) : null}
                <CardFact label={eyebrow} value={when} status={overdue ? <Pill tone="accent">Late</Pill> : undefined} />
                {detail ? <p className="text-sm">{detail}</p> : null}
              </div>
            </div>
            <CardAction variant={primary ? "default" : "outline"} onClick={() => onOpen(card)}>
              {card.action}
            </CardAction>
          </Surface>
        )
      })}
    </div>
  )
}

export function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex h-12 items-center text-base underline">
      {children}
    </Link>
  )
}
