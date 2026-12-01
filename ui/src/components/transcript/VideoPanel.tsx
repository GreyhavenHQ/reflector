import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/api/client'
import { I } from '@/components/icons'
import { Button } from '@/components/ui/primitives'
import { fmtDur } from '@/lib/format'

type Props = {
  transcriptId: string
  /** Length of the recording in seconds, when the backend knows it. */
  duration?: number | null
  /** Language of the captions (the transcript's source language). */
  sourceLanguage?: string | null
  onClose: () => void
}

const CAPTION_STEP_SECONDS = 0.5
const VTT_TIMESTAMP_RE = /(\d{2}:\d{2}:\d{2}\.\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}\.\d{3})/g

function parseVttTimestamp(ts: string): number {
  const [h, m, rest] = ts.split(':')
  const [s, ms] = rest.split('.')
  return Number(h) * 3600 + Number(m) * 60 + Number(s) + Number(ms) / 1000
}

function formatVttTimestamp(totalSeconds: number): string {
  const totalMs = Math.round(Math.max(0, totalSeconds) * 1000)
  const pad = (n: number, width = 2) => String(n).padStart(width, '0')
  const h = Math.floor(totalMs / 3_600_000)
  const m = Math.floor((totalMs % 3_600_000) / 60_000)
  const s = Math.floor((totalMs % 60_000) / 1000)
  return `${pad(h)}:${pad(m)}:${pad(s)}.${pad(totalMs % 1000, 3)}`
}

/** Moves every cue by `offsetSeconds`; the recording and the transcript can start at different moments. */
function shiftVttTimestamps(vtt: string, offsetSeconds: number): string {
  if (offsetSeconds === 0) return vtt
  return vtt.replace(VTT_TIMESTAMP_RE, (_match, start: string, end: string) => {
    const shift = (ts: string) => formatVttTimestamp(parseVttTimestamp(ts) + offsetSeconds)
    return `${shift(start)} --> ${shift(end)}`
  })
}

/**
 * The meeting's cloud video recording with the transcript as captions.
 *
 * The backend hands out a short-lived presigned URL
 * (`GET /v1/transcripts/{id}/video/url`), which the browser streams directly.
 * Captions come from the transcript in WebVTT form and can be nudged
 * earlier or later.
 */
export function VideoPanel({ transcriptId, duration, sourceLanguage, onClose }: Props) {
  const [captionOffset, setCaptionOffset] = useState(0)

  const videoQuery = useQuery({
    queryKey: ['transcript', transcriptId, 'video-url'],
    queryFn: async () => {
      const { data, response } = await apiClient.GET(
        '/v1/transcripts/{transcript_id}/video/url',
        { params: { path: { transcript_id: transcriptId } } },
      )
      if (!response.ok || !data) {
        const message =
          response.status === 401
            ? 'Sign in to view the video recording.'
            : response.status === 404
              ? 'No video recording is available for this transcript.'
              : `Could not load the video recording (${response.status}).`
        throw Object.assign(new Error(message), { status: response.status })
      }
      return data
    },
    // The URL is signed for 15 minutes. Fetch a fresh one each time the panel
    // opens, and never swap it under a playing video.
    staleTime: Infinity,
    gcTime: 0,
    refetchOnReconnect: false,
  })

  const captionsQuery = useQuery({
    queryKey: ['transcript', transcriptId, 'webvtt'],
    queryFn: async () => {
      const { data, response } = await apiClient.GET('/v1/transcripts/{transcript_id}', {
        params: {
          path: { transcript_id: transcriptId },
          query: { transcript_format: 'webvtt-named' },
        },
      })
      if (!response.ok || !data) throw new Error('Captions unavailable')
      return 'transcript' in data && typeof data.transcript === 'string' ? data.transcript : null
    },
    // Captions are optional: the video plays without them.
    retry: false,
    staleTime: 5 * 60_000,
  })
  const rawVtt = captionsQuery.data ?? null

  const captionsUrl = useMemo(() => {
    if (!rawVtt) return null
    const shifted = shiftVttTimestamps(rawVtt, captionOffset)
    return URL.createObjectURL(new Blob([shifted], { type: 'text/vtt' }))
  }, [rawVtt, captionOffset])
  useEffect(() => {
    return () => {
      if (captionsUrl) URL.revokeObjectURL(captionsUrl)
    }
  }, [captionsUrl])

  const nudgeCaptions = (delta: number) =>
    setCaptionOffset((prev) => Math.round((prev + delta) * 10) / 10)

  return (
    <div className="bg-card border border-border rounded-lg shadow-xs overflow-hidden font-sans">
      <div className="flex items-center justify-between gap-4 px-4 py-2 border-b border-border">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold text-sm text-fg">Video recording</span>
          {duration ? (
            <span className="text-xs text-fg-muted font-mono">{fmtDur(duration)}</span>
          ) : null}
        </div>
        <div className="flex items-center gap-3">
          {rawVtt && (
            <div className="flex items-center gap-1" title="Shift the captions if they run ahead of or behind the speech">
              <span className="text-[11px] text-fg-muted">Captions sync</span>
              <Button
                variant="ghost"
                size="iconSm"
                aria-label="Show captions earlier"
                onClick={() => nudgeCaptions(-CAPTION_STEP_SECONDS)}
              >
                −
              </Button>
              <span className="text-[11px] text-fg font-mono min-w-[3.5em] text-center">
                {captionOffset >= 0 ? '+' : ''}
                {captionOffset.toFixed(1)}s
              </span>
              <Button
                variant="ghost"
                size="iconSm"
                aria-label="Show captions later"
                onClick={() => nudgeCaptions(CAPTION_STEP_SECONDS)}
              >
                +
              </Button>
            </div>
          )}
          <Button variant="ghost" size="iconSm" aria-label="Hide video" onClick={onClose}>
            {I.X(14)}
          </Button>
        </div>
      </div>

      {videoQuery.isPending && (
        <div className="p-8 text-center text-sm text-fg-muted">Loading video…</div>
      )}
      {videoQuery.isError && (
        <div role="alert" className="p-4 text-sm text-destructive flex items-center gap-1.5">
          {I.AlertTriangle(14)} {videoQuery.error.message}
        </div>
      )}
      {videoQuery.data && (
        <video
          src={videoQuery.data.url}
          controls
          autoPlay
          className="block w-full max-h-[60vh] min-h-[180px] object-contain bg-[var(--gh-off-black)]"
        >
          {captionsUrl && (
            <track
              // A new key makes the browser load the re-timed captions.
              key={captionsUrl}
              kind="captions"
              src={captionsUrl}
              srcLang={sourceLanguage || 'en'}
              label="Auto-generated captions"
              default
            />
          )}
        </video>
      )}
    </div>
  )
}
