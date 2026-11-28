"use client"

import { TooltipProvider } from "@/components/ui/tooltip"
import { Toaster } from "@/components/ui/sonner"
import { ThemeProvider } from "@/components/theme-provider"
import { TeacherProvider } from "@/lib/teacher/store"

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider forcedTheme="light" enableSystem={false}>
      <TooltipProvider>
        <TeacherProvider>
          {children}
          <Toaster duration={4000} />
        </TeacherProvider>
      </TooltipProvider>
    </ThemeProvider>
  )
}
