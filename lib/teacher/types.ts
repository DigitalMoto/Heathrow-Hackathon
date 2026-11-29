import type { LessonAdaptationId, LessonPreferenceId } from "@/lib/learning/lesson-customisation"

export type Role = "SchoolAdmin" | "Teacher"

export type Audience = "Boys" | "Girls" | "Mixed"

export type AgeBand = "A" | "B" | "C" | "D"

export type Band =
  | "Not started"
  | "Learning"
  | "Practising"
  | "Secure"
  | "Mastered"

export type Tradition = "" | "Hanafi" | "Shafi'i" | "Maliki" | "Hanbali"

export type SubjectKind = "Recite" | "Understand"

export type QuestionType =
  | "Multiple choice"
  | "True or false"
  | "Short answer"
  | "Matching"
  | "Ordering"
  | "Fill the gap"
  | "Recitation"
  | "Teacher check"

export type ReviewStatus = "Draft" | "Reviewed" | "Approved"

export type AssessmentKind = "Homework" | "Exam" | "Practice" | "Diagnostic"

export type ShowAnswers = "After hand-in" | "After return"

export type AssignmentStatus = "Upcoming" | "Open" | "Past due" | "Closed"

export type SubmissionStatus =
  | "Not started"
  | "Handed in"
  | "Returned"
  | "Absent"

export type Weekday =
  | "Mon"
  | "Tue"
  | "Wed"
  | "Thu"
  | "Fri"
  | "Sat"
  | "Sun"

export type Session = {
  staffId: string
  signedInAt: number
  returnTo?: string
}

export type School = {
  id: string
  name: string
  code: string
  schoolRace: boolean
  tradition: "Any" | "Hanafi" | "Shafi'i" | "Maliki" | "Hanbali"
}

export type Term = {
  id: string
  schoolId: string
  name: string
  start: string
  end: string
  breaks: { id: string; monday: string; label: string }[]
}

export type Staff = {
  id: string
  schoolId: string
  fullName: string
  email: string
  password: string
  role: Role
  status: "Invited" | "Active"
  classIds: string[]
  inviteToken?: string
}

export type ClassSession = {
  weekday: Weekday
  start: string
  end: string
}

export type ClassRoom = {
  id: string
  schoolId: string
  name: string
  level: string
  audience: Audience
  teacherIds: string[]
  sessions: ClassSession[]
}

export type Student = {
  id: string
  schoolId: string
  classId: string
  displayName: string
  username: string
  ageBand: AgeBand
  pin: string
  status: "Active" | "Locked out" | "Archived"
  lastActive?: string
  streak: number
  archivedFromClassId?: string
  learningPreferences?: LessonPreferenceId[]
  learningNeeds?: LessonAdaptationId[]
}

export type Subject = {
  id: string
  schoolId: string
  name: string
  arabicName?: string
  kind: SubjectKind
  notes?: string
  archived?: boolean
}

export type Topic = {
  id: string
  subjectId: string
  name: string
  arabicName?: string
  order: number
  notes?: string
  archived?: boolean
}

export type Honorific =
  | ""
  | "the Prophet Muhammad ﷺ"
  | "peace be upon him"
  | "may Allah be pleased with him"
  | "may Allah be pleased with her"

export type MadrasahFit = "yes" | "optional" | "exclude"

export type Subtopic = {
  id: string
  topicId: string
  name: string
  arabicName?: string
  transliteration?: string
  order: number
  prerequisiteIds: string[]
  importance: 1 | 2 | 3
  tradition: Tradition
  teacherLed: boolean
  honorific: Honorific
  bandHint?: AgeBand[]
  madrasahFit?: MadrasahFit
  madrasahReason?: string
  notes?: string
  lessonPreferences?: LessonPreferenceId[]
  lessonAdaptations?: LessonAdaptationId[]
  archived?: boolean
}

export type SchemeRow = {
  classId: string
  subtopicId: string
  open: boolean
  openedAt?: string
}

export type ExceptionMode = "open" | "lock"

export type StudentException = {
  studentId: string
  subtopicId: string
  mode: ExceptionMode
}

export type Review = {
  status: ReviewStatus
  authorId: string
  reviewedBy?: string
  reviewedAt?: string
  approvedBy?: string
  approvedAt?: string
  demo?: boolean
}

export type Question = {
  id: string
  schoolId: string
  type: QuestionType
  text: string
  subtopicIds: string[]
  difficulty: "Easy" | "Medium" | "Hard"
  marks: number
  tradition: Tradition
  review: Review
  archived?: boolean
  used: boolean
  updatedAt: string
  options?: string[]
  correctOption?: number
  trueAnswer?: boolean
  modelAnswer?: string
  pairs?: { left: string; right: string }[]
  orderItems?: string[]
  gapText?: string
  gapWords?: string[]
  distractors?: string[]
  quran?: { surah: number; from: number; to: number }
  steps?: string[]
  portion?: string
}

export type LessonBlock =
  | { type: "text"; text: string; pedagogy?: LessonPreferenceId }
  | {
      type: "arabic"
      arabic: string
      transliteration: string
      meaning: string
    }
  | { type: "quran"; surah: number; from: number; to: number }
  | { type: "link"; href: string; label: string }

export type Lesson = {
  id: string
  schoolId: string
  title: string
  blocks: LessonBlock[]
  subtopicIds: string[]
  tradition: Tradition
  review: Review
  archived?: boolean
  used: boolean
  updatedAt: string
}

export type Assessment = {
  id: string
  schoolId: string
  title: string
  kind: AssessmentKind
  instructions: string
  questionIds: string[]
  marks: Record<string, number>
  timeLimit?: number
  showAnswers: ShowAnswers
  shuffle: boolean
  paper: boolean
  paperSubtopics?: { subtopicId: string; max: number }[]
  used: boolean
}

export type Assignment = {
  id: string
  schoolId: string
  assessmentId: string
  classId: string
  studentIds: string[]
  opensAt: string
  dueAt: string
  note: string
  status: AssignmentStatus
}

export type SubmissionItem = {
  questionId?: string
  subtopicId?: string
  prompt: string
  answer: string
  modelAnswer?: string
  auto?: "Right" | "Wrong"
  marks?: number
  max: number
  steps?: { label: string; done: boolean }[]
}

export type Submission = {
  id: string
  assignmentId: string
  studentId: string
  status: SubmissionStatus
  handedInAt?: string
  late?: boolean
  feedback: string
  savedForLater: boolean
  cardKey?: string
  items: SubmissionItem[]
}

export type XpKind =
  | "homework"
  | "exam"
  | "practice"
  | "review"
  | "attendance"
  | "recitation"
  | "bandUp"
  | "personalBest"
  | "focusResolved"
  | "todaysThree"
  | "classGoal"
  | "helper"

export type XpEntry = {
  id: string
  schoolId: string
  studentId: string
  classId: string
  kind: XpKind
  points: number
  refId: string
  earnedAt: string
  countsOnBoard: boolean
  dayKey: string
  weekStart: string
}

export type StudentStats = {
  studentId: string
  schoolId: string
  totalXp: number
  level: number
  weekBoardXp: number
  currentWeeks: number
  bestWeeks: number
  gracePassesLeft: number
  motion: "Auto" | "Calm" | "Full"
  sound: boolean
  isOnBoards: boolean
}

export type Evidence = {
  id: string
  date: string
  title: string
  score: string
  difficulty: string
  weight: number
  before: number
  after: number
  late?: boolean
  voided?: boolean
  voidReason?: string
}

export type Progress = {
  id: string
  studentId: string
  subtopicId: string
  mastery: number
  evidenceCount: number
  confidence: number
  struggling: boolean
  reviewDue: boolean
  nextReview?: string
  reviewBox?: number
  lastResultAt?: string
  exempt?: boolean
  exemptReason?: string
  levelNote?: string
  bestBand?: Band
  stars?: number
  evidence: Evidence[]
}

export type FocusKind =
  | "Struggling"
  | "Slipped"
  | "Blocked"
  | "Teacher"
  | "Class"

export type FocusPoint = {
  id: string
  schoolId: string
  scope: "student" | "class"
  classId: string
  studentId?: string
  subtopicId: string
  kind: FocusKind
  madeBy: string
  openedAt: string
  dueAt?: string
  pinned: boolean
  note: string
  status: "Open" | "Resolved" | "Expired" | "Removed"
  pauseUntil?: string
}

export type RecitationPart =
  | "New lesson (sabaq)"
  | "Recent revision (sabqi)"
  | "Old revision (manzil)"

export type RecitationMark = {
  id: string
  studentId: string
  classId: string
  subtopicIds: string[]
  portion: string
  part: RecitationPart
  rating: 1 | 2 | 3 | 4 | 5
  mistakes: {
    jali: number
    khafi: number
    stumble: number
    prompt: number
    forgotten: number
  }
  rubric: {
    accuracy: number
    articulation: number
    rules: number
    fluency: number
  }
  note: string
  memorised: boolean
  source: "Class" | "Recording"
  at: string
  version: number
}

export type Recording = {
  id: string
  studentId: string
  classId: string
  label: string
  length: string
  handedInAt: string
  daysLeft: number
  deleted: boolean
  returned: boolean
}

export type HifzPlan = {
  studentId: string
  unit: "Lines" | "Pages"
  newLessonSize: number
  recentWindow: number
  oldCycle: number
}

export type BoardMode = "Goal only" | "Kind" | "Full"

export type BoardSettings = {
  classId: string
  mode: BoardMode | null
  tiers: boolean
  line: string
  goalPerStudent: number
  hideTerm: boolean
  hideImproved: boolean
  hideRace: boolean
  hiddenStudentIds: string[]
  awayStudentIds: string[]
  pauseWeeks: string[]
  weeklyXp: Record<string, number>
  helperAwards: Record<string, number>
}

export type AttendanceStatus = "Present" | "Absent" | "Excused"

export type Attendance = {
  id: string
  classId: string
  date: string
  session: string
  studentId: string
  status: AttendanceStatus
  savedAt: string
}

export type Notification = {
  id: string
  staffId: string
  text: string
  href: string
  at: string
  read: boolean
  email: boolean
}

export type AuditEntry = {
  id: string
  schoolId: string
  at: string
  staffId: string
  action: string
  studentId?: string
  subtopicId?: string
  reason?: string
}

export type Placement = "Beginner" | "Some knowledge" | "Confident"

export type PlacementCell = {
  studentId: string
  subjectId: string
  level: Placement
}

export type ReportComment = {
  studentId: string
  termId: string
  comment: string
}

export type Data = {
  schools: School[]
  terms: Term[]
  staff: Staff[]
  classes: ClassRoom[]
  students: Student[]
  subjects: Subject[]
  topics: Topic[]
  subtopics: Subtopic[]
  scheme: SchemeRow[]
  exceptions: StudentException[]
  questions: Question[]
  lessons: Lesson[]
  assessments: Assessment[]
  assignments: Assignment[]
  submissions: Submission[]
  progress: Progress[]
  focus: FocusPoint[]
  recitation: RecitationMark[]
  recordings: Recording[]
  hifzPlans: HifzPlan[]
  boards: BoardSettings[]
  attendance: Attendance[]
  notifications: Notification[]
  audit: AuditEntry[]
  placements: PlacementCell[]
  comments: ReportComment[]
  showOtherTraditions: boolean
  xpEntries: XpEntry[]
  studentStats: StudentStats[]
}
