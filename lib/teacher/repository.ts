import "server-only"

import { ensureStudentStats } from "@/lib/learning/xp"
import { ensureDemoExamHomework } from "@/lib/seed/demo-exam-homework"
import { ensureDemoShowcase } from "@/lib/seed/demo-showcase"
import { ensureOakCurriculum } from "@/lib/seed/ensure-oak-curriculum"
import { RECITE_SUBJECT_IDS } from "@/lib/seed/recite-curriculum"
import { createSeed } from "@/lib/teacher/seed"
import type { Data } from "@/lib/teacher/types"
import { createSupabaseAdminClient } from "@/lib/supabase/admin"

const ROW_ID = "primary"

export async function loadTeacherData(): Promise<{ data: Data; version: number }> {
  const supabase = createSupabaseAdminClient()
  const { data: row, error } = await supabase
    .from("app_data")
    .select("payload, version")
    .eq("id", ROW_ID)
    .maybeSingle()

  if (error) {
    throw new Error(error.message)
  }

  if (!row?.payload) {
    const seed = ensureOakCurriculum(createSeed())
    const version = await saveTeacherData(seed, 0)
    return { data: seed, version }
  }

  const payload = row.payload as Data
  const merged = ensureOakCurriculum(payload)
  // Adds the showcase demo records that are missing; never changes existing ones.
  const showcase = ensureDemoShowcase({
    ...merged,
    xpEntries: merged.xpEntries ?? [],
    studentStats: merged.studentStats ?? [],
  })
  const examPack = ensureDemoExamHomework(showcase.data)
  const withStats = ensureStudentStats(examPack.data)
  const version = Number(row.version ?? 1)
  const hadLegacyFiqh = payload.subjects.some((item) => item.id === "subject-fiqh")
  const hadRecite = payload.subjects.some((item) => RECITE_SUBJECT_IDS.has(item.id))
  const hadOak = payload.subjects.some((item) => item.id.startsWith("subject-oak-"))
  const hadOakQuiz = payload.questions.some((item) =>
    item.id.startsWith("q-oak-exit"),
  )
  const needsPersist =
    hadLegacyFiqh ||
    !hadRecite ||
    !hadOak ||
    (!hadOakQuiz && merged.questions.some((item) => item.id.startsWith("q-oak-exit"))) ||
    showcase.added ||
    examPack.added
  if (needsPersist) {
    const nextVersion = await saveTeacherData(withStats, version)
    return { data: withStats, version: nextVersion }
  }
  return {
    data: withStats,
    version,
  }
}

export async function saveTeacherData(
  payload: Data,
  expectedVersion: number,
): Promise<number> {
  const supabase = createSupabaseAdminClient()
  const nextVersion = expectedVersion + 1

  if (expectedVersion === 0) {
    const { data, error } = await supabase
      .from("app_data")
      .upsert({
        id: ROW_ID,
        payload,
        version: 1,
        updated_at: new Date().toISOString(),
      })
      .select("version")
      .single()

    if (error) throw new Error(error.message)
    return Number(data?.version ?? 1)
  }

  const { data, error } = await supabase
    .from("app_data")
    .update({
      payload,
      version: nextVersion,
      updated_at: new Date().toISOString(),
    })
    .eq("id", ROW_ID)
    .eq("version", expectedVersion)
    .select("version")
    .maybeSingle()

  if (error) throw new Error(error.message)
  if (!data) {
    throw new Error("Someone else changed the data. Reload and try again.")
  }
  return Number(data.version)
}