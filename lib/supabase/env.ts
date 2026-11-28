import "server-only"

function required(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Missing ${name}`)
  }
  return value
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
