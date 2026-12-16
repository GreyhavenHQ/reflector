import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/api/client'
import type { components } from '@/api/schema'
import { I } from '@/components/icons'
import { Button } from '@/components/ui/primitives'
import { fmtDur } from '@/lib/format'
import { speakerColor } from '@/lib/speakerColor'

type Participant = components['schemas']['Participant']

type Props = {
  transcriptId: string
  /** Length of the recording in seconds, when the backend knows it. */
  duration?: number | null
  /** Language of the captions (the transcript's source language). */
  sourceLanguage?: string | null
  /** The transcript's speakers, to colour the timeline as the transcript does. */
  participants?: Participant[]
  onClose: () => void
}

const CAPTION_STEP_SECONDS = 0.5
const NO_PARTICIPANTS: Participant[] = []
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

type SpeakerSegment = { start: number; end: number; speaker: string }

const VTT_CUE_RE =
  /(\d{2}:\d{2}:\d{2}\.\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}\.\d{3})\n<v ([^>]+)>/g

/** Who speaks when, read from the `<v Name>` voice tag of each caption. */
function parseSpeakerSegments(vtt: string): SpeakerSegment[] {
  return [...vtt.matchAll(VTT_CUE_RE)].map((match) => ({
    start: parseVttTimestamp(match[1]),
    end: parseVttTimestamp(match[2]),
    speaker: match[3],
  }))
}

/**
 * The speaker number behind a caption's speaker name, so the timeline uses
 * the colours of the transcript. Captions name a speaker by the participant's
 * name, or "Speaker N" when there is none.
 */
function speakerNumberOf(name: string, participants: Participant[]): number | null {
  const participant = participants.find((p) => p.name === name)
  if (participant?.speaker != null) return participant.speaker
  const fallback = /^Speaker\s*(\d+)$/.exec(name)
  return fallback ? Number(fallback[1]) : null
}

type SpeakerTimelineProps = {
  segments: SpeakerSegment[]
  participants: Participant[]
  videoDuration: number
  currentTime: number
  captionOffset: number
  onSeek: (seconds: number) => void
}

/**
 * A strip under the video showing who speaks when. Click it to jump there;
 * the name of whoever is speaking now follows the playhead.
 */
function SpeakerTimeline({
  segments,
  participants,
  videoDuration,
  currentTime,
  captionOffset,
  onSeek,
}: SpeakerTimelineProps) {
  const colors = useMemo(() => {
    const names = [...new Set(segments.map((s) => s.speaker))]
    const total = Math.max(participants.length, names.length, 1)
    return new Map(
      names.map((name, i) => [
        name,
        speakerColor(speakerNumberOf(name, participants) ?? i, total),
      ]),
    )
  }, [segments, participants])

  const active = segments.find(
    (s) => currentTime >= s.start + captionOffset && currentTime < s.end + captionOffset,
  )
  const progress = Math.min(100, (currentTime / videoDuration) * 100)

  const seek = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const fraction = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    onSeek(fraction * videoDuration)
  }

  return (
    <div className="relative pb-5 bg-[var(--gh-off-black)]">
      <div
        onClick={seek}
        title="Who speaks when. Click to jump."
        className="relative h-2 bg-[var(--gh-grey-5)] cursor-pointer overflow-hidden"
      >
        {segments.map((segment, i) => {
          const start = Math.max(0, segment.start + captionOffset)
          const end = Math.max(0, segment.end + captionOffset)
          if (end <= 0 || start >= videoDuration) return null
          return (
            <span
              key={i}
              className="absolute inset-y-0"
              style={{
                left: `${(start / videoDuration) * 100}%`,
                width: `${((end - start) / videoDuration) * 100}%`,
                background: colors.get(segment.speaker),
              }}
            />
          )
        })}
        <span
          className="absolute inset-y-0 w-0.5 bg-[var(--gh-off-white)] pointer-events-none"
          style={{ left: `${progress}%` }}
        />
      </div>
      {active && (
        <span
          className="absolute top-2.5 -translate-x-1/2 text-[10px] font-semibold whitespace-nowrap pointer-events-none"
          style={{ left: `${progress}%`, color: colors.get(active.speaker) }}
        >
          {active.speaker}
        </span>
      )}
    </div>
  )
}

/**
 * The meeting's cloud video recording with the transcript as captions.
 *
 * The backend hands out a short-lived presigned URL
 * (`GET /v1/transcripts/{id}/video/url`), which the browser streams directly.
 * Captions come from the transcript in WebVTT form and can be nudged
 * earlier or later. A timeline under the video shows who speaks when.
 */
export function VideoPanel({
  transcriptId,
  duration,
  sourceLanguage,
  participants = NO_PARTICIPANTS,
  onClose,
}: Props) {
  const [captionOffset, setCaptionOffset] = useState(0)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [currentTime, setCurrentTime] = useState(0)
  const [videoDuration, setVideoDuration] = useState(0)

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

  const segments = useMemo(() => (rawVtt ? parseSpeakerSegments(rawVtt) : []), [rawVtt])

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
          ref={videoRef}
          src={videoQuery.data.url}
          controls
          autoPlay
          // As in the old UI: the recording is for watching here, not for saving.
          controlsList="nodownload"
          disablePictureInPicture
          onContextMenu={(e) => e.preventDefault()}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onDurationChange={(e) => {
            const length = e.currentTarget.duration
            if (Number.isFinite(length)) setVideoDuration(length)
          }}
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
      {videoQuery.data && segments.length > 0 && videoDuration > 0 && (
        <SpeakerTimeline
          segments={segments}
          participants={participants}
          videoDuration={videoDuration}
          currentTime={currentTime}
          captionOffset={captionOffset}
          onSeek={(seconds) => {
            if (videoRef.current) videoRef.current.currentTime = seconds
          }}
        />
      )}
    </div>
  )
}
