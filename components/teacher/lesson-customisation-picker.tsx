"use client"

import {
  LESSON_ADAPTATIONS,
  LESSON_PREFERENCES,
  type LessonAdaptationId,
  type LessonPreferenceId,
} from "@/lib/learning/lesson-customisation"

type Props = {
  preferences: LessonPreferenceId[]
  adaptations: LessonAdaptationId[]
  onPreferencesChange: (next: LessonPreferenceId[]) => void
  onAdaptationsChange: (next: LessonAdaptationId[]) => void
  disabled?: boolean
}

function toggle<T extends string>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value]
}

export function LessonCustomisationPicker({
  preferences,
  adaptations,
  onPreferencesChange,
  onAdaptationsChange,
  disabled,
}: Props) {
  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">Lesson format preferences</h3>
        <p className="text-xs text-muted-foreground">
          Choose how this syllabus point should be taught when you generate or review lessons.
        </p>
        <ul className="flex flex-col gap-2">
          {LESSON_PREFERENCES.map((item) => (
            <li key={item.id}>
              <label className="flex cursor-pointer gap-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={preferences.includes(item.id)}
                  disabled={disabled}
                  onChange={() => onPreferencesChange(toggle(preferences, item.id))}
                />
                <span>
                  <span className="font-medium">{item.label}</span>
                  <span className="text-muted-foreground"> — {item.lessonOptions}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </section>
      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">Needs and adaptations</h3>
        <p className="text-xs text-muted-foreground">
          Profile tags for learners who need extra support or a different approach on this syllabus point.
        </p>
        <ul className="flex flex-col gap-2">
          {LESSON_ADAPTATIONS.map((item) => (
            <li key={item.id}>
              <label className="flex cursor-pointer gap-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={adaptations.includes(item.id)}
                  disabled={disabled}
                  onChange={() => onAdaptationsChange(toggle(adaptations, item.id))}
                />
                <span>
                  <span className="font-medium">{item.label}</span>
                  <span className="text-muted-foreground"> — {item.adaptation}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}