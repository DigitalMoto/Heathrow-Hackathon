const london = "Europe/London"

export function formatDay(value: string) {
  const date = new Date(value.length === 10 ? `${value}T12:00:00Z` : value)
  const parts = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: london,
  }).formatToParts(date)
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? ""
  return `${part("weekday")} ${part("day")} ${part("month")}`
}

export function formatWhen(value: string) {
  const date = new Date(value)
  const time = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: london,
  }).format(date)
  return `${formatDay(value)}, ${time}`
}

export function todayIso() {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: london,
  }).format(new Date())
}

export function ageBandLabel(band: "A" | "B" | "C" | "D") {
  if (band === "A") return "A 5 to 7"
  if (band === "B") return "B 8 to 10"
  if (band === "C") return "C 11 to 13"
  return "D 14 to 16"
}

export function bandOfMean(mastery: number) {
  if (mastery >= 90) return "Mastered" as const
  if (mastery >= 70) return "Secure" as const
  if (mastery >= 40) return "Practising" as const
  if (mastery > 0) return "Learning" as const
  return "Not started" as const
}

export const bandFill: Record<
  "Not started" | "Learning" | "Practising" | "Secure" | "Mastered",
  { fill: string; ink: string; border?: string }
> = {
  // Jewel ramp, light to dark so it still reads in greyscale: parchment, light gold, gold, emerald, deep emerald.
  "Not started": { fill: "#f3efe6", ink: "#5d6d67", border: "#e1d9c6" },
  Learning: { fill: "#fbe7b0", ink: "#5c4204", border: "#f1d27d" },
  Practising: { fill: "#e9b949", ink: "#3f2d00" },
  Secure: { fill: "#1b8069", ink: "#ffffff" },
  Mastered: { fill: "#07463a", ink: "#ffffff", border: "#d9a521" },
}

export function suggestUsername(displayName: string) {
  const parts = displayName.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const first = (parts[0] ?? "student").replace(/[^a-z0-9]/g, "")
  const initial = (parts[1]?.[0] ?? "").replace(/[^a-z0-9]/g, "")
  return `${first}${initial}`.slice(0, 20)
}

export function pinError(pin: string) {
  if (!/^\d{4}$/.test(pin)) return "PIN must be four digits."
  if (pin === "0000" || pin === "1234" || new Set(pin).size === 1) {
    return "Choose a PIN that is harder to guess."
  }
  return null
}

export function randomPin() {
  const digits = () => Math.floor(Math.random() * 10)
  let pin = ""
  do {
    pin = `${digits()}${digits()}${digits()}${digits()}`
  } while (pinError(pin))
  return pin
}

export function ratingWord(rating: 1 | 2 | 3 | 4 | 5) {
  if (rating === 5) return "5 Excellent"
  if (rating === 4) return "4 Very good"
  if (rating === 3) return "3 Good"
  if (rating === 2) return "2 Needs practice"
  return "1 Repeat"
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
}
