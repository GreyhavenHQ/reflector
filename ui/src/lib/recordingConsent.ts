// Per-meeting recording-consent answers, remembered in localStorage.
//
// The key and entry format match the legacy app (www), which runs on the same
// origin, so an answer given in either UI is honoured by the other:
// a JSON array of "meetingId|T" (accepted) / "meetingId|F" (declined), with a
// bare "meetingId" read as accepted.
const STORAGE_KEY = 'recording_consent_meetings'
const MAX_ENTRIES = 5

export type ConsentAnswers = ReadonlyMap<string, boolean>

export function readConsentAnswers(): ConsentAnswers {
  const answers = new Map<string, boolean>()
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]')
    if (!Array.isArray(parsed)) return answers
    for (const entry of parsed) {
      if (typeof entry !== 'string') continue
      const sep = entry.lastIndexOf('|')
      if (sep === -1) answers.set(entry, true)
      else answers.set(entry.slice(0, sep), entry.slice(sep + 1) !== 'F')
    }
  } catch {
    // Unreadable or blocked storage: behave as if nothing was answered.
  }
  return answers
}

export function saveConsentAnswer(meetingId: string, accepted: boolean): ConsentAnswers {
  const answers = new Map(readConsentAnswers())
  answers.delete(meetingId)
  answers.set(meetingId, accepted)
  try {
    const entries = Array.from(answers.entries())
      .slice(-MAX_ENTRIES)
      .map(([id, ok]) => `${id}|${ok ? 'T' : 'F'}`)
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
  } catch {
    // The answer still applies for this page load.
  }
  return answers
}
