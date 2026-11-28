import type { Data } from "@/lib/teacher/types"

export function loops(data: Data, self: string, prerequisites: string[]) {
  const seen = new Set<string>()
  const visit = (id: string): boolean => {
    if (id === self) return true
    if (seen.has(id)) return false
    seen.add(id)
    const node = data.subtopics.find((item) => item.id === id)
    return (node?.prerequisiteIds ?? []).some(visit)
  }
  return prerequisites.some(visit)
}