import Link from "next/link"

import { cn } from "cn"

const heights = {
  sm: "h-10",
  md: "h-16",
  lg: "h-28",
} as const

// The source PNG is brown. We use it as a mask and paint it in the brand jewel
// colours: a gold mark over an emerald wordmark.
const paint: React.CSSProperties = {
  background: "linear-gradient(180deg, var(--gold) 0%, #c48d14 46%, var(--emerald) 60%, var(--emerald-deep) 100%)",
  WebkitMaskImage: "url(/sabaq-logo2.png)",
  maskImage: "url(/sabaq-logo2.png)",
  WebkitMaskSize: "contain",
  maskSize: "contain",
  WebkitMaskRepeat: "no-repeat",
  maskRepeat: "no-repeat",
  WebkitMaskPosition: "center",
  maskPosition: "center",
}

export function Logo({
  size = "md",
  href,
  className,
}: {
  size?: keyof typeof heights
  href?: string
  className?: string
}) {
  const image = <span role="img" aria-label="Sabaq" className={cn(heights[size], "inline-block aspect-[1302/1208]")} style={paint} />
  if (!href) return <span className={cn("inline-flex w-fit", className)}>{image}</span>
  return (
    <Link href={href} className={cn("inline-flex w-fit", className)}>
      {image}
    </Link>
  )
}
