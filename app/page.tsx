import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import { Logo } from "@/components/logo"

export default function HomePage() {
  return (
    <div className="min-h-svh pattern-girih-light">
      <main className="mx-auto flex min-h-svh w-full max-w-md flex-col justify-center gap-8 px-4 py-10">
        <h1>
          <Logo size="lg" />
        </h1>
        <div className="flex flex-col gap-3">
          <Link
            href="/student/login"
            className="pressable flex items-center justify-between gap-4 rounded-xl bg-card px-5 py-5 pe-4 elevation"
          >
            <span className="font-heading text-2xl leading-none">Student</span>
            <ArrowRightIcon className="size-4 shrink-0 text-muted-foreground" />
          </Link>
          <Link
            href="/login"
            className="pressable flex items-center justify-between gap-4 rounded-xl bg-card px-5 py-5 pe-4 elevation"
          >
            <span className="font-heading text-2xl leading-none">Staff</span>
            <ArrowRightIcon className="size-4 shrink-0 text-muted-foreground" />
          </Link>
        </div>
        <p className="font-sans text-xs text-muted-foreground">
          Quran text: Tanzil Project,{" "}
          <a href="https://tanzil.net" className="underline">
            tanzil.net
          </a>
          . Licence CC BY 3.0.
        </p>
      </main>
    </div>
  )
}
