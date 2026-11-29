"use client"

import Link from "next/link"
import { useState } from "react"

import { Pill } from "@/components/meta"
import { EmptyState } from "@/components/teacher/states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { CurriculumCourseMeta } from "@/components/teacher/curriculum-course-meta"
import { formatDay } from "@/lib/teacher/format"
import { questionCurriculumLabel, questionMatchesKeyStage } from "@/lib/teacher/curriculum-labels"
import { staffName, subtopicPath } from "@/lib/teacher/read"
import { useTeacher } from "@/lib/teacher/store"

export default function QuestionsPage() {
  const teacher = useTeacher()
  const [query, setQuery] = useState("")
  const [needsReview, setNeedsReview] = useState(false)
  const [keyStage, setKeyStage] = useState<"all" | "1" | "2" | "3" | "4">("all")
  const school = teacher.data.schools.find((item) => item.id === teacher.staff?.schoolId)
  const rows = teacher.data.questions.filter((item) => {
    if (item.schoolId !== teacher.staff?.schoolId || item.archived) return false
    if (needsReview && item.review.status === "Approved") return false
    if (query && !item.text.toLowerCase().includes(query.toLowerCase())) return false
    if (school && school.tradition !== "Any" && item.tradition && item.tradition !== school.tradition && !teacher.data.showOtherTraditions) return false
    if (keyStage !== "all" && !questionMatchesKeyStage(teacher.data, item.subtopicIds, Number(keyStage) as 1 | 2 | 3 | 4)) return false
    return true
  })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-[1.75rem] leading-none">Question bank</h1>
        <Button className="h-11" render={<Link href="/teacher/questions/new" />} nativeButton={false}>New question</Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Input className="h-11 max-w-xs" placeholder="Search" value={query} onChange={(event) => setQuery(event.target.value)} />
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={needsReview} onCheckedChange={setNeedsReview} />
          Needs review
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={teacher.data.showOtherTraditions} onCheckedChange={teacher.setShowOtherTraditions} />
          Show other traditions
        </label>
        <label className="flex items-center gap-2 text-sm">
          Key stage
          <select
            className="h-9 rounded-md border bg-background px-2 text-sm"
            value={keyStage}
            onChange={(event) => setKeyStage(event.target.value as typeof keyStage)}
          >
            <option value="all">All</option>
            <option value="1">1</option>
            <option value="2">2</option>
            <option value="3">3</option>
            <option value="4">4</option>
          </select>
        </label>
        {query || needsReview || keyStage !== "all" ? (
          <Button variant="ghost" className="h-11" onClick={() => { setQuery(""); setNeedsReview(false); setKeyStage("all") }}>
            Clear filters
          </Button>
        ) : null}
      </div>
      {teacher.data.questions.filter((item) => item.schoolId === teacher.staff?.schoolId).length === 0 ? <EmptyState title="No questions yet." action={<Button className="h-11" render={<Link href="/teacher/questions/new" />} nativeButton={false}>New question</Button>} /> : null}
      {rows.length === 0 && query ? <EmptyState title="No questions match these filters." action={<Button className="h-11" onClick={() => setQuery("")}>Clear filters</Button>} /> : null}
      {rows.length > 0 ? (
        <div className="overflow-auto rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Question</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Course &amp; key stage</TableHead>
                <TableHead>Tags</TableHead>
                <TableHead>Difficulty</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((item) => {
                const audience = questionCurriculumLabel(teacher.data, item.subtopicIds)
                return (
                <TableRow key={item.id}>
                  <TableCell><Link className="underline" href={`/teacher/questions/${item.id}`}>{item.text}</Link></TableCell>
                  <TableCell>{item.type}</TableCell>
                  <TableCell>
                    {audience ? (
                      <CurriculumCourseMeta label={audience} />
                    ) : (
                      <span className="text-muted-foreground">No syllabus tag</span>
                    )}
                  </TableCell>
                  <TableCell>{item.subtopicIds.map((id) => subtopicPath(teacher.data, id).subtopic?.name).join(", ")}</TableCell>
                  <TableCell>{item.difficulty}</TableCell>
                  <TableCell>
                    <Badge>
                      {item.review.status === "Approved"
                        ? `Approved by ${staffName(teacher.data, item.review.approvedBy ?? "")}${item.review.approvedAt ? `, ${formatDay(item.review.approvedAt)}` : ""}`
                        : item.review.status === "Reviewed"
                          ? `Reviewed by ${staffName(teacher.data, item.review.reviewedBy ?? "")}`
                          : "Draft"}
                    </Badge>
                    {item.review.demo ? <Pill className="ml-2">Demo content, not yet reviewed by a scholar</Pill> : null}
                  </TableCell>
                  <TableCell>{formatDay(item.updatedAt)}</TableCell>
                </TableRow>
              )})}
            </TableBody>
          </Table>
        </div>
      ) : null}
    </div>
  )
}
