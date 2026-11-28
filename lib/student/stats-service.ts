import { dayKey, levelProgress } from "@/lib/learning/xp"
import type { Data, Student } from "@/lib/teacher/types"

const DAILY_CAP = 150
const WEEKLY_BOARD_CAP = 600

export function buildStudentStats(data: Data, student: Student) {
  const stats = data.studentStats.find((item) => item.studentId === student.id)
  const progress = levelProgress(stats?.totalXp ?? 0)
  const today = dayKey()
  const todayXp = data.xpEntries
    .filter(
      (item) =>
        item.studentId === student.id &&
        item.dayKey === today &&
        item.kind !== "classGoal" &&
        item.kind !== "helper",
    )
    .reduce((sum, item) => sum + item.points, 0)

  const firstName = student.displayName.split(" ")[0] ?? student.displayName

  return {
    displayName: student.displayName,
    firstName,
    streak: student.streak,
    level: progress.level,
    totalXp: progress.totalXp,
    xpToNextLevel: progress.toNext,
    levelProgress: progress.progress,
    weekBoardXp: stats?.weekBoardXp ?? 0,
    dailyCapReached: todayXp >= DAILY_CAP,
    weeklyBoardCapReached: (stats?.weekBoardXp ?? 0) >= WEEKLY_BOARD_CAP,
  }
}