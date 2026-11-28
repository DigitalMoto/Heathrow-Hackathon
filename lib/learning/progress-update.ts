import type {
  Data,
  Evidence,
  Progress,
  RecitationMark,
  Submission,
} from "@/lib/teacher/types"
import { maxBand, starsForBand, statusBand } from "@/lib/learning/bands"
import {
  difficultyNumber,
  itemFactor,
  modelConfig,
  recitationScore,
  recitationWeight,
  sourceWeight,
} from "./config"
import { isStruggling, replayMastery, type ReplayEvidence } from "./replay"

function subjectKind(data: Data, subtopicId: string): "Recite" | "Understand" | null {
  const subtopic = data.subtopics.find((item) => item.id === subtopicId)
  const topic = data.topics.find((item) => item.id === subtopic?.topicId)
  const subject = data.subjects.find((item) => item.id === topic?.subjectId)
  return subject?.kind ?? null
}

function progressRow(
  data: Data,
  studentId: string,
  subtopicId: string,
): Progress | undefined {
  return data.progress.find(
    (item) => item.studentId === studentId && item.subtopicId === subtopicId,
  )
}

function toReplayEvents(progress: Progress | undefined): ReplayEvidence[] {
  if (!progress) return []
  return progress.evidence
    .filter((item) => !item.voided)
    .map((item) => ({
      id: item.id,
      occurredAt: item.date,
      marksAwarded: parseScore(item.score) * parseMax(item) || 0,
      maxMarks: parseMax(item) || 1,
      difficulty: item.difficulty === "Easy" ? 30 : item.difficulty === "Hard" ? 70 : 50,
      weight: item.weight,
      label: item.title,
      voided: item.voided,
    }))
}

function parseScore(score: string) {
  const match = score.match(/^(\d+(?:\.\d+)?)\s*%?$/)
  if (match) return Number(match[1]) / 100
  const parts = score.split("/")
  if (parts.length === 2) {
    const a = Number(parts[0])
    const b = Number(parts[1])
    return b > 0 ? a / b : 0
  }
  return 0
}

function parseMax(item: Evidence) {
  const parts = item.score.split("/")
  if (parts.length === 2) return Number(parts[1]) || 1
  return 1
}

function upsertProgress(
  data: Data,
  studentId: string,
  subtopicId: string,
  next: Progress,
): Data {
  const exists = data.progress.some(
    (item) => item.studentId === studentId && item.subtopicId === subtopicId,
  )
  return {
    ...data,
    progress: exists
      ? data.progress.map((item) =>
          item.studentId === studentId && item.subtopicId === subtopicId
            ? next
            : item,
        )
      : [...data.progress, next],
  }
}

function applyReplay(
  data: Data,
  studentId: string,
  subtopicId: string,
  newEvidence: Evidence,
  weight: number,
  occurredAt: string,
): Data {
  const existing = progressRow(data, studentId, subtopicId)
  const replayInput = [
    ...toReplayEvents(existing),
    {
      id: newEvidence.id,
      occurredAt,
      marksAwarded: parseScore(newEvidence.score) * (parseMax(newEvidence) || 1),
      maxMarks: parseMax(newEvidence) || 1,
      difficulty:
        newEvidence.difficulty === "Easy"
          ? 30
          : newEvidence.difficulty === "Hard"
            ? 70
            : 50,
      weight,
      label: newEvidence.title,
    },
  ]
  const replay = replayMastery(replayInput)
  const recentScores = replayInput.map((item) =>
    item.maxMarks > 0 ? item.marksAwarded / item.maxMarks : 0,
  )
  const evidenceCount = Math.round(replay.evidenceMass * 10) / 10
  const band = statusBand(replay.mastery, evidenceCount, replay.confidence)
  const bestBand = maxBand(existing?.bestBand ?? band, band)
  const next: Progress = {
    id: existing?.id ?? `${studentId}-${subtopicId}`,
    studentId,
    subtopicId,
    mastery: replay.mastery,
    evidenceCount,
    confidence: replay.confidence,
    struggling: isStruggling(replay.mastery, replay.evidenceMass, recentScores),
    reviewDue: replay.mastery >= 70,
    nextReview: replay.mastery >= 70 ? addDays(occurredAt, 7) : existing?.nextReview,
    reviewBox: replay.mastery >= 70 ? existing?.reviewBox ?? 1 : existing?.reviewBox,
    lastResultAt: occurredAt.slice(0, 10),
    exempt: existing?.exempt,
    bestBand,
    stars: starsForBand(bestBand),
    evidence: [...(existing?.evidence ?? []), newEvidence],
  }
  return upsertProgress(data, studentId, subtopicId, next)
}

function addDays(iso: string, days: number) {
  const date = new Date(iso)
  date.setDate(date.getDate() + days)
  return date.toISOString().slice(0, 10)
}

function writtenWorkAllowed(data: Data, subtopicId: string) {
  const kind = subjectKind(data, subtopicId)
  if (kind !== "Recite") return true
  return modelConfig.allowReciteWrittenWork
}

export function applySubmissionMarkedToData(
  data: Data,
  submissionId: string,
): Data {
  const submission = data.submissions.find((item) => item.id === submissionId)
  if (!submission || submission.status !== "Returned") return data

  const assignment = data.assignments.find(
    (item) => item.id === submission.assignmentId,
  )
  const assessment = data.assessments.find(
    (item) => item.id === assignment?.assessmentId,
  )
  if (!assessment || !assignment) return data

  const occurredAt = submission.handedInAt ?? new Date().toISOString()
  const bySubtopic = new Map<
    string,
    { marks: number; max: number; items: number; difficulties: number[] }
  >()

  for (const item of submission.items) {
    if (item.marks == null || !item.questionId) continue
    const question = data.questions.find((entry) => entry.id === item.questionId)
    if (!question) continue
  const tagCount = question.subtopicIds.length || 1
    for (const subtopicId of question.subtopicIds) {
      if (!writtenWorkAllowed(data, subtopicId)) continue
      const share = 1 / tagCount
      const row = bySubtopic.get(subtopicId) ?? {
        marks: 0,
        max: 0,
        items: 0,
        difficulties: [],
      }
      row.marks += item.marks * share
      row.max += item.max * share
      row.items += share
      row.difficulties.push(difficultyNumber(question.difficulty))
      bySubtopic.set(subtopicId, row)
    }
  }

  if (bySubtopic.size === 0) return data

  const baseWeight = sourceWeight(assessment.kind)
  let next = data

  for (const [subtopicId, bucket] of bySubtopic) {
    const evidenceId = `ev-${submissionId}-${subtopicId}`
    const existing = progressRow(next, submission.studentId, subtopicId)
    if (existing?.evidence.some((item) => item.id === evidenceId)) {
      continue
    }
    const meanDifficulty =
      bucket.difficulties.reduce((sum, value) => sum + value, 0) /
      bucket.difficulties.length
    const weight = baseWeight * itemFactor(bucket.items)
    const scoreText = `${Math.round(bucket.marks)}/${Math.round(bucket.max)}`
    const before = existing?.mastery ?? modelConfig.masteryStart
    const evidence: Evidence = {
      id: evidenceId,
      date: occurredAt,
      title: assessment.title,
      score: scoreText,
      difficulty:
        meanDifficulty <= 35 ? "Easy" : meanDifficulty >= 65 ? "Hard" : "Medium",
      weight,
      before,
      after: before,
      late: submission.late,
    }
    const replayPreview = replayMastery([
      ...toReplayEvents(existing),
      {
        id: evidence.id,
        occurredAt,
        marksAwarded: bucket.marks,
        maxMarks: bucket.max,
        difficulty: meanDifficulty,
        weight,
        label: evidence.title,
      },
    ])
    evidence.after = replayPreview.mastery
    next = applyReplay(
      next,
      submission.studentId,
      subtopicId,
      evidence,
      weight,
      occurredAt,
    )
  }

  return next
}

export function applyRecitationMarkedToData(
  data: Data,
  mark: RecitationMark,
): Data {
  const occurredAt = mark.at
  let next = data
  const tagCount = mark.subtopicIds.length || 1
  const ratingScore = recitationScore(mark.rating)
  const baseWeight = recitationWeight(mark.part)

  for (const subtopicId of mark.subtopicIds) {
    const evidenceId = `ev-rec-${mark.id}-${subtopicId}`
    let existing = progressRow(next, mark.studentId, subtopicId)
    if (existing) {
      const filtered = existing.evidence.filter(
        (item) => !item.id.startsWith(`ev-rec-${mark.id}-`),
      )
      if (filtered.length !== existing.evidence.length) {
        existing = { ...existing, evidence: filtered }
        next = upsertProgress(next, mark.studentId, subtopicId, existing)
      }
    }
    const share = 1 / tagCount
    const marks = ratingScore * 5 * share
    const max = 5 * share
    const weight = baseWeight * share
    const before = existing?.mastery ?? modelConfig.masteryStart
    const evidence: Evidence = {
      id: evidenceId,
      date: occurredAt,
      title: `${mark.portion} · ${mark.part}`,
      score: `${Math.round(marks * 10) / 10}/${Math.round(max * 10) / 10}`,
      difficulty: "Medium",
      weight,
      before,
      after: before,
    }
    const replayPreview = replayMastery([
      ...toReplayEvents(existing),
      {
        id: evidence.id,
        occurredAt,
        marksAwarded: marks,
        maxMarks: max,
        difficulty: 50,
        weight,
        label: evidence.title,
      },
    ])
    evidence.after = replayPreview.mastery
    next = applyReplay(
      next,
      mark.studentId,
      subtopicId,
      evidence,
      weight,
      occurredAt,
    )
  }

  return next
}

/** Rebuild progress slice after submission items change (before return). */
export function submissionHasAllMarks(submission: Submission) {
  return (
    submission.items.length > 0 &&
    submission.items.every((item) => item.marks != null)
  )
}