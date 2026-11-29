import { Logo } from "@/components/logo"

export function AuthFrame({
  title,
  children,
  footer,
}: {
  title: string
  children: React.ReactNode
  footer?: React.ReactNode
}) {
  return (
    <div className="min-h-svh pattern-girih-light">
      <main className="mx-auto flex min-h-svh w-full max-w-md flex-col justify-center gap-8 px-4 py-10">
        <div>
          <Logo href="/" />
          <h1 className="mt-5 font-heading text-[1.75rem] leading-none">
            {title}
          </h1>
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
  )
}
