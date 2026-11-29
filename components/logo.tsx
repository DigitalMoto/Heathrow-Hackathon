import Image from "next/image"
import Link from "next/link"

import { cn } from "cn"

const heights = {
  sm: "h-10",
  md: "h-16",
  lg: "h-28",
} as const

export function Logo({
  size = "md",
  href,
  className,
}: {
  size?: keyof typeof heights
  href?: string
  className?: string
}) {
  const image = (
    <Image
      src="/sabaq-logo2.png"
      alt="Sabaq"
      width={1302}
      height={1208}
      preload={size === "lg"}
      className={cn(heights[size], "w-auto")}
    />
  )
  if (!href) return <span className={cn("inline-flex w-fit", className)}>{image}</span>
  return (
    <Link href={href} className={cn("inline-flex w-fit", className)}>
      {image}
    </Link>
  )
}
