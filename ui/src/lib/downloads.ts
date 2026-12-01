import type { components } from '@/api/schema'

export type DownloadEntry = components['schemas']['DownloadEntry']

export type GroupedDownloads = {
  transcript: DownloadEntry[]
  recording: DownloadEntry[]
  /** Raw per-participant audio tracks, grouped by participant name. */
  participants: { name: string; entries: DownloadEntry[] }[]
}

const TRANSCRIPT_KINDS = new Set<DownloadEntry['kind']>(['text', 'subtitles', 'summary'])
const RECORDING_KINDS = new Set<DownloadEntry['kind']>(['audio', 'cloud_video'])
const SIZE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB']

export function formatSize(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined) return ''
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < SIZE_UNITS.length - 1) {
    value /= 1024
    unit += 1
  }
  const rounded = value >= 10 || unit === 0 ? Math.round(value) : value.toFixed(1)
  return `${rounded} ${SIZE_UNITS[unit]}`
}

export function groupDownloads(entries: DownloadEntry[]): GroupedDownloads {
  const byParticipant = new Map<string, DownloadEntry[]>()
  for (const entry of entries) {
    if (entry.kind !== 'track') continue
    const name = entry.participant_name ?? 'Unknown participant'
    byParticipant.set(name, [...(byParticipant.get(name) ?? []), entry])
  }
  return {
    transcript: entries.filter((e) => TRANSCRIPT_KINDS.has(e.kind)),
    recording: entries.filter((e) => RECORDING_KINDS.has(e.kind)),
    participants: [...byParticipant].map(([name, items]) => ({ name, entries: items })),
  }
}

/** `zipUrl` already carries the access token; the archive holds the given entries. */
export function buildZipUrl(zipUrl: string, ids: string[]): string {
  return zipUrl + ids.map((id) => `&ids=${encodeURIComponent(id)}`).join('')
}

/** Hands a URL to the browser as a file download (streamed, not buffered in memory). */
export function startDownload(url: string, filename?: string) {
  const a = document.createElement('a')
  a.href = url
  if (filename) a.download = filename
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
}
