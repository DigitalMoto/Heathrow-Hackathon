"use client"

import Link from "next/link"
import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { fetchWorkList, type WorkListItem } from "@/lib/student/client"

export default function StudentWorkPage() {
  const [items, setItems] = useState<WorkListItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    void fetchWorkList("due")
      .then((payload) => setItems(payload.items))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  return (
    <main className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 py-8">
      <Card>
        <CardHeader>
          <CardTitle>My work</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {loading ? <p className="text-sm">Loading…</p> : null}
          {error ? <p className="text-destructive text-sm">{error}</p> : null}
          {!loading && !error && items.length === 0 ? (
            <p className="text-sm">Nothing due right now.</p>
          ) : null}
          {items.map((item) => (
            <div
              key={item.assignmentId}
              className="flex flex-col gap-2 border p-3 text-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-medium">{item.title}</p>
                <p className="text-muted-foreground">
                  {item.kind} · due {new Date(item.dueAt).toLocaleString("en-GB")} ·{" "}
                  {item.status}
                  {item.isLate ? " · late" : ""}
                </p>
              </div>
              {item.status === "Not started" || item.status === "Handed in" ? (
                <Link href={`/student/work/${item.assignmentId}`}>
                  <Button className="h-11 shrink-0">
                    {item.status === "Not started" ? "Start" : "View"}
                  </Button>
                </Link>
              ) : (
                <Link href={`/student/work/${item.assignmentId}`}>
                  <Button variant="outline" className="h-11 shrink-0">
                    Result
                  </Button>
                </Link>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </main>
  )
}