"use client"

import Link from "next/link"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { EmptyState } from "@/components/teacher/states"
import { sessionsLabel } from "@/lib/teacher/read"
import { useTeacher } from "@/lib/teacher/store"
import type { Audience, Weekday } from "@/lib/teacher/types"

const audiences: Audience[] = ["Mixed", "Boys", "Girls"]
const days: Weekday[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

export default function ClassesPage() {
  const teacher = useTeacher()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [level, setLevel] = useState("")
  const [audience, setAudience] = useState<Audience>("Mixed")
  const [teacherId, setTeacherId] = useState(teacher.staff?.id ?? "")
  const [weekday, setWeekday] = useState<Weekday>("Mon")
  const rooms = teacher.allClasses
  const staff = teacher.data.staff.filter((item) => item.schoolId === teacher.staff?.schoolId && item.status === "Active")

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-heading text-[1.75rem] leading-none">Classes</h1>
        {teacher.staff?.role === "SchoolAdmin" ? (
          <Button className="h-11" onClick={() => setOpen(true)}>New class</Button>
        ) : null}
      </div>
      {rooms.length === 0 ? (
        <EmptyState title="Create your first class" action={<Button className="h-11" onClick={() => setOpen(true)}>New class</Button>} />
      ) : (
        <div className="overflow-auto rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Class</TableHead>
                <TableHead>Level</TableHead>
                <TableHead>Audience</TableHead>
                <TableHead>Teachers</TableHead>
                <TableHead>Class sessions</TableHead>
                <TableHead>Students</TableHead>
                <TableHead>Board mode</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rooms.map((room) => {
                const board = teacher.data.boards.find((item) => item.classId === room.id)
                const count = teacher.data.students.filter((item) => item.classId === room.id && item.status !== "Archived").length
                const hasYoung = teacher.data.students.some((item) => item.classId === room.id && item.ageBand === "A" && item.status !== "Archived")
                const mode = board?.mode ?? (hasYoung ? "Goal only" : "Kind")
                return (
                  <TableRow key={room.id}>
                    <TableCell>
                      <Link href={`/teacher/classes/${room.id}`} className="underline">{room.name}</Link>
                    </TableCell>
                    <TableCell>{room.level}</TableCell>
                    <TableCell>{room.audience}</TableCell>
                    <TableCell>{room.teacherIds.map((id) => teacher.data.staff.find((item) => item.id === id)?.fullName).join(", ")}</TableCell>
                    <TableCell>{sessionsLabel(room.sessions)}</TableCell>
                    <TableCell>{count}</TableCell>
                    <TableCell>{mode}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New class</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="class-name">Name</FieldLabel>
              <Input id="class-name" className="h-11" value={name} onChange={(event) => setName(event.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="level">Level</FieldLabel>
              <Input id="level" className="h-11" value={level} onChange={(event) => setLevel(event.target.value)} />
            </Field>
            <Field>
              <FieldLabel>Audience</FieldLabel>
              <Select items={audiences.map((item) => ({ label: item, value: item }))} value={audience} onValueChange={(value) => value && setAudience(value as Audience)}>
                <SelectTrigger className="h-11 w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {audiences.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel>Teachers</FieldLabel>
              <Select items={staff.map((item) => ({ label: item.fullName, value: item.id }))} value={teacherId} onValueChange={(value) => value && setTeacherId(value)}>
                <SelectTrigger className="h-11 w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {staff.map((item) => <SelectItem key={item.id} value={item.id}>{item.fullName}</SelectItem>)}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel>Class sessions</FieldLabel>
              <Select items={days.map((item) => ({ label: item, value: item }))} value={weekday} onValueChange={(value) => value && setWeekday(value as Weekday)}>
                <SelectTrigger className="h-11 w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {days.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button
              className="h-11"
              onClick={() => {
                const result = teacher.addClass({
                  name,
                  level,
                  audience,
                  teacherIds: [teacherId],
                  sessions: [{ weekday, start: "17:00", end: "18:30" }],
                })
                if (!result.ok) {
                  toast.error(result.error)
                  return
                }
                toast.success(result.message)
                setOpen(false)
              }}
            >
              Create class
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
