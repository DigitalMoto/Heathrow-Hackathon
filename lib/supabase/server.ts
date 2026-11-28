import "server-only"

import { createClient } from "@supabase/supabase-js"

import { supabasePublishableKey, supabaseUrl } from "@/lib/supabase/env"

export function createSupabaseServerClient() {
  return createClient(supabaseUrl(), supabasePublishableKey(), {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}
