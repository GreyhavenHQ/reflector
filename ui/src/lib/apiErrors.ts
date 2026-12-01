// FastAPI sends `detail` as a string for HTTP errors and as a list of
// `{loc, msg}` items for request-validation (422) errors.
function detailText(detail: unknown): string | null {
  if (typeof detail === 'string') return detail
  if (!Array.isArray(detail)) return null
  const messages = detail.flatMap((item: unknown) => {
    if (!item || typeof item !== 'object' || !('msg' in item)) return []
    const { msg, loc } = item as { msg: unknown; loc?: unknown }
    if (typeof msg !== 'string') return []
    const field = Array.isArray(loc) ? loc.filter((part) => part !== 'body').join('.') : ''
    return [field ? `${field}: ${msg}` : msg]
  })
  return messages.length > 0 ? messages.join('; ') : null
}

export function extractDetail(error: unknown): string | null {
  if (error && typeof error === 'object' && 'detail' in error) {
    return detailText((error as { detail?: unknown }).detail)
  }
  return null
}

export function messageFor(err: unknown, fallback: string): string {
  const detail = extractDetail(err)
  if (detail) return detail
  if (err instanceof Error) return err.message
  return fallback
}
