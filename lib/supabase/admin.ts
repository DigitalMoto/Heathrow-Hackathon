import "server-only"

import { createClient } from "@supabase/supabase-js"

import { supabaseSecretKey, supabaseUrl } from "@/lib/supabase/env"

export function createSupabaseAdminClient() {
  return createClient(supabaseUrl(), supabaseSecretKey(), {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}
