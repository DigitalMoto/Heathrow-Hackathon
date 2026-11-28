import { NextResponse } from "next/server"

import { createSupabaseAdminClient } from "@/lib/supabase/admin"

export async function GET() {
  try {
    const supabase = createSupabaseAdminClient()
    const { error } = await supabase.from("app_data").select("id").limit(1)
    if (error) {
      return NextResponse.json(
        { status: "degraded", supabase: error.message },
        { status: 503 },
      )
    }
    return NextResponse.json({ status: "ok", supabase: "ok" })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error"
    return NextResponse.json({ status: "degraded", supabase: message }, { status: 503 })
  }
}