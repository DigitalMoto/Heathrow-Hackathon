export function teacherBackendEnabled() {
  return process.env.NEXT_PUBLIC_SABAQ_API !== "false"
}