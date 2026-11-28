import {
  applyRecitationMarkedToData,
  applySubmissionMarkedToData,
} from "@/lib/learning/progress-update"
import {
  awardBandUpXp,
  awardWorkXp,
  awardXpForRecitation,
  snapshotStudentBands,
  updateProgressBands,
} from "@/lib/learning/xp"
import type { Assessment, Data, RecitationMark, Submission } from "@/lib/teacher/types"

function touchedSubtopics(data: Data, submission: Submission) {
  const ids = new Set<string>()
  for (const item of submission.items) {
    if (!item.questionId) continue
    const question = data.questions.find((entry) => entry.id === item.questionId)
    question?.subtopicIds.forEach((id) => ids.add(id))
  }
  return ids
}

export function finalizeReturnedSubmission(
  data: Data,
  submissionId: string,
): { data: Data; xpAwarded: number; messages: string[] } {
  const submission = data.submissions.find((item) => item.id === submissionId)
  if (!submission || submission.status !== "Returned") {
    return { data, xpAwarded: 0, messages: [] }
  }

  const assignment = data.assignments.find(
    (item) => item.id === submission.assignmentId,
  )
  const assessment = data.assessments.find(
    (item) => item.id === assignment?.assessmentId,
  )
  if (!assessment || !assignment) {
    return { data, xpAwarded: 0, messages: [] }
  }

  const before = snapshotStudentBands(
    data,
    submission.studentId,
    touchedSubtopics(data, submission),
  )
  const earnedAt = submission.handedInAt ?? new Date().toISOString()

  let next = applySubmissionMarkedToData(data, submissionId)
  next = updateProgressBands(next, submission.studentId)

  const band = awardBandUpXp(next, submission.studentId, before, earnedAt)
  next = band.data

  const work = awardWorkXp(next, submission, assessment)
  next = work.data

  return {
    data: next,
    xpAwarded: band.points + work.points,
    messages: work.messages,
  }
}

export function finalizeRecitationMark(
  data: Data,
  mark: RecitationMark,
): { data: Data; xpAwarded: number } {
  const before = snapshotStudentBands(
    data,
    mark.studentId,
    new Set(mark.subtopicIds),
  )
  let next = applyRecitationMarkedToData(data, mark)
  next = updateProgressBands(next, mark.studentId)
  const band = awardBandUpXp(next, mark.studentId, before, mark.at)
  next = band.data
  const rec = awardXpForRecitation(next, mark)
  return { data: rec.data, xpAwarded: band.points + rec.points }
}