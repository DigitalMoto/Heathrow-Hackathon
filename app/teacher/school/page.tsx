"use client"

import { useState } from "react"
import { toast } from "sonner"

import { ErrorState, EmptyState } from "@/components/teacher/states"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatWhen } from "@/lib/teacher/format"
import { useTeacher } from "@/lib/teacher/store"
import type { Role } from "@/lib/teacher/types"

export default function SchoolPage() {
  const teacher = useTeacher()
  const school = teacher.data.schools.find((item) => item.id === teacher.staff?.schoolId)
  const [name, setName] = useState(school?.name ?? "")
  const [race, setRace] = useState(school?.schoolRace ?? false)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [invite, setInvite] = useState({ fullName: "", email: "", role: "Teacher" as Role })
  if (teacher.staff?.role !== "SchoolAdmin" || !school) {
    return <ErrorState message="You can only see your own classes." />
  }
  const terms = teacher.data.terms.filter((item) => item.schoolId === school.id)
  const staff = teacher.data.staff.filter((item) => item.schoolId === school.id)
  const students = teacher.data.students.some((item) => item.schoolId === school.id && item.status !== "Archived")
  const traditions = ["Any", "Hanafi", "Shafi'i", "Maliki", "Hanbali"] as const

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-medium">School</h1>
      <Tabs defaultValue="settings">
        <TabsList>
          {["Settings", "Terms", "Staff", "Classes", "Audit log"].map((label) => (
            <TabsTrigger key={label} value={label.toLowerCase().replace(" ", "-")}>{label}</TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="settings">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="school-name">School name</FieldLabel>
              <Input id="school-name" className="h-11" value={name} onChange={(event) => setName(event.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="code">School code</FieldLabel>
              <Input id="code" className="h-11" value={school.code} readOnly={students} />
              {students ? <FieldDescription>The school code is part of every student sign-in, so it cannot change.</FieldDescription> : null}
            </Field>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={race} onCheckedChange={setRace} />
              School race
            </label>
            <FieldDescription>Shows the School race to classes in full mode</FieldDescription>
            <Field>
              <FieldLabel>Default tradition</FieldLabel>
              <Select items={traditions.map((item) => ({ label: item, value: item }))} value={school.tradition} onValueChange={(value) => value && teacher.saveSchool({ tradition: value })}>
                <SelectTrigger className="h-11 w-full"><SelectValue /></SelectTrigger>
                <SelectContent><SelectGroup>{traditions.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectGroup></SelectContent>
              </Select>
            </Field>
            <Button className="h-11 w-fit" onClick={() => {
              const result = teacher.saveSchool({ name, schoolRace: race })
              if (result.ok) toast.success(result.message)
            }}>Save</Button>
          </FieldGroup>
        </TabsContent>
        <TabsContent value="terms">
          {terms.length === 0 ? <EmptyState title="Add your first term so boards and streaks know your weeks." /> : null}
          {terms.map((term) => (
            <div key={term.id} className="flex flex-col gap-2 text-sm">
              <p>{term.name}: {term.start} to {term.end}</p>
              {term.breaks.map((item) => <p key={item.id}>{item.label}, week of {item.monday}</p>)}
              <Button variant="outline" className="h-11 w-fit" onClick={() => {
                const result = teacher.addBreak(term.id, "2026-12-14", "Study break")
                if (!result.ok) toast.error(result.error)
                else toast.success("Break week added")
              }}>Add break week</Button>
            </div>
          ))}
          <Button className="h-11" onClick={() => {
            const result = teacher.addTerm("Spring term", "2027-01-11", "2027-03-26")
            if (!result.ok) toast.error(result.error)
            else toast.success("Term added")
          }}>Add term</Button>
        </TabsContent>
        <TabsContent value="staff">
          <Button className="mb-3 h-11" onClick={() => setInviteOpen(true)}>Invite staff</Button>
          <div className="overflow-auto border">
            <Table>
              <TableHeader><TableRow><TableHead>Display name</TableHead><TableHead>Email</TableHead><TableHead>Role</TableHead><TableHead>Status</TableHead><TableHead /></TableRow></TableHeader>
              <TableBody>
                {staff.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>{item.fullName}</TableCell>
                    <TableCell>{item.email}</TableCell>
                    <TableCell>{item.role === "SchoolAdmin" ? "Head" : "Teacher"}</TableCell>
                    <TableCell>{item.status}</TableCell>
                    <TableCell>{item.status === "Invited" ? <Button variant="outline" className="h-11" onClick={() => {
                      const result = teacher.resendInvite(item.id)
                      if (result.ok) toast.success(result.message)
                    }}>Resend invite</Button> : null}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
        <TabsContent value="classes">
          <p className="text-sm">New classes are added from Classes.</p>
        </TabsContent>
        <TabsContent value="audit-log">
          {teacher.data.audit.length === 0 ? <p className="text-sm">No audit entries yet.</p> : (
            <div className="overflow-auto border">
              <Table>
                <TableHeader><TableRow><TableHead>Who</TableHead><TableHead>When</TableHead><TableHead>Action</TableHead><TableHead>Reason</TableHead></TableRow></TableHeader>
                <TableBody>
                  {teacher.data.audit.filter((item) => item.schoolId === school.id).map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>{teacher.data.staff.find((entry) => entry.id === item.staffId)?.fullName}</TableCell>
                      <TableCell>{formatWhen(item.at)}</TableCell>
                      <TableCell>{item.action}</TableCell>
                      <TableCell>{item.reason}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Invite staff</DialogTitle></DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="invite-name">Display name</FieldLabel>
              <Input id="invite-name" className="h-11" value={invite.fullName} onChange={(event) => setInvite({ ...invite, fullName: event.target.value })} />
            </Field>
            <Field>
              <FieldLabel htmlFor="invite-email">Email</FieldLabel>
              <Input id="invite-email" className="h-11" value={invite.email} onChange={(event) => setInvite({ ...invite, email: event.target.value })} />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button className="h-11" onClick={() => {
              const result = teacher.inviteStaff({ ...invite, classIds: [] })
              if (!result.ok) toast.error(result.error)
              else {
                toast.success(result.message)
                setInviteOpen(false)
              }
            }}>Send invite</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
