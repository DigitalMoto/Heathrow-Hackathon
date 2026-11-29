import Link from "next/link"
import {
  ArrowRightIcon,
  GraduationCapIcon,
  LayoutGridIcon,
  MicIcon,
  MoonStarIcon,
  SparklesIcon,
  TrophyIcon,
  UsersIcon,
} from "lucide-react"

import backdrop from "@/components/auth/arabic-backdrop.module.css"
import { LetterField } from "@/components/auth/arabic-backdrop"
import landing from "@/components/landing/landing.module.css"
import { Logo } from "@/components/logo"
import { EightStar, LevelRing, Stars } from "@/components/student/bits"
import { bandFill } from "@/lib/teacher/format"

const features = [
  { icon: SparklesIcon, title: "Practice that adapts", text: "Each child gets the right next skill, from Qaida to Hifz." },
  { icon: TrophyIcon, title: "Stars, streaks and class goals", text: "Gentle motivation that rewards steady effort, not just speed." },
  { icon: LayoutGridIcon, title: "Progress at a glance", text: "Teachers see who needs help and what to reteach, instantly." },
  { icon: MicIcon, title: "Recitation feedback", text: "Students record their recitation. Teachers listen and reply." },
]

const subjects = ["Tajweed", "Qaida", "Hifz", "Aqidah", "Fiqh", "Seerah", "Islamic history"]

// Fixed demo pattern for the teacher preview grid: M mastered, S secure, P practising, L learning, N not started.
const grid = "MSSPMSLSPMSSPPSLMSSPSSMNPSSMSPSLSMS"
const bandOf = { M: "Mastered", S: "Secure", P: "Practising", L: "Learning", N: "Not started" } as const

export default function HomePage() {
  return (
    <div className="pattern-girih-light flex min-h-svh flex-col bg-background lg:grid lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)]">
      {/* Who is signing in */}
      <section className="flex items-center justify-center px-4 py-10 sm:px-8 lg:sticky lg:top-0 lg:order-2 lg:h-svh lg:self-start">
        <div className="flex w-full max-w-md flex-col gap-8">
          <div className="student-rise">
            <Logo size="md" />
            <p lang="ar" dir="rtl" className="font-quran mt-6 w-fit text-gold-ink">
              السَّلَامُ عَلَيْكُمْ
            </p>
            <h1 className="text-[2.1rem] leading-tight text-emerald-deep">Welcome to Sabaq</h1>
            <p className="mt-2 text-base text-muted-foreground">Who is signing in today?</p>
            <span aria-hidden className="mt-4 block h-0.5 w-12 rounded-full bg-gold" />
          </div>
          <nav aria-label="Sign in as" className="flex flex-col gap-3">
            <Choice
              href="/student/login"
              title="Student"
              text="Practise, earn stars and keep your streak going."
              icon={GraduationCapIcon}
              tone="bg-gradient-to-br from-[#f6d978] to-[#c9921a] text-emerald-deep"
              chips={["XP", "Stars", "Streaks"]}
            />
            <Choice
              href="/login"
              title="Staff"
              text="Set work, mark and see every child's progress."
              icon={UsersIcon}
              tone="bg-emerald-deep text-gold"
              chips={["Marking", "Progress tracker", "Class screen"]}
            />
          </nav>
          <div className="flex flex-col gap-2">
            <p className="text-sm text-muted-foreground">New to Sabaq? Ask your school for your sign-in details.</p>
            <p className="font-sans text-xs text-muted-foreground">
              Quran text: Tanzil Project,{" "}
              <a href="https://tanzil.net" className="underline">
                tanzil.net
              </a>
              . Licence CC BY 3.0.
            </p>
          </div>
        </div>
      </section>

      {/* Showcase */}
      <section className={`${landing.field} relative isolate overflow-hidden bg-emerald-deep text-white lg:order-1 lg:min-h-svh`}>
        <div aria-hidden className="pattern-girih absolute inset-0 opacity-80" />
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_45%_at_25%_15%,rgba(217,165,33,0.28),transparent_70%)]" />
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(4,40,33,0.15),transparent_40%,rgba(4,40,33,0.65))]" />
        <LetterField />
        <span aria-hidden className="absolute inset-y-0 right-0 hidden w-px bg-gradient-to-b from-transparent via-gold/60 to-transparent lg:block" />
        <span aria-hidden className="illumination absolute inset-x-0 top-0 h-1 lg:hidden" />

        <div className="relative z-10 mx-auto flex max-w-2xl flex-col gap-12 px-6 py-12 sm:px-10 lg:py-16">
          <div className="flex flex-col gap-5">
            <p
              className={`${backdrop.rise} inline-flex w-fit items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-[0.18em] text-gold-soft uppercase ring-1 ring-white/15`}
              style={{ animationDelay: "0.1s" }}
            >
              <span lang="ar" className="font-arabic text-sm tracking-normal normal-case">
                سَبَق
              </span>
              means lesson
            </p>
            <h2 className={`${backdrop.rise} text-4xl leading-[1.08] font-extrabold text-white sm:text-5xl xl:text-6xl`} style={{ animationDelay: "0.25s" }}>
              Learn the Qur&apos;an with <span className={landing.shine}>joy</span>.
              <br />
              Teach with <span className={landing.shine}>clarity</span>.
            </h2>
            <p className={`${backdrop.rise} max-w-xl text-lg text-white/80`} style={{ animationDelay: "0.4s" }}>
              Sabaq brings Tajweed, Hifz and Islamic Studies together. Students practise a little each day and earn stars. Teachers see every
              child&apos;s progress at a glance.
            </p>
          </div>

          <ul className={`${backdrop.rise} grid gap-3 sm:grid-cols-2`} style={{ animationDelay: "0.55s" }}>
            {features.map((feature) => (
              <li key={feature.title} className="flex gap-3 rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10 backdrop-blur-sm">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-gold text-emerald-deep">
                  <feature.icon className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block font-semibold text-white">{feature.title}</span>
                  <span className="mt-0.5 block text-sm text-white/70">{feature.text}</span>
                </span>
              </li>
            ))}
          </ul>

          <div aria-hidden className="grid gap-4 sm:grid-cols-2 lg:relative lg:block lg:h-[540px]">
            <div className={`${landing.float} rounded-2xl bg-white p-4 text-foreground shadow-[0_24px_48px_-20px_rgba(0,0,0,0.6)] lg:absolute lg:top-0 lg:left-0 lg:w-72 lg:-rotate-3`}>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-soft px-2 py-0.5 text-[10px] font-semibold tracking-wide text-gold-ink uppercase">
                <EightStar className="size-2.5 text-gold" />
                Up next
              </span>
              <div className="mt-2 flex items-center justify-between gap-2">
                <p className="text-lg font-bold">Idgham</p>
                <Stars count={2} />
              </div>
              <div className="mt-1 flex items-center gap-1.5">
                <span className="rounded-full bg-emerald/10 px-2 py-0.5 text-[11px] font-semibold text-emerald">Tajweed</span>
                <span className="text-[11px] text-muted-foreground">Noon sakinah and tanween</span>
              </div>
              <div className="mt-3 flex items-center gap-2 rounded-lg bg-gold-soft/70 p-1.5 ring-1 ring-gold/30">
                <span className="flex w-9 flex-col overflow-hidden rounded-md bg-white text-center ring-1 ring-black/5">
                  <span className="bg-gold py-px text-[8px] font-bold text-white uppercase">Dec</span>
                  <span className="py-0.5 text-sm font-bold tabular-nums">2</span>
                </span>
                <span>
                  <span className="block text-xs font-bold text-gold-ink">Due tomorrow</span>
                  <span className="block text-[10px] text-secondary-foreground">Wednesday · by 17:00</span>
                </span>
              </div>
              <span className="mt-3 flex h-9 items-center justify-between rounded-lg bg-primary px-3 text-sm font-semibold text-white">
                Start
                <ArrowRightIcon className="size-4" />
              </span>
            </div>

            <div className={`${landing.floatSlow} rounded-2xl bg-white p-4 text-foreground shadow-[0_24px_48px_-20px_rgba(0,0,0,0.6)] lg:absolute lg:top-10 lg:right-0 lg:w-64 lg:rotate-3`}>
              <div className="flex items-center gap-3">
                <LevelRing level={7} into={60} span={100} />
                <div>
                  <p className="text-lg font-bold">Level 7</p>
                  <p className="text-xs text-muted-foreground">40 XP to level 8</p>
                </div>
              </div>
              <div className="mt-3 flex gap-1">
                {Array.from({ length: 8 }, (_, index) => (
                  <span key={index} className={`flex size-6 items-center justify-center rounded-md ${index >= 2 ? "bg-gold text-emerald-deep" : "bg-muted text-transparent"}`}>
                    <MoonStarIcon className="size-3" />
                  </span>
                ))}
              </div>
              <p className="mt-2 text-xs font-semibold text-gold-ink">6 week streak · MashaAllah!</p>
            </div>

            <div className={`${landing.floatAlt} rounded-2xl bg-white p-4 text-foreground shadow-[0_24px_48px_-20px_rgba(0,0,0,0.6)] sm:col-span-2 lg:absolute lg:bottom-0 lg:left-[24%] lg:w-72 lg:-rotate-1`}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold">Class 3A progress</p>
                <span className="rounded-full bg-emerald/10 px-2 py-0.5 text-[11px] font-semibold text-emerald">Average 74</span>
              </div>
              <div className="mt-3 grid grid-cols-7 gap-1">
                {grid.split("").map((code, index) => {
                  const band = bandFill[bandOf[code as keyof typeof bandOf]]
                  return <span key={index} className="aspect-square rounded-[4px]" style={{ background: band.fill, border: `1px solid ${band.border ?? band.fill}` }} />
                })}
              </div>
              <p className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-ruby">
                <span className="size-2 rounded-full bg-ruby" />2 students may need help with Ikhfa
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <p className="text-xs font-semibold tracking-[0.18em] text-white/60 uppercase">Everything your madrasah teaches</p>
            <div className="flex flex-wrap gap-2">
              {subjects.map((subject) => (
                <span key={subject} className="rounded-full bg-white/10 px-3 py-1 text-sm font-medium text-white ring-1 ring-white/15">
                  {subject}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

function Choice({
  href,
  title,
  text,
  icon: Icon,
  tone,
  chips,
}: {
  href: string
  title: string
  text: string
  icon: React.ComponentType<{ className?: string }>
  tone: string
  chips: string[]
}) {
  return (
    <Link
      href={href}
      className="group pressable relative flex items-center gap-4 overflow-hidden rounded-2xl border border-border/70 bg-card p-5 elevation transition-[translate,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-emerald/30 hover:shadow-[0_18px_36px_-18px_rgba(7,70,58,0.55)] focus-visible:ring-3 focus-visible:ring-gold/60 focus-visible:outline-none"
    >
      <span className={`inline-flex size-14 shrink-0 items-center justify-center rounded-2xl shadow-[0_6px_16px_-8px_rgba(7,70,58,0.6)] ${tone}`}>
        <Icon className="size-7" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-2xl leading-tight font-bold text-emerald-deep">{title}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{text}</span>
        <span className="mt-2 flex flex-wrap gap-1">
          {chips.map((chip) => (
            <span key={chip} className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-secondary-foreground">
              {chip}
            </span>
          ))}
        </span>
      </span>
      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-white transition-transform duration-200 group-hover:translate-x-0.5">
        <ArrowRightIcon className="size-5" />
      </span>
    </Link>
  )
}
