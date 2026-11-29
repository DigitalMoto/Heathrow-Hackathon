import { Meta } from "@/components/meta"
import type { TopicCurriculumLabel } from "@/lib/teacher/curriculum-labels"

export function CurriculumCourseMeta({
  label,
  className,
}: {
  label: TopicCurriculumLabel | null | undefined
  className?: string
}) {
  if (!label) return null
  return (
    <Meta
      className={className}
      parts={[label.course, label.keyStages]}
    />
  )
}