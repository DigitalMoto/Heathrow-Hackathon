import { cn } from "cn"

export function Pill({
  children,
  tone = "quiet",
  className,
}: {
  children: React.ReactNode
  tone?: "quiet" | "accent"
  className?: string
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 w-fit max-w-full items-center rounded-4xl px-2 font-sans text-xs leading-none",
        tone === "accent" ? "bg-accent/10 text-accent" : "border border-border bg-primary-foreground text-secondary-foreground",
        className,
      )}
    >
      {children}
    </span>
  )
}

export function Meta({ parts, className }: { parts: Array<React.ReactNode | false | null | undefined>; className?: string }) {
  const items = parts.filter((part) => part !== false && part !== null && part !== undefined && part !== "")
  if (items.length === 0) return null
  return (
    <div className={cn("flex flex-wrap items-center gap-1", className)}>
      {items.map((part, index) => (
        <Pill key={index}>{part}</Pill>
      ))}
    </div>
  )
}
