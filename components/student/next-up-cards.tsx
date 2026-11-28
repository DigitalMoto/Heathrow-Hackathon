"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { NextUpCardStudent } from "@/lib/learning/next-up-types"

export function NextUpCards() {
  const router = useRouter()
  const [cards, setCards] = useState<NextUpCardStudent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void fetch("/api/v1/next-up/mine", { credentials: "include" })
      .then(async (response) => {
        if (!response.ok) {
          const json = (await response.json()) as { error?: string }
          throw new Error(json.error ?? "Could not load Next up.")
        }
        return response.json() as Promise<{ cards: NextUpCardStudent[] }>
      })
      .then((payload) => setCards(payload.cards))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p className="text-muted-foreground text-sm">Loading Next up…</p>
  if (error) return <p className="text-destructive text-sm">{error}</p>
  if (!cards.length) {
    return <p className="text-sm">Nothing next right now. Check back after class.</p>
  }

  const [first, ...rest] = cards

  async function startPractice(card: NextUpCardStudent) {
    if (!card.subtopicId) return
    const response = await fetch("/api/v1/next-up/start-practice", {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ subtopicId: card.subtopicId, cardKey: card.key }),
    })
    const json = (await response.json()) as {
      error?: string
      assignmentId?: string
    }
    if (!response.ok || !json.assignmentId) {
      toast.error(json.error ?? "Could not start practice.")
      return
    }
    router.push(`/student/work/${json.assignmentId}`)
  }

  function actionButton(card: NextUpCardStudent, large?: boolean) {
    if (card.action === "work" && card.assignmentId) {
      return (
        <Link href={`/student/work/${card.assignmentId}`}>
          <Button className={large ? "h-12 w-full" : "h-11"}>
            {card.kind === "Due work" ? "Open work" : "Continue"}
          </Button>
        </Link>
      )
    }
    if (card.action === "practice" && card.subtopicId) {
      return (
        <Button
          className={large ? "h-12 w-full" : "h-11"}
          onClick={() => void startPractice(card)}
        >
          Practise
        </Button>
      )
    }
    return null
  }

  return (
    <div className="flex flex-col gap-3">
      <Card className="border-2">
        <CardHeader>
          <CardTitle className="text-base">
            {first.title ?? first.subtopicName ?? first.kind}
          </CardTitle>
          <p className="text-muted-foreground text-sm">{first.why}</p>
        </CardHeader>
        <CardContent>{actionButton(first, true)}</CardContent>
      </Card>
      {rest.map((card) => (
        <Card key={card.key}>
          <CardContent className="flex flex-col gap-3 pt-6">
            <div>
              <p className="font-medium">{card.title ?? card.subtopicName ?? card.kind}</p>
              <p className="text-muted-foreground text-sm">{card.why}</p>
            </div>
            {actionButton(card)}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}