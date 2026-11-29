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
  // Iznik cobalt scale, light to dark so it still reads in greyscale.
  "Not started": { fill: "#EEF1F8", ink: "#55607A", border: "#DDE2EE" },
  Learning: { fill: "#D3DEFB", ink: "#13203F" },
  Practising: { fill: "#93B0F4", ink: "#13203F" },
  Secure: { fill: "#3F68D0", ink: "#ffffff" },
  Mastered: { fill: "#1C3A9E", ink: "#ffffff" },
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
