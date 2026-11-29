"use client"

import Link from "next/link"
import { useState } from "react"
import { ClipboardListIcon, FileTextIcon, ListChecksIcon, PlusIcon, RepeatIcon } from "lucide-react"

import { FilterChips, KindBadge, KindTile, StatTile } from "@/components/teacher/work-bits"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatDay } from "@/lib/teacher/format"
import { useTeacher } from "@/lib/teacher/store"
import type { AssessmentKind } from "@/lib/teacher/types"

const kinds: AssessmentKind[] = ["Homework", "Exam", "Practice", "Diagnostic"]

export default function AssessmentsPage() {
  const teacher = useTeacher()
  const [kind, setKind] = useState<AssessmentKind | "All">("All")
  const rows = teacher.data.assessments.filter((item) => item.schoolId === teacher.staff?.schoolId)
  const usage = (assessmentId: string) =>
    teacher.data.assignments
      .filter((item) => item.assessmentId === assessmentId)
      .sort((a, b) => b.opensAt.localeCompare(a.opensAt))
  const shown = rows.filter((item) => kind === "All" || item.kind === kind)
  const timesSet = rows.reduce((sum, item) => sum + usage(item.id).length, 0)
  const questions = rows.reduce((sum, item) => sum + (item.paper ? 0 : item.questionIds.length), 0)

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-[1.75rem] leading-none">Assessments</h1>
          <p className="mt-2 text-sm text-muted-foreground">Quizzes, exams and diagnostics you can set to any class.</p>
        </div>
        <Button className="h-11" render={<Link href="/teacher/assessments/new" />} nativeButton={false}>
          <PlusIcon data-icon="inline-start" />
          New assessment
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile label="Assessments" value={rows.length} tone="bg-cobalt/10 text-cobalt" icon={ClipboardListIcon} />
        <StatTile label="Questions in use" value={questions} tone="bg-saffron-soft text-saffron-ink" icon={ListChecksIcon} />
        <StatTile label="Times set to classes" value={timesSet} tone="bg-plum/10 text-plum" icon={RepeatIcon} />
      </div>
      <FilterChips
        value={kind}
        onChange={setKind}
        options={[
          { value: "All" as const, label: "All", count: rows.length },
          ...kinds.map((item) => ({ value: item, label: item, count: rows.filter((row) => row.kind === item).length })),
        ]}
      />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Assessment</TableHead>
            <TableHead>Kind</TableHead>
            <TableHead>Questions</TableHead>
            <TableHead>Settings</TableHead>
            <TableHead>Set</TableHead>
            <TableHead className="text-right">
              <span className="sr-only">Action</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {shown.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                No {kind === "All" ? "" : `${kind.toLowerCase()} `}assessments yet.
              </TableCell>
            </TableRow>
          ) : null}
          {shown.map((item) => {
            const sets = usage(item.id)
            return (
              <TableRow key={item.id}>
                <TableCell className="min-w-64 whitespace-normal">
                  <div className="flex items-center gap-3">
                    <KindTile kind={item.kind} />
                    <div className="min-w-0">
                      <Link className="font-semibold hover:text-cobalt" href={`/teacher/assessments/${item.id}`}>
                        {item.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {sets[0] ? `Last set ${formatDay(sets[0].opensAt)}` : "Not set yet"}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <KindBadge kind={item.kind} />
                </TableCell>
                <TableCell>
                  {item.paper ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-saffron-soft px-2.5 py-1 text-xs font-semibold text-saffron-ink">
                      <FileTextIcon className="size-3.5" aria-hidden />
                      On paper
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold tabular-nums">
                      <ListChecksIcon className="size-4 text-cobalt" aria-hidden />
                      {item.questionIds.length}
                    </span>
                  )}
                </TableCell>
                <TableCell>
                  <span className="inline-flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-secondary-foreground">
                      {item.timeLimit ? `${item.timeLimit} min` : "No time limit"}
                    </span>
                    {item.shuffle ? <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-secondary-foreground">Shuffled</span> : null}
                  </span>
                </TableCell>
                <TableCell>
                  <span className={`text-sm tabular-nums ${sets.length ? "font-semibold" : "text-muted-foreground"}`}>
                    {sets.length ? `${sets.length}×` : "Never"}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="outline" render={<Link href={`/teacher/assessments/${item.id}`} />} nativeButton={false}>
                    Open
                  </Button>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
