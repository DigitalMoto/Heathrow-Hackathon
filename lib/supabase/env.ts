import "server-only"

function optional(name: string): string | undefined {
  const value = process.env[name]
  return value?.trim() ? value : undefined
}

function required(name: string): string {
  const value = optional(name)
  if (!value) {
    throw new Error(`Missing ${name}`)
  }
  return value
}

export function supabaseConfigured() {
  return Boolean(
    optional("SUPABASE_URL") &&
      optional("SUPABASE_PUBLISHABLE_KEY") &&
      optional("SUPABASE_SECRET_KEY"),
  )
}

export function supabaseUrl(): string {
  return required("SUPABASE_URL")
}

export function supabasePublishableKey(): string {
  return required("SUPABASE_PUBLISHABLE_KEY")
}

export function supabaseSecretKey(): string {
  return required("SUPABASE_SECRET_KEY")
}