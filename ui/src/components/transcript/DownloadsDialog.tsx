import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/api/client'
import { useAuth } from '@/auth/AuthContext'
import { I } from '@/components/icons'
import { Button } from '@/components/ui/primitives'
import {
  buildZipUrl,
  formatSize,
  groupDownloads,
  startDownload,
  type DownloadEntry,
} from '@/lib/downloads'
import { cn } from '@/lib/utils'

// Browsers drop downloads started in the same tick; space them out.
const MULTI_DOWNLOAD_DELAY_MS = 400

type Props = {
  transcriptId: string
  onClose: () => void
}

/**
 * Everything that can be downloaded for a transcript: text, subtitles and
 * summary, the audio and video recording, and each participant's raw track.
 * Files can be fetched one by one, several at once, or as a single zip.
 */
export function DownloadsDialog({ transcriptId, onClose }: Props) {
  const { user } = useAuth()
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())

  const downloads = useQuery({
    queryKey: ['transcript', transcriptId, 'downloads'],
    queryFn: async () => {
      const { data, response } = await apiClient.GET(
        '/v1/transcripts/{transcript_id}/downloads',
        { params: { path: { transcript_id: transcriptId } } },
      )
      if (!response.ok || !data) throw new Error('Failed to load the downloads')
      return data
    },
    // The links are signed and expire: always list them fresh.
    staleTime: Infinity,
    gcTime: 0,
  })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const entries = downloads.data?.entries ?? []
  const groups = groupDownloads(entries)
  const selectedEntries = entries.filter((e) => selected.has(e.id))

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (!next.delete(id)) next.add(id)
      return next
    })

  // Every download closes the dialog: the browser takes over from there.
  const downloadOne = (entry: DownloadEntry) => {
    startDownload(entry.url, entry.filename)
    onClose()
  }

  const downloadSelected = () => {
    // The timers outlive the dialog, so the staggered downloads still start.
    selectedEntries.forEach((entry, index) => {
      window.setTimeout(
        () => startDownload(entry.url, entry.filename),
        index * MULTI_DOWNLOAD_DELAY_MS,
      )
    })
    onClose()
  }

  const downloadZip = () => {
    if (!downloads.data) return
    startDownload(
      buildZipUrl(
        downloads.data.zip_url,
        selectedEntries.map((e) => e.id),
      ),
    )
    onClose()
  }

  const rows = (items: DownloadEntry[]) =>
    items.map((entry) => (
      <DownloadRow
        key={entry.id}
        entry={entry}
        checked={selected.has(entry.id)}
        onToggle={() => toggle(entry.id)}
        onDownload={() => downloadOne(entry)}
      />
    ))

  return (
    <>
      <div className="rf-modal-backdrop" onClick={onClose} />
      <div
        className="rf-modal w-[min(560px,calc(100vw-32px))]"
        role="dialog"
        aria-modal="true"
        aria-label="Downloads"
      >
        <header className="px-5 py-4 border-b border-border flex items-center justify-between">
          <h2 className="m-0 font-serif text-lg font-semibold text-fg">Downloads</h2>
          <Button variant="ghost" size="iconSm" aria-label="Close" onClick={onClose}>
            {I.X(14)}
          </Button>
        </header>

        <div className="p-5 flex flex-col gap-4 overflow-auto max-h-[calc(100vh-240px)] font-sans">
          {downloads.isPending && (
            <div className="py-6 text-center text-sm text-fg-muted">Loading…</div>
          )}
          {downloads.isError && (
            <div role="alert" className="text-sm text-destructive flex items-center gap-1.5">
              {I.AlertTriangle(14)} Failed to load the downloads.
            </div>
          )}
          {downloads.data && entries.length === 0 && (
            <div className="py-6 text-center text-sm text-fg-muted">
              Nothing to download yet.
            </div>
          )}
          {groups.transcript.length > 0 && (
            <Group title="Transcript">{rows(groups.transcript)}</Group>
          )}
          {groups.recording.length > 0 && (
            <Group title="Recording">{rows(groups.recording)}</Group>
          )}
          {groups.participants.length > 0 && (
            <Group title="Raw streams">
              {groups.participants.map((participant) => (
                <div key={participant.name} className="mb-1.5">
                  <div className="text-xs text-fg-muted mt-1">{participant.name}</div>
                  {rows(participant.entries)}
                </div>
              ))}
            </Group>
          )}
          {downloads.data && !user?.sub && (
            <div className="text-xs text-fg-muted">
              Log in to see the video and the raw streams.
            </div>
          )}
        </div>

        <footer className="px-5 py-3.5 border-t border-border flex gap-2.5 justify-end flex-wrap">
          <Button
            variant="outline"
            size="md"
            onClick={downloadSelected}
            disabled={selectedEntries.length === 0}
            className="disabled:opacity-50 disabled:pointer-events-none"
          >
            Download selected ({selectedEntries.length})
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={downloadZip}
            disabled={selectedEntries.length === 0}
            className="disabled:opacity-50 disabled:pointer-events-none"
          >
            Download selected as zip
          </Button>
        </footer>
      </div>
    </>
  )
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="m-0 mb-1 text-[13px] font-semibold text-fg font-sans">{title}</h3>
      {children}
    </section>
  )
}

function DownloadRow({
  entry,
  checked,
  onToggle,
  onDownload,
}: {
  entry: DownloadEntry
  checked: boolean
  onToggle: () => void
  onDownload: () => void
}) {
  const extension = entry.filename.includes('.') ? entry.filename.split('.').pop() : ''
  return (
    <div className="flex items-center gap-3 py-1 text-sm text-fg">
      <label className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer">
        <span
          className={cn(
            'shrink-0 w-4 h-4 rounded-[4px] border-[1.5px] inline-flex items-center justify-center text-primary-fg relative',
            checked ? 'border-primary bg-primary' : 'border-[var(--gh-grey-4)] bg-card',
          )}
        >
          <input
            type="checkbox"
            checked={checked}
            onChange={onToggle}
            className="absolute opacity-0 w-0 h-0"
          />
          {checked && I.Check(11)}
        </span>
        <span className="flex-1 min-w-0 truncate">{entry.label}</span>
      </label>
      <span className="text-xs text-fg-muted font-mono w-12">
        {extension ? `.${extension}` : ''}
      </span>
      <span className="text-xs text-fg-muted font-mono w-16 text-right">
        {formatSize(entry.size)}
      </span>
      <Button
        variant="ghost"
        size="iconSm"
        aria-label={`Download ${entry.label}`}
        title={`Download ${entry.label}`}
        onClick={onDownload}
      >
        {I.Download(14)}
      </Button>
    </div>
  )
}
