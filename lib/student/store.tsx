"use client"

import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore } from "react"

import { createSeed } from "@/lib/teacher/seed"
import type { Data, Question, Submission, SubmissionStatus } from "@/lib/teacher/types"
import {
  fetchBootstrap,
  handInSubmission,
  startPractice,
  startSubmission,
  studentApiEnabled,
  studentLogin,
  studentLogout,
  type StudentBootstrap,
  StudentApiError,
} from "@/lib/student/client"
import {
  levelOf,
  markAnswer,
  type MotionSetting,
  scoreOf,
  xpLines,
} from "@/lib/student/engine"

const SESSION_KEY = "sabaq-student-session"
const DEVICE_KEY = "sabaq-student-device"
const TWELVE_HOURS = 12 * 60 * 60 * 1000

export const pictures = [
  { id: 1, name: "Star" },
  { id: 2, name: "Crescent" },
  { id: 3, name: "Lantern" },
  { id: 4, name: "Book" },
  { id: 5, name: "Pen" },
  { id: 6, name: "Dome" },
  { id: 7, name: "Leaf" },
  { id: 8, name: "Flower" },
  { id: 9, name: "Cloud" },
]

const pictureCodes: Record<string, number[]> = { "stu-samia": [1, 3, 6] }

type Session = { studentId: string; signedInAt: number; count: number }
type Device = { schoolCode: string; sound: boolean; installDismissed: number | null; fails: number }
type Profile = { motion: MotionSetting; onBoards: boolean; tile: number; totalXp: number; todayXp: number; grace: number }
type Note = { id: string; text: string; href: string; at: string; read: boolean }
type Plan = { assignmentId: string; day: string }
type Play = { answers: Record<string, string>; startedAt?: number; subtopicId?: string }
type Award = { label: string; amount: number }[]

type Result = { ok: true } | { ok: false; error: string }

type StudentApi = {
  ready: boolean
  notice: string | null
  session: Session | null
  data: Data
  device: Device
  profile: Profile
  notes: Note[]
  plans: Plan[]
  plays: Record<string, Play>
  awards: Record<string, Award>
  weekly: Record<string, number>
  tick: number
  signIn: (code: string, username: string, pin: string) => Promise<Result>
  signInPictures: (code: string, username: string, sequence: number[]) => Promise<Result>
  signOut: () => void
  saveAnswer: (submissionId: string, questionId: string, answer: string) => void
  beginAssignment: (assignmentId: string) => Promise<string>
  beginPractice: (subtopicId: string) => Promise<string>
  handIn: (submissionId: string) => Promise<Result>
  planWork: (assignmentId: string, day: string) => void
  setMotion: (motion: MotionSetting) => void
  setSound: (sound: boolean) => void
  setBoards: (on: boolean) => void
  setTile: (tile: number) => void
  markRead: (id: string) => void
  markAll: () => void
  dismissInstall: () => void
  poll: () => void
  record: (subtopicId: string, seconds: number) => void
  pictureCode: (studentId: string) => number[] | null
}

const StudentContext = createContext<StudentApi | null>(null)

function studentData(): Data {
  const data = createSeed()
  data.assessments.push({
    id: "assess-timed",
    schoolId: "school-demo",
    title: "Noon sakinah check",
    kind: "Exam",
    instructions: "One go only. Once you start, the clock keeps running even if you leave.",
    questionIds: ["q-mc", "q-tf"],
    marks: { "q-mc": 1, "q-tf": 1 },
    timeLimit: 20,
    showAnswers: "After return",
    shuffle: false,
    paper: false,
    used: true,
  })
  data.assignments.push({
    id: "work-exam",
    schoolId: "school-demo",
    assessmentId: "assess-timed",
    classId: "class-3a",
    studentIds: data.students.filter((item) => item.classId === "class-3a").map((item) => item.id),
    opensAt: "2026-11-28T09:00:00Z",
    dueAt: "2026-12-05T17:00:00Z",
    note: "",
    status: "Open",
  })
  return data
}

function apiShellData(): Data {
  const seed = createSeed()
  return {
    ...seed,
    staff: [],
    submissions: [],
    students: seed.students.map((item) => ({ ...item, pin: "" })),
  }
}

function weeklySeed(data: Data) {
  const map: Record<string, number> = {}
  data.students.forEach((student, index) => {
    map[student.id] = 36 + ((index * 19) % 80)
  })
  map["stu-aminar"] = 85
  return map
}

function profiles(data: Data): Record<string, Profile> {
  const map: Record<string, Profile> = {}
  data.students.forEach((student, index) => {
    map[student.id] = {
      motion: "Auto",
      onBoards: true,
      tile: index % 24,
      totalXp: student.username === "aminar" ? 900 : 180 + index * 20,
      todayXp: 0,
      grace: student.username === "aminar" ? 1 : 2,
    }
  })
  return map
}

const emptyDevice: Device = { schoolCode: "DEMO", sound: false, installDismissed: null, fails: 0 }

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback
  const raw = localStorage.getItem(key)
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

let deviceCache = emptyDevice
let deviceRaw: string | null = null
let sessionCache: Session | null = null
let sessionRaw: string | null = null
let booted = false

function readDevice() {
  const raw = localStorage.getItem(DEVICE_KEY)
  if (booted && raw === deviceRaw) return deviceCache
  booted = true
  deviceRaw = raw
  deviceCache = raw ? readJson(DEVICE_KEY, emptyDevice) : emptyDevice
  return deviceCache
}

function readSession() {
  const raw = localStorage.getItem(SESSION_KEY)
  if (booted && raw === sessionRaw) return sessionCache
  sessionRaw = raw
  if (!raw) {
    sessionCache = null
    return sessionCache
  }
  const parsed = JSON.parse(raw) as Session
  sessionCache = Date.now() - parsed.signedInAt > TWELVE_HOURS ? null : parsed
  return sessionCache
}

function subscribe() {
  return () => undefined
}

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`
}

export function StudentProvider({ children }: { children: React.ReactNode }) {
  const apiOn = studentApiEnabled()
  const storedDevice = useSyncExternalStore(subscribe, readDevice, () => emptyDevice)
  const storedSession = useSyncExternalStore(subscribe, readSession, () => null)
  const [data, setData] = useState<Data>(() => (apiOn ? apiShellData() : studentData()))
  const [synced, setSynced] = useState(!apiOn)
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [device, setDevice] = useState<Device | undefined>(undefined)
  const [notice, setNotice] = useState<string | null>(null)
  const [profileMap, setProfileMap] = useState(() => profiles(data))
  const [notes, setNotes] = useState<Note[]>([
    {
      id: "note-work",
      text: "New work: Noon sakinah check. Due Saturday.",
      href: "/student/work",
      at: "2026-11-28T09:00:00Z",
      read: false,
    },
  ])
  const [plans, setPlans] = useState<Plan[]>([])
  const [plays, setPlays] = useState<Record<string, Play>>({})
  const [awards, setAwards] = useState<Record<string, Award>>({})
  const [weekly, setWeekly] = useState(() => weeklySeed(data))
  const [tick, setTick] = useState(0)
  const active = session === undefined ? storedSession : session
  const currentDevice = device ?? storedDevice
  const student = data.students.find((item) => item.id === active?.studentId) ?? null
  const profile = student ? profileMap[student.id] : profileMap["stu-aminar"]

  function writeDevice(next: Device) {
    deviceRaw = JSON.stringify(next)
    deviceCache = next
    localStorage.setItem(DEVICE_KEY, deviceRaw)
    setDevice(next)
  }

  function writeSession(next: Session | null) {
    sessionRaw = next ? JSON.stringify(next) : null
    sessionCache = next
    if (next) localStorage.setItem(SESSION_KEY, JSON.stringify(next))
    else localStorage.removeItem(SESSION_KEY)
    setSession(next)
  }

  const applyBootstrap = useCallback((boot: StudentBootstrap) => {
    setData(boot.data)
    setWeekly(boot.weekly)
    setProfileMap((current) => ({
      ...current,
      [boot.student.id]: {
        motion: boot.profile.motion,
        onBoards: boot.profile.onBoards,
        tile: current[boot.student.id]?.tile ?? 0,
        totalXp: boot.profile.totalXp,
        todayXp: boot.profile.todayXp,
        grace: boot.profile.grace,
      },
    }))
  }, [])

  const refreshFromServer = useCallback(async () => {
    const boot = await fetchBootstrap()
    applyBootstrap(boot)
    return boot
  }, [applyBootstrap])

  useEffect(() => {
    if (!apiOn || !active?.studentId) {
      setSynced(true)
      return
    }
    let cancelled = false
    setSynced(false)
    fetchBootstrap()
      .then((boot) => {
        if (cancelled) return
        applyBootstrap(boot)
        setSynced(true)
      })
      .catch((error) => {
        if (cancelled) return
        // Only a rejected session signs the student out. A refresh or link opened while this
        // request is in flight aborts it, and a brief network drop fails it; neither should log out.
        if (error instanceof StudentApiError && error.status === 401) writeSession(null)
        setSynced(true)
      })
    return () => {
      cancelled = true
    }
  }, [active?.studentId, apiOn, applyBootstrap])

  function attempt(code: string, username: string, secretOk: boolean): Result {
    const school = data.schools.find((item) => item.code.toUpperCase() === code.trim().toUpperCase())
    const person = data.students.find(
      (item) => item.schoolId === school?.id && item.username === username.trim().toLowerCase(),
    )
    if (currentDevice.fails >= 5 || person?.status === "Locked out") {
      return { ok: false, error: "Too many tries. Ask your teacher to reset your PIN." }
    }
    if (!school || !person || !secretOk) {
      const fails = currentDevice.fails + 1
      writeDevice({ ...currentDevice, fails, schoolCode: code.trim().toUpperCase() || currentDevice.schoolCode })
      if (fails >= 5 && person) {
        setNotes((current) => [
          {
            id: uid("note"),
            text: `${person.displayName} is locked out. Reset their PIN.`,
            href: "/teacher",
            at: new Date().toISOString(),
            read: false,
          },
          ...current,
        ])
      }
      return {
        ok: false,
        error: fails >= 5
          ? "Too many tries. Ask your teacher to reset your PIN."
          : "Check your school code, username and PIN.",
      }
    }
    const count = (active?.studentId === person.id ? active.count : 0) + 1
    writeDevice({ ...currentDevice, fails: 0, schoolCode: school.code })
    writeSession({ studentId: person.id, signedInAt: Date.now(), count })
    setNotice(null)
    return { ok: true }
  }

  function questionsFor(submissionId: string): Question[] {
    const submission = data.submissions.find((item) => item.id === submissionId)
    const play = plays[submissionId]
    if (play?.subtopicId) {
      return data.questions
        .filter(
          (item) =>
            item.review.status === "Approved" &&
            item.subtopicIds.includes(play.subtopicId ?? "") &&
            item.type !== "Recitation" &&
            item.type !== "Teacher check",
        )
        .slice(0, 4)
    }
    const work = data.assignments.find((item) => item.id === submission?.assignmentId)
    const assessment = data.assessments.find((item) => item.id === work?.assessmentId)
    return (assessment?.questionIds ?? [])
      .map((id) => data.questions.find((item) => item.id === id))
      .filter((item): item is Question => Boolean(item))
  }

  const api: StudentApi = {
      ready: synced,
      notice,
      session: active,
      data,
      device: currentDevice,
      profile,
      notes: notes.filter((item) => !item.href.startsWith("/teacher")),
      plans,
      plays,
      awards,
      weekly,
      tick,
      pictureCode: (studentId) => pictureCodes[studentId] ?? null,
      signIn: async (code, username, pin) => {
        if (!apiOn) {
          const school = data.schools.find((item) => item.code.toUpperCase() === code.trim().toUpperCase())
          const person = data.students.find(
            (item) => item.schoolId === school?.id && item.username === username.trim().toLowerCase(),
          )
          return attempt(code, username, Boolean(person && person.pin === pin.trim()))
        }
        try {
          await studentLogin(code, username, pin)
          writeDevice({ ...currentDevice, fails: 0, schoolCode: code.trim().toUpperCase() })
          const boot = await refreshFromServer()
          const count = (active?.studentId === boot.student.id ? active.count : 0) + 1
          writeSession({ studentId: boot.student.id, signedInAt: Date.now(), count })
          setNotice(null)
          return { ok: true }
        } catch (error) {
          const message = error instanceof Error ? error.message : "Could not sign in."
          const fails = currentDevice.fails + 1
          writeDevice({
            ...currentDevice,
            fails,
            schoolCode: code.trim().toUpperCase() || currentDevice.schoolCode,
          })
          return {
            ok: false,
            error: fails >= 5
              ? "Too many tries. Ask your teacher to reset your PIN."
              : message,
          }
        }
      },
      signInPictures: async (code, username, sequence) => {
        if (apiOn) return { ok: false, error: "Use your PIN to sign in." }
        const school = data.schools.find((item) => item.code.toUpperCase() === code.trim().toUpperCase())
        const person = data.students.find(
          (item) => item.schoolId === school?.id && item.username === username.trim().toLowerCase(),
        )
        const expected = person ? pictureCodes[person.id] : undefined
        const ok = Boolean(expected && expected.join() === sequence.join())
        return attempt(code, username, ok)
      },
      signOut: () => {
        if (apiOn) void studentLogout()
        writeSession(null)
      },
      saveAnswer: (submissionId, questionId, answer) => {
        setPlays((current) => ({
          ...current,
          [submissionId]: {
            ...current[submissionId],
            answers: { ...current[submissionId]?.answers, [questionId]: answer },
          },
        }))
      },
      beginAssignment: async (assignmentId) => {
        if (apiOn) {
          const started = await startSubmission(assignmentId)
          const boot = await refreshFromServer()
          const assessment = boot.data.assessments.find(
            (item) =>
              item.id ===
              boot.data.assignments.find((work) => work.id === assignmentId)?.assessmentId,
          )
          const timed = Boolean(assessment?.timeLimit || started.kind === "Exam")
          setPlays((current) => ({
            ...current,
            [started.submissionId]: {
              answers: current[started.submissionId]?.answers ?? {},
              startedAt: timed
                ? (current[started.submissionId]?.startedAt ?? Date.now())
                : undefined,
            },
          }))
          return started.submissionId
        }
        const existing = data.submissions.find(
          (item) => item.assignmentId === assignmentId && item.studentId === active?.studentId,
        )
        if (existing) {
          const assessment = data.assessments.find(
            (item) => item.id === data.assignments.find((work) => work.id === assignmentId)?.assessmentId,
          )
          if (assessment?.timeLimit && !plays[existing.id]?.startedAt && existing.status === "Not started") {
            setPlays((current) => ({
              ...current,
              [existing.id]: { ...current[existing.id], answers: current[existing.id]?.answers ?? {}, startedAt: Date.now() },
            }))
          }
          return existing.id
        }
        const id = uid("sub")
        const assessment = data.assessments.find(
          (item) => item.id === data.assignments.find((work) => work.id === assignmentId)?.assessmentId,
        )
        const submission: Submission = {
          id,
          assignmentId,
          studentId: active?.studentId ?? "",
          status: "Not started",
          feedback: "",
          savedForLater: false,
          items: [],
        }
        data.submissions.push(submission)
        setPlays((current) => ({
          ...current,
          [id]: { answers: {}, startedAt: assessment?.timeLimit ? Date.now() : undefined },
        }))
        return id
      },
      beginPractice: async (subtopicId) => {
        if (apiOn) {
          const started = await startPractice(subtopicId)
          setPlays((current) => ({
            ...current,
            [started.submissionId]: { answers: {}, subtopicId },
          }))
          await refreshFromServer()
          return started.submissionId
        }
        const id = uid("practice")
        data.submissions.push({
          id,
          assignmentId: "practice",
          studentId: active?.studentId ?? "",
          status: "Not started",
          feedback: "",
          savedForLater: false,
          items: [],
        })
        setPlays((current) => ({ ...current, [id]: { answers: {}, subtopicId } }))
        return id
      },
      handIn: async (submissionId) => {
        const submission = data.submissions.find((item) => item.id === submissionId)
        if (!submission || !student) return { ok: false, error: "This work is not yours." }
        if (submission.status === "Handed in" || submission.status === "Returned") {
          return { ok: false, error: "Handed in" }
        }
        if (apiOn) {
          const answers = Object.entries(plays[submissionId]?.answers ?? {}).map(
            ([questionId, value]) => ({ questionId, value }),
          )
          try {
            const result = await handInSubmission(submissionId, answers)
            const kept: { label: string; amount: number }[] = []
            if (result.xpAwarded) kept.push({ label: "XP", amount: result.xpAwarded })
            if (result.xpMessages?.length) {
              for (const line of result.xpMessages) {
                const match = line.match(/^(.+?)\s*\+(\d+)/)
                if (match) kept.push({ label: match[1].trim(), amount: Number(match[2]) })
              }
            }
            setAwards((current) => ({ ...current, [submissionId]: kept }))
            await refreshFromServer()
            return { ok: true }
          } catch (error) {
            const message = error instanceof Error ? error.message : "Could not hand in."
            if (message.includes("already handed")) return { ok: false, error: "Handed in" }
            return { ok: false, error: message }
          }
        }
        const questions = questionsFor(submissionId)
        const answers = plays[submissionId]?.answers ?? {}
        const work = data.assignments.find((item) => item.id === submission.assignmentId)
        const assessment = data.assessments.find((item) => item.id === work?.assessmentId)
        const late = work ? new Date(work.dueAt).getTime() < Date.now() : false
        submission.items = questions.map((question) => {
          const answer = answers[question.id] ?? ""
          const marked = markAnswer(question, answer)
          return {
            questionId: question.id,
            prompt: question.text,
            answer,
            modelAnswer: question.modelAnswer ?? question.options?.[question.correctOption ?? 0],
            auto: marked.auto,
            marks: marked.marks,
            max: question.marks,
          }
        })
        const practice = Boolean(plays[submissionId]?.subtopicId)
        const waiting = submission.items.some((item) => item.answer && !item.auto)
        const exam = assessment?.kind === "Exam"
        submission.status = (waiting || exam ? "Handed in" : "Returned") as SubmissionStatus
        submission.handedInAt = new Date().toISOString()
        submission.late = late
        const scored = scoreOf(submission)
        const gained = xpLines({ earned: scored.earned, max: scored.max, late, kind: assessment?.kind ?? "Homework", practice, capped: profile.todayXp >= 150 })
        let room = Math.max(0, 150 - profile.todayXp)
        const kept: { label: string; amount: number }[] = []
        for (const line of gained) {
          if (room <= 0) break
          const amount = Math.min(line.amount, room)
          kept.push({ label: line.label, amount })
          room -= amount
        }
        const paid = kept.reduce((sum, line) => sum + line.amount, 0)
        setAwards((current) => ({ ...current, [submissionId]: kept }))
        setProfileMap((current) => ({
          ...current,
          [student.id]: {
            ...current[student.id],
            totalXp: current[student.id].totalXp + paid,
            todayXp: current[student.id].todayXp + paid,
          },
        }))
        setWeekly((current) => {
          const before = current[student.id] ?? 0
          const boardRoom = Math.max(0, 600 - before)
          return { ...current, [student.id]: before + Math.min(paid, boardRoom) }
        })
        if (levelOf(profile.totalXp + paid) > levelOf(profile.totalXp)) {
          setNotes((current) => [
            { id: uid("note"), text: `You reached level ${levelOf(profile.totalXp + paid)}.`, href: "/student/me", at: new Date().toISOString(), read: false },
            ...current,
          ])
        }
        const homeworks = data.submissions.filter(
          (item) => item.studentId === student.id && item.assignmentId !== "practice" && item.status !== "Not started",
        ).length
        if (homeworks === 5) {
          setNotes((current) => [
            { id: uid("note"), text: "You earned the bronze Homework Hero badge.", href: "/student/me/achievements", at: new Date().toISOString(), read: false },
            ...current,
          ])
        }
        return { ok: true }
      },
      planWork: (assignmentId, day) => {
        setPlans((current) => [...current.filter((item) => item.assignmentId !== assignmentId), { assignmentId, day }])
      },
      setMotion: (motion) => {
        if (!student) return
        setProfileMap((current) => ({ ...current, [student.id]: { ...current[student.id], motion } }))
      },
      setSound: (sound) => writeDevice({ ...currentDevice, sound }),
      setBoards: (on) => {
        if (!student) return
        setProfileMap((current) => ({ ...current, [student.id]: { ...current[student.id], onBoards: on } }))
      },
      setTile: (tile) => {
        if (!student) return
        setProfileMap((current) => ({ ...current, [student.id]: { ...current[student.id], tile } }))
      },
      markRead: (id) => setNotes((current) => current.map((item) => (item.id === id ? { ...item, read: true } : item))),
      markAll: () => setNotes((current) => current.map((item) => ({ ...item, read: true }))),
      dismissInstall: () => writeDevice({ ...currentDevice, installDismissed: Date.now() }),
      record: (subtopicId, seconds) => {
        if (!student) return
        const name = data.subtopics.find((item) => item.id === subtopicId)?.name ?? "Recitation"
        data.recordings.push({
          id: uid("rec"),
          studentId: student.id,
          classId: student.classId,
          label: name,
          length: `${seconds}s`,
          handedInAt: new Date().toISOString(),
          daysLeft: 90,
          deleted: false,
          returned: false,
        })
        const room = Math.max(0, 150 - profile.todayXp)
        const paid = Math.min(10, room)
        setAwards((current) => ({ ...current, [`record-${subtopicId}`]: paid ? [{ label: "Practice", amount: paid }] : [] }))
        setProfileMap((current) => ({
          ...current,
          [student.id]: { ...current[student.id], totalXp: current[student.id].totalXp + paid, todayXp: current[student.id].todayXp + paid },
        }))
        setWeekly((current) => {
          const before = current[student.id] ?? 0
          return { ...current, [student.id]: before + Math.min(paid, Math.max(0, 600 - before)) }
        })
        setNotes((current) => [
          { id: uid("note"), text: `Recording sent: ${name}. Your teacher will listen.`, href: "/student/work", at: new Date().toISOString(), read: false },
          ...current,
        ])
        setTick((value) => value + 1)
      },
      poll: () => {
        setWeekly((current) => {
          const ids = Object.keys(current).filter((id) => id !== student?.id)
          if (!ids.length) return current
          const id = ids[Math.floor(Date.now() / 15000) % ids.length]
          return { ...current, [id]: (current[id] ?? 0) + 1 }
        })
        setTick((value) => value + 1)
      },
  }

  return <StudentContext.Provider value={api}>{children}</StudentContext.Provider>
}

export function useStudent() {
  const value = useContext(StudentContext)
  if (!value) throw new Error("useStudent must be used in the student app")
  return value
}
