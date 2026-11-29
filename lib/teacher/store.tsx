"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"

import {
  finalizeRecitationMark,
  finalizeReturnedSubmission,
} from "@/lib/learning/outcome"
import { pinError, suggestUsername, todayIso } from "@/lib/teacher/format"
import { teacherBackendEnabled } from "@/lib/teacher/backend-enabled"
import { loops } from "@/lib/teacher/loops"
import { ensureOakCurriculum } from "@/lib/seed/ensure-oak-curriculum"
import { createSeed } from "@/lib/teacher/seed"
import { uid } from "@/lib/teacher/uid"
import type {
  Assessment,
  AttendanceStatus,
  ClassRoom,
  Data,
  ExceptionMode,
  FocusPoint,
  Lesson,
  Placement,
  Question,
  RecitationMark,
  Role,
  Session,
  Staff,
  Student,
  Submission,
} from "@/lib/teacher/types"

const SESSION_KEY = "sabaq-staff-session"
const CLASS_KEY = "sabaq-selected-class"
const TWELVE_HOURS = 12 * 60 * 60 * 1000

type Result = { ok: true; message?: string } | { ok: false; error: string }

type TeacherApi = {
  ready: boolean
  notice: string | null
  data: Data
  session: Session | null
  staff: Staff | null
  signIn: (email: string, password: string) => Result
  signOut: () => void
  acceptInvite: (token: string, password: string) => Result
  createSchool: (input: {
    name: string
    code: string
    yourName: string
    email: string
    password: string
  }) => Result
  selectedClassId: string | null
  setSelectedClassId: (classId: string) => void
  myClasses: ClassRoom[]
  allClasses: ClassRoom[]
  canSeeClass: (classId: string) => boolean
  canSeeStudent: (studentId: string) => boolean
  addStudent: (input: {
    classId: string
    displayName: string
    username: string
    ageBand: Student["ageBand"]
    pin: string
  }) => Result & { pin?: string; username?: string; code?: string }
  resetPin: (studentId: string, pin: string) => Result & { pin?: string }
  editStudent: (studentId: string, displayName: string, ageBand: Student["ageBand"]) => Result
  saveLearningProfile: (
    studentId: string,
    profile: { learningPreferences: Student["learningPreferences"]; learningNeeds: Student["learningNeeds"] },
  ) => Result
  moveStudent: (studentId: string, classId: string) => Result
  archiveStudent: (studentId: string) => Result
  saveSchool: (patch: Partial<Data["schools"][number]>) => Result
  addTerm: (name: string, start: string, end: string) => Result
  addBreak: (termId: string, monday: string, label: string) => Result
  inviteStaff: (input: {
    fullName: string
    email: string
    role: Role
    classIds: string[]
  }) => Result
  resendInvite: (staffId: string) => Result
  addClass: (input: Omit<ClassRoom, "id" | "schoolId">) => Result
  saveSubtopicOpen: (classId: string, subtopicId: string, open: boolean, also?: string[]) => Result
  setException: (studentId: string, subtopicId: string, mode: ExceptionMode | "follow") => Result
  saveQuestion: (question: Question) => Result
  copyQuestion: (questionId: string) => Result
  archiveQuestion: (questionId: string) => Result
  deleteQuestion: (questionId: string) => Result
  markReviewed: (kind: "question" | "lesson", id: string) => Result
  approveContent: (kind: "question" | "lesson", id: string) => Result
  saveLesson: (lesson: Lesson) => Result
  copyLesson: (lessonId: string) => Result
  archiveLesson: (lessonId: string) => Result
  deleteLesson: (lessonId: string) => Result
  saveAssessment: (assessment: Assessment) => Result
  copyAssessment: (assessmentId: string) => Result
  setWork: (input: {
    assessmentId: string
    classId: string
    studentIds: string[]
    opensAt: string
    dueAt: string
    note: string
    openSubtopics: boolean
  }) => Result
  changeDue: (assignmentId: string, dueAt: string, studentId?: string) => Result
  closeWork: (assignmentId: string) => Result
  removeWork: (assignmentId: string) => Result
  saveSubmission: (submission: Submission, returned: boolean) => Result
  returnAllMarked: () => Result
  saveRecitation: (mark: Omit<RecitationMark, "id" | "at" | "version"> & { id?: string }) => Result
  returnRecording: (recordingId: string, rating: RecitationMark["rating"]) => Result
  addFocus: (input: Omit<FocusPoint, "id" | "schoolId" | "madeBy" | "openedAt" | "status" | "kind"> & { kind?: FocusPoint["kind"] }) => Result
  updateFocus: (id: string, patch: Partial<FocusPoint>) => Result
  saveBoard: (classId: string, patch: Partial<Data["boards"][number]>) => Result
  helperAward: (classId: string, studentId: string) => Result
  resetWeek: (classId: string, reason: string) => Result
  saveAttendance: (classId: string, date: string, session: string, rows: { studentId: string; status: AttendanceStatus }[]) => Result
  savePaperResults: (assignmentId: string, rows: { studentId: string; absent: boolean; marks: Record<string, number> }[]) => Result
  setPlacement: (studentId: string, subjectId: string, level: Placement) => Result
  saveComment: (studentId: string, termId: string, comment: string) => Result
  markNotification: (id: string) => void
  markAllNotifications: () => void
  setShowOtherTraditions: (value: boolean) => void
  saveCurriculum: (kind: "subject" | "topic" | "subtopic", record: Record<string, unknown>) => Result
  archiveSubtopic: (subtopicId: string) => Result
  auditView: (studentId: string) => void
}

const TeacherContext = createContext<TeacherApi | null>(null)

const emptyStored = { session: null as Session | null, classId: "class-3a", notice: null as string | null }

let cachedRaw: string | null = null
let cachedClass: string | null = null
let cachedSnapshot = emptyStored
let hasCache = false

function readStored() {
  const raw = localStorage.getItem(SESSION_KEY)
  const savedClass = localStorage.getItem(CLASS_KEY)
  if (hasCache && raw === cachedRaw && savedClass === cachedClass) return cachedSnapshot
  hasCache = true
  cachedRaw = raw
  cachedClass = savedClass
  const classId = savedClass ?? "class-3a"
  if (!raw) {
    cachedSnapshot = { session: null, classId, notice: null }
    return cachedSnapshot
  }
  const parsed = JSON.parse(raw) as Session
  if (Date.now() - parsed.signedInAt > TWELVE_HOURS) {
    cachedSnapshot = { session: null, classId, notice: "Please sign in again." }
    return cachedSnapshot
  }
  cachedSnapshot = { session: parsed, classId, notice: null }
  return cachedSnapshot
}

function subscribe() {
  return () => undefined
}

export function TeacherProvider({ children }: { children: React.ReactNode }) {
  const stored = useSyncExternalStore(subscribe, readStored, () => emptyStored)
  const [data, setData] = useState<Data>(() => ensureOakCurriculum(createSeed()))
  const [sessionOverride, setSession] = useState<Session | null | undefined>(undefined)
  const [classOverride, setSelected] = useState<string | undefined>(undefined)
  const [noticeOverride, setNotice] = useState<string | null | undefined>(undefined)
  const [hydrated, setHydrated] = useState(!teacherBackendEnabled())
  const dataVersionRef = useRef(1)
  const skipPersistRef = useRef(true)
  const session = sessionOverride === undefined ? stored.session : sessionOverride
  const selectedClassId = classOverride ?? stored.classId
  const notice = noticeOverride === undefined ? stored.notice : noticeOverride
  const ready = hydrated

  const staff = data.staff.find((item) => item.id === session?.staffId) ?? null

  function writeSession(next: Session | null) {
    setSession(next)
    if (next) localStorage.setItem(SESSION_KEY, JSON.stringify(next))
    else localStorage.removeItem(SESSION_KEY)
  }

  function setSelectedClassId(classId: string) {
    setSelected(classId)
    localStorage.setItem(CLASS_KEY, classId)
  }

  useEffect(() => {
    if (!teacherBackendEnabled()) return
    let active = true
    void fetch("/api/teacher/data", { credentials: "include" })
      .then(async (response) => {
        if (!response.ok) return
        return response.json() as Promise<{
          data?: Data
          version?: number
          session?: Session | null
        }>
      })
      .then((payload) => {
        if (!active || !payload?.data) return
        skipPersistRef.current = true
        setData(payload.data)
        if (payload.version) dataVersionRef.current = payload.version
        if (payload.session) writeSession(payload.session)
        skipPersistRef.current = false
        setHydrated(true)
      })
      .catch(() => {
        if (active) setHydrated(true)
      })
    return () => {
      active = false
    }
  }, [])

  const persistData = useCallback((snapshot: Data) => {
    if (!teacherBackendEnabled() || skipPersistRef.current) return
    const version = dataVersionRef.current
    void fetch("/api/teacher/data", {
      method: "PUT",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ data: snapshot, version }),
    })
      .then(async (response) => {
        const json = (await response.json()) as {
          version?: number
          data?: Data
          error?: string
        }
        if (response.ok && json.version) {
          dataVersionRef.current = json.version
          return
        }
        if (response.status === 409 && json.data && json.version) {
          skipPersistRef.current = true
          setData(json.data)
          dataVersionRef.current = json.version
          setNotice("Someone else changed this. Your view was refreshed.")
          skipPersistRef.current = false
        }
      })
      .catch(() => undefined)
  }, [])

  const commit = useCallback(
    (updater: (current: Data) => Data) => {
      setData((current) => {
        const next = updater(current)
        persistData(next)
        return next
      })
    },
    [persistData],
  )

  const api = useMemo<TeacherApi>(() => {
    function audit(action: string, extra?: { studentId?: string; subtopicId?: string; reason?: string }) {
      if (!staff) return
      commit((current) => ({
        ...current,
        audit: [
          {
            id: uid("audit"),
            schoolId: staff.schoolId,
            at: new Date().toISOString(),
            staffId: staff.id,
            action,
            ...extra,
          },
          ...current.audit,
        ],
      }))
    }

    const myClasses = staff
      ? data.classes.filter(
          (item) =>
            item.schoolId === staff.schoolId &&
            (staff.role === "SchoolAdmin" || item.teacherIds.includes(staff.id)),
        )
      : []
    const taught = staff
      ? data.classes.filter(
          (item) => item.schoolId === staff.schoolId && item.teacherIds.includes(staff.id),
        )
      : []

    function canSeeClass(classId: string) {
      return myClasses.some((item) => item.id === classId)
    }

    function canSeeStudent(studentId: string) {
      const student = data.students.find((item) => item.id === studentId)
      return !!student && canSeeClass(student.classId)
    }

    return {
      ready,
      notice,
      data,
      session,
      staff,
      myClasses: staff?.role === "SchoolAdmin" ? taught : myClasses,
      allClasses: myClasses,
      canSeeClass,
      canSeeStudent,
      selectedClassId,
      setSelectedClassId,
      signIn(email, password) {
        const match = data.staff.find(
          (item) => item.email.toLowerCase() === email.trim().toLowerCase() && item.status === "Active",
        )
        if (!match || match.password !== password) {
          return { ok: false, error: "Check your email and password." }
        }
        const nextSession = { staffId: match.id, signedInAt: Date.now() }
        writeSession(nextSession)
        setNotice(null)
        if (teacherBackendEnabled()) {
          void fetch("/api/auth/staff-login", {
            method: "POST",
            credentials: "include",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ email, password }),
          }).catch(() => undefined)
        }
        return { ok: true }
      },
      signOut() {
        writeSession(null)
        if (teacherBackendEnabled()) {
          void fetch("/api/auth/staff-logout", {
            method: "POST",
            credentials: "include",
          }).catch(() => undefined)
        }
      },
      acceptInvite(token, password) {
        const match = data.staff.find((item) => item.inviteToken === token)
        if (!match) return { ok: false, error: "This invite is no longer valid." }
        if (password.length < 8) return { ok: false, error: "Use at least 8 characters." }
        commit((current) => ({
          ...current,
          staff: current.staff.map((item) =>
            item.id === match.id
              ? { ...item, password, status: "Active", inviteToken: undefined }
              : item,
          ),
          notifications: [
            {
              id: uid("note"),
              staffId: current.staff.find((item) => item.role === "SchoolAdmin" && item.schoolId === match.schoolId)?.id ?? match.id,
              text: `${match.fullName} joined Sabaq.`,
              href: "/teacher/school",
              at: new Date().toISOString(),
              read: false,
              email: false,
            },
            ...current.notifications,
          ],
        }))
        return { ok: true, message: "Password saved. Sign in to continue." }
      },
      createSchool(input) {
        const code = input.code.trim().toUpperCase()
        if (!/^[A-Z0-9]{4,8}$/.test(code)) {
          return { ok: false, error: "School code is 4 to 8 capital letters or digits." }
        }
        if (data.schools.some((item) => item.code === code)) {
          return { ok: false, error: "That school code is taken." }
        }
        const nextSchool = uid("school")
        const headId = uid("staff")
        commit((current) => ({
          ...current,
          schools: [
            ...current.schools,
            { id: nextSchool, name: input.name.trim(), code, schoolRace: false, tradition: "Any" },
          ],
          staff: [
            ...current.staff,
            {
              id: headId,
              schoolId: nextSchool,
              fullName: input.yourName.trim(),
              email: input.email.trim().toLowerCase(),
              password: input.password,
              role: "SchoolAdmin",
              status: "Active",
              classIds: [],
            },
          ],
          subjects: [
            ...current.subjects,
            { id: uid("subject"), schoolId: nextSchool, name: "Tajweed", kind: "Recite" },
          ],
          notifications: [
            {
              id: uid("note"),
              staffId: headId,
              text: "Welcome to Sabaq",
              href: "/teacher/school",
              at: new Date().toISOString(),
              read: false,
              email: true,
            },
            ...current.notifications,
          ],
        }))
        writeSession({ staffId: headId, signedInAt: Date.now() })
        return { ok: true }
      },
      addStudent(input) {
        const name = input.displayName.trim()
        if (name.length < 2 || name.length > 20) {
          return { ok: false, error: "Display name is 2 to 20 characters." }
        }
        if (!/^[a-z0-9]{3,20}$/.test(input.username)) {
          return { ok: false, error: "Username is 3 to 20 lowercase letters or digits." }
        }
        if (data.students.some((item) => item.schoolId === staff?.schoolId && item.username === input.username && item.status !== "Archived")) {
          const suggestion = `${suggestUsername(name)}2`
          return { ok: false, error: `That username is taken in this school. Try ${suggestion}.` }
        }
        const weak = pinError(input.pin)
        if (weak) return { ok: false, error: weak }
        const id = uid("stu")
        const room = data.classes.find((item) => item.id === input.classId)
        commit((current) => ({
          ...current,
          students: [
            ...current.students,
            {
              id,
              schoolId: room?.schoolId ?? "",
              classId: input.classId,
              displayName: name,
              username: input.username,
              ageBand: input.ageBand,
              pin: input.pin,
              status: "Active",
              streak: 0,
            },
          ],
          hifzPlans: [
            ...current.hifzPlans,
            {
              studentId: id,
              unit: input.ageBand === "A" || input.ageBand === "B" ? "Lines" : "Pages",
              newLessonSize: 3,
              recentWindow: 7,
              oldCycle: 30,
            },
          ],
        }))
        return {
          ok: true,
          pin: input.pin,
          username: input.username,
          code: data.schools.find((item) => item.id === room?.schoolId)?.code,
        }
      },
      resetPin(studentId, pin) {
        const weak = pinError(pin)
        if (weak) return { ok: false, error: weak }
        const student = data.students.find((item) => item.id === studentId)
        commit((current) => ({
          ...current,
          students: current.students.map((item) =>
            item.id === studentId ? { ...item, pin, status: "Active" } : item,
          ),
          notifications: [
            {
              id: uid("note"),
              staffId: staff?.id ?? "",
              text: `${staff?.fullName ?? "A teacher"} reset the PIN for ${student?.displayName ?? "a student"}.`,
              href: `/teacher/classes/${student?.classId}?tab=students`,
              at: new Date().toISOString(),
              read: false,
              email: true,
            },
            ...current.notifications,
          ],
        }))
        audit("Reset PIN", { studentId })
        return { ok: true, pin }
      },
      editStudent(studentId, displayName, ageBand) {
        if (displayName.trim().length < 2 || displayName.trim().length > 20) {
          return { ok: false, error: "Display name is 2 to 20 characters." }
        }
        commit((current) => ({
          ...current,
          students: current.students.map((item) =>
            item.id === studentId ? { ...item, displayName: displayName.trim(), ageBand } : item,
          ),
        }))
        return { ok: true }
      },
      saveLearningProfile(studentId, profile) {
        commit((current) => ({
          ...current,
          students: current.students.map((item) =>
            item.id === studentId
              ? {
                  ...item,
                  learningPreferences: profile.learningPreferences,
                  learningNeeds: profile.learningNeeds,
                }
              : item,
          ),
        }))
        audit("Learning profile", { studentId })
        return { ok: true }
      },
      moveStudent(studentId, classId) {
        commit((current) => ({
          ...current,
          students: current.students.map((item) =>
            item.id === studentId ? { ...item, classId } : item,
          ),
        }))
        audit("Moved student", { studentId })
        return { ok: true }
      },
      archiveStudent(studentId) {
        commit((current) => ({
          ...current,
          students: current.students.map((item) =>
            item.id === studentId
              ? { ...item, status: "Archived", archivedFromClassId: item.classId }
              : item,
          ),
        }))
        audit("Archived student", { studentId })
        return { ok: true }
      },
      saveSchool(patch) {
        if (!staff) return { ok: false, error: "Sign in again." }
        commit((current) => ({
          ...current,
          schools: current.schools.map((item) =>
            item.id === staff.schoolId ? { ...item, ...patch, code: item.code } : item,
          ),
        }))
        return { ok: true, message: "School settings saved" }
      },
      addTerm(name, start, end) {
        if (!staff) return { ok: false, error: "Sign in again." }
        const overlap = data.terms.some(
          (term) => term.schoolId === staff.schoolId && start <= term.end && end >= term.start,
        )
        if (overlap) return { ok: false, error: "Terms cannot overlap." }
        commit((current) => ({
          ...current,
          terms: [...current.terms, { id: uid("term"), schoolId: staff.schoolId, name, start, end, breaks: [] }],
        }))
        return { ok: true }
      },
      addBreak(termId, monday, label) {
        const term = data.terms.find((item) => item.id === termId)
        if (!term || monday < term.start || monday > term.end) {
          return { ok: false, error: "Break weeks lie inside a term." }
        }
        commit((current) => ({
          ...current,
          terms: current.terms.map((item) =>
            item.id === termId
              ? { ...item, breaks: [...item.breaks, { id: uid("break"), monday, label }] }
              : item,
          ),
        }))
        return { ok: true }
      },
      inviteStaff(input) {
        if (!staff) return { ok: false, error: "Sign in again." }
        if (data.staff.some((item) => item.email.toLowerCase() === input.email.toLowerCase())) {
          return { ok: false, error: "That email is already in use." }
        }
        const token = uid("invite")
        commit((current) => ({
          ...current,
          staff: [
            ...current.staff,
            {
              id: uid("staff"),
              schoolId: staff.schoolId,
              fullName: input.fullName.trim(),
              email: input.email.trim().toLowerCase(),
              password: "",
              role: input.role,
              status: "Invited",
              classIds: input.classIds,
              inviteToken: token,
            },
          ],
        }))
        return { ok: true, message: `Invite ready. Open /accept-invite?token=${token}` }
      },
      resendInvite(staffId) {
        const token = uid("invite")
        commit((current) => ({
          ...current,
          staff: current.staff.map((item) =>
            item.id === staffId ? { ...item, inviteToken: token, status: "Invited" } : item,
          ),
        }))
        return { ok: true, message: `Invite resent. Open /accept-invite?token=${token}` }
      },
      addClass(input) {
        if (!staff) return { ok: false, error: "Sign in again." }
        const id = uid("class")
        commit((current) => ({
          ...current,
          classes: [...current.classes, { ...input, id, schoolId: staff.schoolId }],
          scheme: [
            ...current.scheme,
            ...current.subtopics
              .filter((item) => current.subjects.some((subject) => subject.schoolId === staff.schoolId && current.topics.some((topic) => topic.id === item.topicId && topic.subjectId === subject.id)))
              .map((item) => ({ classId: id, subtopicId: item.id, open: false })),
          ],
          boards: [
            ...current.boards,
            {
              classId: id,
              mode: null,
              tiers: false,
              line: "We learn to please Allah, not to beat each other.",
              goalPerStudent: 100,
              hideTerm: false,
              hideImproved: false,
              hideRace: false,
              hiddenStudentIds: [],
              awayStudentIds: [],
              pauseWeeks: [],
              weeklyXp: {},
              helperAwards: {},
            },
          ],
          staff: current.staff.map((item) =>
            input.teacherIds.includes(item.id)
              ? { ...item, classIds: [...item.classIds, id] }
              : item,
          ),
        }))
        return { ok: true, message: `${input.name} created` }
      },
      saveSubtopicOpen(classId, subtopicId, open, also = []) {
        const ids = [subtopicId, ...also]
        commit((current) => ({
          ...current,
          scheme: current.scheme.map((row) =>
            row.classId === classId && ids.includes(row.subtopicId)
              ? { ...row, open, openedAt: open ? todayIso() : row.openedAt }
              : row,
          ),
        }))
        audit(open ? "Opened subtopic" : "Closed subtopic", { subtopicId })
        return { ok: true }
      },
      setException(studentId, subtopicId, mode) {
        commit((current) => ({
          ...current,
          exceptions:
            mode === "follow"
              ? current.exceptions.filter(
                  (item) => !(item.studentId === studentId && item.subtopicId === subtopicId),
                )
              : [
                  ...current.exceptions.filter(
                    (item) => !(item.studentId === studentId && item.subtopicId === subtopicId),
                  ),
                  { studentId, subtopicId, mode },
                ],
        }))
        audit("Student exception", { studentId, subtopicId, reason: mode })
        return { ok: true }
      },
      saveQuestion(question) {
        if (question.subtopicIds.length < 1 || question.subtopicIds.length > 3) {
          return { ok: false, error: "Add at least one subtopic tag." }
        }
        const id = question.id === "new" ? uid("q") : question.id
        question = { ...question, id }
        const existing = data.questions.find((item) => item.id === question.id)
        if (existing?.used) return { ok: false, error: "This question is used. Make a copy." }
        const textChanged = existing && existing.text !== question.text
        const next = {
          ...question,
          updatedAt: todayIso(),
          review: textChanged
            ? { ...question.review, status: "Draft" as const, reviewedBy: undefined, approvedBy: undefined }
            : question.review,
        }
        commit((current) => ({
          ...current,
          questions: existing
            ? current.questions.map((item) => (item.id === question.id ? next : item))
            : [...current.questions, next],
        }))
        return {
          ok: true,
          message: textChanged ? "Changing the text sends it back for review." : "Question saved",
        }
      },
      copyQuestion(questionId) {
        const source = data.questions.find((item) => item.id === questionId)
        if (!source || !staff) return { ok: false, error: "Question not found." }
        const copy = {
          ...source,
          id: uid("q"),
          used: false,
          text: `${source.text} (copy)`,
          review: { status: "Draft" as const, authorId: staff.id },
          updatedAt: todayIso(),
        }
        commit((current) => ({ ...current, questions: [...current.questions, copy] }))
        return { ok: true, message: copy.id }
      },
      archiveQuestion(questionId) {
        commit((current) => ({
          ...current,
          questions: current.questions.map((item) =>
            item.id === questionId ? { ...item, archived: true } : item,
          ),
        }))
        return { ok: true }
      },
      deleteQuestion(questionId) {
        const source = data.questions.find((item) => item.id === questionId)
        if (source?.used) return { ok: false, error: "A used question can only be archived." }
        commit((current) => ({
          ...current,
          questions: current.questions.filter((item) => item.id !== questionId),
        }))
        return { ok: true }
      },
      markReviewed(kind, id) {
        if (!staff) return { ok: false, error: "Sign in again." }
        const list = kind === "question" ? data.questions : data.lessons
        const item = list.find((entry) => entry.id === id)
        if (!item) return { ok: false, error: "Not found." }
        if (item.review.authorId === staff.id) {
          return { ok: false, error: "You wrote this, so someone else marks it reviewed." }
        }
        const patch = { ...item.review, status: "Reviewed" as const, reviewedBy: staff.id, reviewedAt: todayIso() }
        commit((current) =>
          kind === "question"
            ? { ...current, questions: current.questions.map((entry) => (entry.id === id ? { ...entry, review: patch } : entry)) }
            : { ...current, lessons: current.lessons.map((entry) => (entry.id === id ? { ...entry, review: patch } : entry)) },
        )
        return { ok: true }
      },
      approveContent(kind, id) {
        if (!staff || staff.role !== "SchoolAdmin") {
          return { ok: false, error: "Only the head can approve." }
        }
        const patch = {
          status: "Approved" as const,
          approvedBy: staff.id,
          approvedAt: todayIso(),
        }
        commit((current) =>
          kind === "question"
            ? {
                ...current,
                questions: current.questions.map((entry) =>
                  entry.id === id ? { ...entry, review: { ...entry.review, ...patch } } : entry,
                ),
              }
            : {
                ...current,
                lessons: current.lessons.map((entry) =>
                  entry.id === id ? { ...entry, review: { ...entry.review, ...patch } } : entry,
                ),
              },
        )
        return { ok: true }
      },
      saveLesson(lesson) {
        if (lesson.blocks.some((block) => block.type === "link" && !block.href.startsWith("https://"))) {
          return { ok: false, error: "Links must start with https://" }
        }
        if (lesson.subtopicIds.length < 1) return { ok: false, error: "Add at least one subtopic tag." }
        const id = lesson.id === "new" ? uid("lesson") : lesson.id
        lesson = { ...lesson, id }
        const existing = data.lessons.find((item) => item.id === lesson.id)
        if (existing?.used) return { ok: false, error: "This lesson is used. Make a copy." }
        commit((current) => ({
          ...current,
          lessons: existing
            ? current.lessons.map((item) => (item.id === lesson.id ? { ...lesson, updatedAt: todayIso() } : item))
            : [...current.lessons, { ...lesson, updatedAt: todayIso() }],
        }))
        return { ok: true, message: "Lesson saved" }
      },
      copyLesson(lessonId) {
        const source = data.lessons.find((item) => item.id === lessonId)
        if (!source || !staff) return { ok: false, error: "Lesson not found." }
        const copy = { ...source, id: uid("lesson"), used: false, title: `${source.title} (copy)`, review: { status: "Draft" as const, authorId: staff.id } }
        commit((current) => ({ ...current, lessons: [...current.lessons, copy] }))
        return { ok: true, message: copy.id }
      },
      archiveLesson(lessonId) {
        commit((current) => ({
          ...current,
          lessons: current.lessons.map((item) => (item.id === lessonId ? { ...item, archived: true } : item)),
        }))
        return { ok: true }
      },
      deleteLesson(lessonId) {
        const source = data.lessons.find((item) => item.id === lessonId)
        if (source?.used) return { ok: false, error: "A used lesson can only be archived." }
        commit((current) => ({ ...current, lessons: current.lessons.filter((item) => item.id !== lessonId) }))
        return { ok: true }
      },
      saveAssessment(assessment) {
        if (assessment.kind === "Exam" && !assessment.timeLimit) {
          return { ok: false, error: "Exams need a time limit." }
        }
        if (assessment.id === "new") assessment = { ...assessment, id: uid("assess") }
        if (assessment.used) return { ok: false, error: "This assessment has handed-in work. Make a copy." }
        const drafts = data.questions.filter(
          (item) => assessment.questionIds.includes(item.id) && item.review.status !== "Approved",
        )
        if (drafts.length && !assessment.paper) {
          return { ok: false, error: `${drafts.length} questions are not approved yet.` }
        }
        const existing = data.assessments.some((item) => item.id === assessment.id)
        commit((current) => ({
          ...current,
          assessments: existing
            ? current.assessments.map((item) => (item.id === assessment.id ? assessment : item))
            : [...current.assessments, assessment],
        }))
        return { ok: true, message: "Assessment saved" }
      },
      copyAssessment(assessmentId) {
        const source = data.assessments.find((item) => item.id === assessmentId)
        if (!source) return { ok: false, error: "Assessment not found." }
        const copy = { ...source, id: uid("assess"), used: false, title: `${source.title} (copy)` }
        commit((current) => ({ ...current, assessments: [...current.assessments, copy] }))
        return { ok: true, message: copy.id }
      },
      setWork(input) {
        if (!staff) return { ok: false, error: "Sign in again." }
        const assessment = data.assessments.find((item) => item.id === input.assessmentId)
        if (!assessment) return { ok: false, error: "Choose an assessment." }
        const id = uid("work")
        commit((current) => ({
          ...current,
          assessments: current.assessments.map((item) =>
            item.id === assessment.id ? { ...item, used: true } : item,
          ),
          questions: current.questions.map((item) =>
            assessment.questionIds.includes(item.id) ? { ...item, used: true } : item,
          ),
          assignments: [
            ...current.assignments,
            {
              id,
              schoolId: staff.schoolId,
              assessmentId: assessment.id,
              classId: input.classId,
              studentIds: input.studentIds,
              opensAt: input.opensAt,
              dueAt: input.dueAt,
              note: input.note,
              status: "Open",
            },
          ],
          submissions: input.studentIds.map((studentId) => ({
            id: uid("submission"),
            assignmentId: id,
            studentId,
            status: "Not started" as const,
            feedback: "",
            savedForLater: false,
            items: [],
          })),
          scheme: input.openSubtopics
            ? current.scheme.map((row) => {
                const tagged = current.questions.some(
                  (question) =>
                    assessment.questionIds.includes(question.id) &&
                    question.subtopicIds.includes(row.subtopicId),
                )
                return row.classId === input.classId && tagged ? { ...row, open: true, openedAt: todayIso() } : row
              })
            : current.scheme,
        }))
        const room = data.classes.find((item) => item.id === input.classId)
        return { ok: true, message: `Work set for Class ${room?.name ?? ""}`.trim() }
      },
      changeDue(assignmentId, dueAt) {
        commit((current) => ({
          ...current,
          assignments: current.assignments.map((item) =>
            item.id === assignmentId ? { ...item, dueAt } : item,
          ),
        }))
        return { ok: true, message: "Due date changed" }
      },
      closeWork(assignmentId) {
        commit((current) => ({
          ...current,
          assignments: current.assignments.map((item) =>
            item.id === assignmentId ? { ...item, status: "Closed" } : item,
          ),
        }))
        return { ok: true, message: "Work closed" }
      },
      removeWork(assignmentId) {
        const started = data.submissions.some(
          (item) => item.assignmentId === assignmentId && item.status !== "Not started",
        )
        if (started) return { ok: false, error: "Remove is only available before anyone starts." }
        commit((current) => ({
          ...current,
          assignments: current.assignments.filter((item) => item.id !== assignmentId),
          submissions: current.submissions.filter((item) => item.assignmentId !== assignmentId),
        }))
        return { ok: true }
      },
      saveSubmission(submission, returned) {
        commit((current) => {
          const nextSubmission = {
            ...submission,
            status: returned ? ("Returned" as const) : ("Handed in" as const),
            savedForLater: !returned,
          }
          let next: Data = {
            ...current,
            submissions: current.submissions.map((item) =>
              item.id === submission.id ? nextSubmission : item,
            ),
          }
          if (returned) {
            next = finalizeReturnedSubmission(next, submission.id).data
          }
          return next
        })
        return { ok: true, message: returned ? "Returned to student" : "Saved for later" }
      },
      returnAllMarked() {
        let count = 0
        const returnedIds: string[] = []
        commit((current) => {
          let next: Data = {
            ...current,
            submissions: current.submissions.map((item) => {
              const ready =
                item.status === "Handed in" &&
                item.items.every((entry) => entry.marks != null)
              if (!ready) return item
              count += 1
              returnedIds.push(item.id)
              return { ...item, status: "Returned" as const }
            }),
          }
          for (const id of returnedIds) {
            next = finalizeReturnedSubmission(next, id).data
          }
          return next
        })
        return { ok: true, message: `Returned ${count}` }
      },
      saveRecitation(mark) {
        const existing = data.recitation.find((item) => item.id === mark.id)
        const next: RecitationMark = {
          ...mark,
          id: mark.id ?? uid("rec"),
          at: new Date().toISOString(),
          version: existing ? existing.version + 1 : 1,
        }
        commit((current) => {
          let nextData: Data = {
            ...current,
            recitation: existing
              ? current.recitation.map((item) => (item.id === next.id ? next : item))
              : [next, ...current.recitation],
          }
          nextData = finalizeRecitationMark(nextData, next).data
          return nextData
        })
        const student = data.students.find((item) => item.id === mark.studentId)
        return { ok: true, message: `Saved for ${student?.displayName ?? "student"}` }
      },
      returnRecording(recordingId, rating) {
        const recording = data.recordings.find((item) => item.id === recordingId)
        if (!recording) return { ok: false, error: "Recording not found." }
        const mark: RecitationMark = {
          id: uid("rec"),
          studentId: recording.studentId,
          classId: recording.classId,
          subtopicIds: ["sub-ikhlas"],
          portion: recording.label,
          part: "New lesson (sabaq)",
          rating,
          mistakes: { jali: 0, khafi: 0, stumble: 0, prompt: 0, forgotten: 0 },
          rubric: { accuracy: rating, articulation: rating, rules: rating, fluency: rating },
          note: "",
          memorised: false,
          source: "Recording",
          at: new Date().toISOString(),
          version: 1,
        }
        commit((current) => {
          let next: Data = {
            ...current,
            recordings: current.recordings.map((item) =>
              item.id === recordingId ? { ...item, returned: true } : item,
            ),
            recitation: [mark, ...current.recitation],
          }
          next = finalizeRecitationMark(next, mark).data
          return next
        })
        return { ok: true, message: "Returned to student" }
      },
      addFocus(input) {
        if (!staff) return { ok: false, error: "Sign in again." }
        const open = data.focus.find(
          (item) =>
            item.status === "Open" &&
            item.subtopicId === input.subtopicId &&
            item.studentId === input.studentId &&
            item.classId === input.classId,
        )
        if (open) return { ok: false, error: "That focus point is already open. Edit it." }
        commit((current) => ({
          ...current,
          focus: [
            {
              ...input,
              id: uid("focus"),
              schoolId: staff.schoolId,
              kind: input.kind ?? "Teacher",
              madeBy: staff.id,
              openedAt: todayIso(),
              status: "Open",
            },
            ...current.focus,
          ],
        }))
        return { ok: true }
      },
      updateFocus(id, patch) {
        commit((current) => ({
          ...current,
          focus: current.focus.map((item) => (item.id === id ? { ...item, ...patch } : item)),
        }))
        return { ok: true }
      },
      saveBoard(classId, patch) {
        commit((current) => ({
          ...current,
          boards: current.boards.map((item) => (item.classId === classId ? { ...item, ...patch } : item)),
        }))
        audit("Board settings")
        return { ok: true, message: "Board settings saved" }
      },
      helperAward(classId, studentId) {
        const board = data.boards.find((item) => item.classId === classId)
        const count = board?.helperAwards[studentId] ?? 0
        const student = data.students.find((item) => item.id === studentId)
        if (count >= 2) {
          return { ok: false, error: `${student?.displayName ?? "This student"} has had two Helper awards this week.` }
        }
        commit((current) => ({
          ...current,
          boards: current.boards.map((item) =>
            item.classId === classId
              ? {
                  ...item,
                  helperAwards: { ...item.helperAwards, [studentId]: count + 1 },
                  weeklyXp: { ...item.weeklyXp, [studentId]: (item.weeklyXp[studentId] ?? 0) + 20 },
                }
              : item,
          ),
        }))
        return { ok: true, message: "Helper award given" }
      },
      resetWeek(classId, reason) {
        if (reason.trim().length < 3) return { ok: false, error: "Give a reason." }
        commit((current) => ({
          ...current,
          boards: current.boards.map((item) =>
            item.classId === classId ? { ...item, weeklyXp: {}, helperAwards: {} } : item,
          ),
        }))
        audit("Reset week", { reason })
        return { ok: true, message: "This week starts again from zero" }
      },
      saveAttendance(classId, date, sessionLabel, rows) {
        const savedAt = new Date().toISOString()
        commit((current) => ({
          ...current,
          attendance: [
            ...current.attendance.filter(
              (item) => !(item.classId === classId && item.date === date && item.session === sessionLabel),
            ),
            ...rows.map((row) => ({
              id: uid("att"),
              classId,
              date,
              session: sessionLabel,
              studentId: row.studentId,
              status: row.status,
              savedAt,
            })),
          ],
        }))
        return { ok: true, message: "Attendance saved" }
      },
      savePaperResults(assignmentId, rows) {
        commit((current) => ({
          ...current,
          submissions: [
            ...current.submissions.filter((item) => item.assignmentId !== assignmentId),
            ...rows.map((row) => ({
              id: uid("submission"),
              assignmentId,
              studentId: row.studentId,
              status: row.absent ? ("Absent" as const) : ("Returned" as const),
              feedback: "",
              savedForLater: false,
              items: Object.entries(row.marks).map(([subtopicId, marks]) => ({
                subtopicId,
                prompt: subtopicId,
                answer: String(marks),
                marks,
                max: 10,
              })),
            })),
          ],
        }))
        return { ok: true, message: "Paper results returned" }
      },
      setPlacement(studentId, subjectId, level) {
        const hasEvidence = data.progress.some((item) => {
          if (item.studentId !== studentId || item.evidenceCount === 0) return false
          const subtopic = data.subtopics.find((entry) => entry.id === item.subtopicId)
          const topic = data.topics.find((entry) => entry.id === subtopic?.topicId)
          return topic?.subjectId === subjectId
        })
        if (hasEvidence) return { ok: false, error: "This student already has results here, so placement is closed." }
        commit((current) => ({
          ...current,
          placements: [
            ...current.placements.filter(
              (item) => !(item.studentId === studentId && item.subjectId === subjectId),
            ),
            { studentId, subjectId, level },
          ],
        }))
        return { ok: true, message: level === "Beginner" ? "Nothing written for Beginner" : "Placement saved" }
      },
      saveComment(studentId, termId, comment) {
        commit((current) => ({
          ...current,
          comments: [
            ...current.comments.filter(
              (item) => !(item.studentId === studentId && item.termId === termId),
            ),
            { studentId, termId, comment: comment.slice(0, 600) },
          ],
        }))
        return { ok: true }
      },
      markNotification(id) {
        commit((current) => ({
          ...current,
          notifications: current.notifications.map((item) =>
            item.id === id ? { ...item, read: true } : item,
          ),
        }))
      },
      markAllNotifications() {
        if (!staff) return
        commit((current) => ({
          ...current,
          notifications: current.notifications.map((item) =>
            item.staffId === staff.id ? { ...item, read: true } : item,
          ),
        }))
      },
      setShowOtherTraditions(value) {
        commit((current) => ({ ...current, showOtherTraditions: value }))
      },
      saveCurriculum(kind, record) {
        if (kind === "subtopic") {
          const prerequisites = (record.prerequisiteIds as string[]) ?? []
          const self = String(record.id ?? "")
          if (prerequisites.includes(self) || loops(data, self, prerequisites)) {
            const names = prerequisites
              .map((id) => data.subtopics.find((item) => item.id === id)?.name)
              .filter(Boolean)
            return {
              ok: false,
              error: `That makes a loop: ${record.name} needs ${names[0] ?? "a subtopic"}, which needs ${record.name}.`,
            }
          }
        }
        commit((current) => {
          if (kind === "subject") {
            const id = String(record.id ?? uid("subject"))
            const exists = current.subjects.some((item) => item.id === id)
            const next = { ...(record as object), id, schoolId: staff?.schoolId } as Data["subjects"][number]
            return {
              ...current,
              subjects: exists
                ? current.subjects.map((item) => (item.id === id ? next : item))
                : [...current.subjects, next],
            }
          }
          if (kind === "topic") {
            const id = String(record.id ?? uid("topic"))
            const exists = current.topics.some((item) => item.id === id)
            const next = { ...(record as object), id } as Data["topics"][number]
            return {
              ...current,
              topics: exists ? current.topics.map((item) => (item.id === id ? next : item)) : [...current.topics, next],
            }
          }
          const id = String(record.id ?? uid("sub"))
          const exists = current.subtopics.some((item) => item.id === id)
          const next = { ...(record as object), id } as Data["subtopics"][number]
          return {
            ...current,
            subtopics: exists
              ? current.subtopics.map((item) => (item.id === id ? next : item))
              : [...current.subtopics, next],
          }
        })
        audit("Curriculum edit")
        return { ok: true, message: "Saved" }
      },
      archiveSubtopic(subtopicId) {
        commit((current) => ({
          ...current,
          subtopics: current.subtopics.map((item) =>
            item.id === subtopicId ? { ...item, archived: true } : item,
          ),
        }))
        audit("Archived subtopic", { subtopicId })
        return { ok: true }
      },
      auditView(studentId) {
        audit("Viewed curriculum", { studentId })
      },
    }
  }, [commit, data, notice, ready, selectedClassId, session, staff])

  return <TeacherContext.Provider value={api}>{children}</TeacherContext.Provider>
}

export function useTeacher() {
  const value = useContext(TeacherContext)
  if (!value) throw new Error("useTeacher must be used in TeacherProvider")
  return value
}
