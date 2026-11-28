import Link from "next/link"

import { Button } from "@/components/ui/button"

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-md flex-col justify-center gap-4 px-4">
      <h1 className="text-xl font-medium">Sabaq</h1>
      <p className="text-sm text-muted-foreground">
        Learning for UK evening and weekend madrasahs.
      </p>
      <Button className="h-11 w-fit" render={<Link href="/login" />} nativeButton={false}>
        Sign in
      </Button>
    </main>
  )
}
