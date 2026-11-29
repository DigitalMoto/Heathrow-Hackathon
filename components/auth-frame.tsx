import { ArabicBackdrop } from "@/components/auth/arabic-backdrop"
import { Logo } from "@/components/logo"

export function AuthFrame({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string
  subtitle?: string
  children: React.ReactNode
  footer?: React.ReactNode
}) {
  return (
    <div className="flex min-h-svh flex-col bg-background lg:grid lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)]">
      <ArabicBackdrop />
      <div className="flex flex-1 items-center justify-center pattern-girih-light">
        <main className="flex w-full max-w-md flex-col gap-7 px-4 py-10 sm:px-6 lg:py-14">
          <div className="student-rise">
            <Logo href="/" />
            <h1 className="mt-6 font-heading text-[2rem] leading-none text-emerald-deep">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-3 text-base text-muted-foreground">{subtitle}</p>
            ) : null}
            <span
              aria-hidden
              className="mt-4 block h-0.5 w-12 rounded-full bg-gold"
            />
          </div>
          {children}
          {footer ? (
            <div className="font-sans text-sm text-secondary-foreground">
              {footer}
            </div>
          ) : null}
          <p className="font-sans text-xs text-muted-foreground">
            Quran text: Tanzil Project,{" "}
            <a href="https://tanzil.net" className="underline">
              tanzil.net
            </a>
            . Licence CC BY 3.0.
          </p>
        </main>
      </div>
    </div>
  )
}
