import "server-only"

const DEFAULT_MODEL = "gemini-3.8-flash"

export function geminiModelId() {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL
}

export async function geminiGenerateJson(prompt: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY?.trim()
  if (!key) {
    throw new Error("GEMINI_API_KEY is not configured.")
  }
  const model = geminiModelId()
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": key,
    },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.5,
        maxOutputTokens: 8192,
      },
    }),
  })
  const payload = (await response.json()) as {
    error?: { message?: string }
    candidates?: { content?: { parts?: { text?: string }[] } }[]
  }
  if (!response.ok) {
    throw new Error(payload.error?.message ?? `Gemini request failed (${response.status}).`)
  }
  const text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? ""
  if (!text.trim()) {
    throw new Error("Gemini returned an empty response.")
  }
  return text
}