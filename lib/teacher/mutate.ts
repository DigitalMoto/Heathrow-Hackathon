import "server-only"

import type { Data } from "@/lib/teacher/types"
import { loadTeacherData, saveTeacherData } from "@/lib/teacher/repository"

export class DataConflictError extends Error {
  constructor(
    message: string,
    readonly data: Data,
    readonly version: number,
  ) {
    super(message)
  }
}

export async function mutateTeacherData<T>(
  mutator: (input: { data: Data; version: number }) => {
    data: Data
    result: T
  },
  maxAttempts = 3,
): Promise<{ data: Data; version: number; result: T }> {
  let lastError: unknown
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const loaded = await loadTeacherData()
    try {
      const { data, result } = mutator(loaded)
      const version = await saveTeacherData(data, loaded.version)
      return { data, version, result }
    } catch (error) {
      if (error instanceof Error && error.message.includes("Someone else changed")) {
        lastError = error
        continue
      }
      throw error
    }
  }
  const loaded = await loadTeacherData()
  throw new DataConflictError(
    "Someone else changed this. Reload and try again.",
    loaded.data,
    loaded.version,
  )
}