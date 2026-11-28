import type { Band } from "@/lib/teacher/types"

const ORDER: Record<Band, number> = {
  "Not started": 0,
  Learning: 1,
  Practising: 2,
  Secure: 3,
  Mastered: 4,
}

export function statusBand(
  mastery: number,
  evidenceMass: number,
  confidence: number,
): Band {
  if (evidenceMass <= 0) return "Not started"
  if (mastery >= 90 && evidenceMass >= 3 && confidence >= 0.6) return "Mastered"
  if (mastery >= 70 && evidenceMass >= 2) return "Secure"
  if (mastery >= 40) return "Practising"
  if (mastery > 0 || evidenceMass > 0) return "Learning"
  return "Not started"
}

export function starsForBand(band: Band) {
  if (band === "Mastered") return 3
  if (band === "Secure") return 2
  if (band === "Practising") return 1
  return 0
}

export function maxBand(a: Band, b: Band): Band {
  return ORDER[a] >= ORDER[b] ? a : b
}