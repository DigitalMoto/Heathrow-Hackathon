import type { Metadata, Viewport } from "next"
import { Amiri, Fraunces, Geist_Mono, Inter, Noto_Naskh_Arabic } from "next/font/google"

import "./globals.css"
import { Providers } from "@/app/providers"
import { cn } from "@/lib/utils"

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" })

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-fraunces",
})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

const amiri = Amiri({
  subsets: ["arabic", "latin"],
  weight: "400",
  variable: "--font-quran",
})

const naskh = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500"],
  variable: "--font-arabic",
})

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#f7f3ea",
}

export const metadata: Metadata = {
  title: "Sabaq",
  applicationName: "Sabaq",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Sabaq", statusBarStyle: "default" },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        fontMono.variable,
        "font-sans",
        inter.variable,
        fraunces.variable,
        amiri.variable,
        naskh.variable,
      )}
    >
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
