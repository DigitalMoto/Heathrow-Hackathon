import type { Metadata, Viewport } from "next"
import { Amiri, Geist_Mono, Noto_Naskh_Arabic, Plus_Jakarta_Sans } from "next/font/google"

import "./globals.css"
import { Providers } from "@/app/providers"
import { cn } from "@/lib/utils"

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans" })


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
  themeColor: "#F6F7FB",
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
        jakarta.variable,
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
