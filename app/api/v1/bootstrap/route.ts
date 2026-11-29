import { NextResponse } from "next/server"

import { buildStudentStats } from "@/lib/student/stats-service"
import {
  buildStudentSnapshot,
  todayXpForStudent,
  weeklyBoardXp,
} from "@/lib/student/snapshot-service"
import { requireStudent } from "@/lib/server/student-auth"

export async function GET() {
  const auth = await requireStudent()
  if (!auth.ok) return auth.response

  const data = buildStudentSnapshot(auth.data, auth.student)
  const stats = buildStudentStats(auth.data, auth.student)
  const statsRow = auth.data.studentStats.find(
    (item) => item.studentId === auth.student.id,
  )

  return NextResponse.json({
    data,
    stats,
    weekly: weeklyBoardXp(auth.data, auth.student),
    profile: {
      motion: statsRow?.motion ?? "Auto",
      onBoards: statsRow?.isOnBoards ?? true,
      totalXp: stats.totalXp,
      todayXp: todayXpForStudent(auth.data, auth.student.id),
      grace: statsRow?.gracePassesLeft ?? 2,
    },
    school: {
      id: auth.student.schoolId,
      name: data.schools[0]?.name ?? "School",
      code: data.schools[0]?.code ?? "",
    },
    student: {
      id: auth.student.id,
      displayName: auth.student.displayName,
      username: auth.student.username,
      ageBand: auth.student.ageBand,
      classId: auth.student.classId,
      streak: auth.student.streak,
    },
  })
}