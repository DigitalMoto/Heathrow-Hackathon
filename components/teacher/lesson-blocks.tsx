import { LESSON_PREFERENCES } from "@/lib/learning/lesson-customisation"
import type { LessonBlock } from "@/lib/teacher/types"

function pedagogyLabel(id: NonNullable<Extract<LessonBlock, { type: "text" }>["pedagogy"]>) {
  return LESSON_PREFERENCES.find((item) => item.id === id)?.label ?? id
}

export function LessonBlocks({ blocks }: { blocks: LessonBlock[] }) {
  return (
    <div className="flex flex-col gap-2 text-sm">
      {blocks.map((block, index) => {
        if (block.type === "text") {
          return (
            <p key={index} className="flex flex-col gap-1">
              {block.pedagogy ? (
                <span className="text-xs font-medium text-muted-foreground">{pedagogyLabel(block.pedagogy)}</span>
              ) : null}
              <span>{block.text}</span>
            </p>
          )
        }
        if (block.type === "arabic") {
          return (
            <p key={index} className="flex flex-col gap-1">
              <span lang="ar" dir="rtl" className="font-arabic text-lg">
                {block.arabic}
              </span>
              <span className="text-muted-foreground">{block.transliteration}</span>
              <span>{block.meaning}</span>
            </p>
          )
        }
        if (block.type === "quran") {
          return (
            <p key={index}>
              Surah {block.surah}, ayah {block.from} to {block.to}.
            </p>
          )
        }
        return (
          <a key={index} href={block.href} className="underline">
            {block.label}
          </a>
        )
      })}
    </div>
  )
}