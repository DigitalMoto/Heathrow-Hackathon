import type { LessonBlock } from "@/lib/teacher/types"

export function LessonBlocks({ blocks }: { blocks: LessonBlock[] }) {
  return (
    <div className="flex flex-col gap-2 text-sm">
      {blocks.map((block, index) => {
        if (block.type === "text") return <p key={index}>{block.text}</p>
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