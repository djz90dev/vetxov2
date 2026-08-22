export function imageUrl(path: string | null | undefined): string {
  if (!path) return ""
  if (path.startsWith("http://") || path.startsWith("https://")) return path
  if (path.startsWith("/uploads/")) {
    const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"
    return `${base}${path}`
  }
  return path
}
