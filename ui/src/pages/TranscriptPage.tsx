import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { AppShell } from '@/components/layout/AppShell'
import { AppSidebar } from '@/components/layout/AppSidebar'
import { PublicShell } from '@/components/layout/PublicShell'
import { NewTranscriptDialog } from '@/components/shared/NewTranscriptDialog'
import { ConfirmDialog } from '@/components/browse/ConfirmDialog'
import { TranscriptHeader } from '@/components/transcript/TranscriptHeader'
import { MetadataStrip } from '@/components/transcript/MetadataStrip'
import { StatusPlaceholder } from '@/components/transcript/StatusPlaceholder'
import {
  AudioDeletedBanner,
  ErrorBanner,
} from '@/components/transcript/Banners'
import { AudioPlayer } from '@/components/transcript/AudioPlayer'
import { TopicsList } from '@/components/transcript/TopicsList'
import { SummaryTranslationTabs } from '@/components/transcript/SummaryTranslationTabs'
import { VideoPanel } from '@/components/transcript/VideoPanel'
import { DownloadsDialog } from '@/components/transcript/DownloadsDialog'
import { ShareDialog } from '@/components/transcript/ShareDialog'
import { useAuth } from '@/auth/AuthContext'
import { useRooms } from '@/hooks/useRooms'
import {
  useTranscript,
  useTranscriptMutations,
  useTranscriptParticipants,
  useTranscriptTopics,
  useTranscriptWaveform,
} from '@/hooks/useTranscript'
import { useTranscriptWs } from '@/hooks/useTranscriptWs'
import { messageFor } from '@/lib/apiErrors'
import { buildTranscriptMarkdown } from '@/lib/transcriptMarkdown'
import type { SidebarFilter } from '@/lib/types'
import { cn } from '@/lib/utils'

const TERMINAL = new Set(['ended', 'error'])

// Height of one column of the detail view: what is left of the window under
// the top bar, so a long transcript scrolls inside it.
const DETAIL_PANE = 'max-h-[calc(100vh-113px)] overflow-y-auto'

type TranscriptPageProps = {
  anonymous?: boolean
}

export function TranscriptPage({ anonymous = false }: TranscriptPageProps = {}) {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user, authenticated } = useAuth()
  const { data: rooms = [] } = useRooms(!anonymous)
  const [collapsed, setCollapsed] = useState(false)
  const [newOpen, setNewOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [seekTarget, setSeekTarget] = useState<{
    seconds: number
    nonce: number
  } | null>(null)
  const [currentTime, setCurrentTime] = useState(0)
  const [videoOpen, setVideoOpen] = useState(false)
  const [downloadsOpen, setDownloadsOpen] = useState(false)

  const transcriptQuery = useTranscript(id)
  const transcript = transcriptQuery.data
  const status = transcript?.status ?? 'idle'
  const isTerminal = TERMINAL.has(status)
  const audioAvailable =
    !!transcript && !transcript.audio_deleted && status === 'ended' && authenticated

  const topicsQuery = useTranscriptTopics(id, isTerminal)
  const waveformQuery = useTranscriptWaveform(id, audioAvailable)
  const participantsQuery = useTranscriptParticipants(id, !!transcript)

  const topics = topicsQuery.data ?? []
  const participants = participantsQuery.data ?? []
  const peaks = waveformQuery.data?.data ?? null

  const { update, softDelete, sendEmail, postToZulip } = useTranscriptMutations(id)

  // Connect once the transcript is here, so the events the server replays
  // on connect can be told apart from real changes.
  useTranscriptWs(id, { enabled: !anonymous && !!transcript })

  const canEdit = useMemo(() => {
    if (!transcript) return false
    if (!user?.sub) return false
    return transcript.user_id === user.sub
  }, [transcript, user?.sub])

  const speakerCount = transcript?.participants?.length ?? participants.length ?? 0

  const [sidebarFilter, setSidebarFilter] = useState<SidebarFilter>({
    kind: 'all',
    value: null,
  })

  const onSidebarFilter = (f: SidebarFilter) => {
    setSidebarFilter(f)
    if (f.kind === 'trash') navigate('/browse?trash=1')
    else if (f.kind === 'recent') navigate('/browse?recent=1')
    else if (f.kind === 'source') navigate(`/browse?source=${f.value}`)
    else if (f.kind === 'room') navigate(`/browse?source=room&room=${f.value}`)
    else navigate('/browse')
  }

  const renderShell = (body: ReactNode, title: string) => {
    if (anonymous) {
      return (
        <PublicShell title={title}>
          {body}
        </PublicShell>
      )
    }
    return (
      <AppShell
        title={title}
        sidebar={
          <AppSidebar
            filter={sidebarFilter}
            onFilter={onSidebarFilter}
            rooms={rooms}
            tags={[]}
            showTags={false}
            collapsed={collapsed}
            onToggle={() => setCollapsed((v) => !v)}
            onNewRecording={() => setNewOpen(true)}
          />
        }
      >
        {body}
      </AppShell>
    )
  }

  // Stable, so the transcript's rows are not rendered again on every tick.
  const seekTo = useCallback((seconds: number) => {
    setSeekTarget({ seconds, nonce: Date.now() })
  }, [])

  const activeTopicId = useMemo(() => {
    if (topics.length === 0) return null
    let best = topics[0]
    for (const t of topics) {
      if ((t.timestamp ?? 0) <= currentTime) best = t
    }
    return best.id ?? null
  }, [topics, currentTime])

  const handleRename = async (next: string) => {
    try {
      await update.mutateAsync({ title: next })
      toast.success('Title updated')
    } catch (err) {
      toast.error(messageFor(err, 'Rename failed'))
      throw err
    }
  }

  const handleSummarySave = async (next: string) => {
    try {
      await update.mutateAsync({ long_summary: next })
      toast.success('Summary updated')
    } catch (err) {
      toast.error(messageFor(err, 'Summary save failed'))
      throw err
    }
  }

  const handleCopyMarkdown = async () => {
    if (!transcript) return
    const md = buildTranscriptMarkdown(transcript, topics, participants)
    try {
      await navigator.clipboard.writeText(md)
      toast.success('Copied transcript as markdown')
    } catch {
      toast.error('Could not copy to clipboard')
    }
  }

  const handleDelete = async () => {
    try {
      await softDelete.mutateAsync()
      toast.success('Moved to trash')
      navigate('/browse?trash=1')
    } catch (err) {
      toast.error(messageFor(err, 'Delete failed'))
    }
  }

  if (!id) {
    return <Navigate />
  }

  if (transcriptQuery.isLoading) {
    return renderShell(
      <div className="p-10 text-center text-fg-muted font-sans">
        Loading transcript…
      </div>,
      'Transcript',
    )
  }

  if (transcriptQuery.isError || !transcript) {
    const errStatus = (transcriptQuery.error as { status?: number } | null)?.status
    const status404 = errStatus === 404
    const status403 = errStatus === 403 || errStatus === 401
    return renderShell(
      <div className="p-10 text-center text-fg-muted font-sans">
        {status403
          ? "This transcript isn't available."
          : status404
            ? 'Transcript not found.'
            : 'Failed to load transcript.'}
      </div>,
      'Transcript',
    )
  }

  const topicTimestamps = topics
    .map((t) => t.timestamp ?? 0)
    .filter((s) => s > 0)

  // Any signed-in viewer who can open the transcript can watch the recording;
  // the backend checks access when it signs the video URL.
  const showVideo = transcript.has_cloud_video && !!user?.sub

  const body = (
    <>
      <div className="flex flex-col gap-4">
        <div className="bg-card border border-border rounded-lg shadow-xs overflow-hidden">
          <TranscriptHeader
            transcript={transcript}
            canEdit={canEdit}
            onRename={handleRename}
            onCopyMarkdown={handleCopyMarkdown}
            onOpenShare={() => setShareOpen(true)}
            onOpenDownloads={() => setDownloadsOpen(true)}
            onDelete={() => setConfirmDelete(true)}
            onToggleVideo={
              showVideo ? () => setVideoOpen((v) => !v) : null
            }
            videoOpen={videoOpen}
            readOnly={anonymous}
          />
          <div className="px-5 pt-3 pb-4">
            <MetadataStrip
              transcript={transcript}
              speakerCount={speakerCount}
              linkRoom={!anonymous}
            />
          </div>
        </div>

        {videoOpen && showVideo && (
          <VideoPanel
            transcriptId={transcript.id}
            duration={transcript.cloud_video_duration}
            sourceLanguage={transcript.source_language}
            participants={participants}
            onClose={() => setVideoOpen(false)}
          />
        )}

        {status === 'error' && <ErrorBanner message={null} />}

        {!isTerminal ? (
          <StatusPlaceholder transcript={transcript} />
        ) : (
          <>
            {transcript.audio_deleted ? (
              <AudioDeletedBanner />
            ) : status === 'ended' && authenticated ? (
              // Anonymous viewers don't get audio — the backend audio
              // endpoint is owner/semi-private/logged-in only (same as
              // www's useMp3 behavior). Skip the player cleanly so public
              // shared transcripts don't surface a 401.
              <AudioPlayer
                transcriptId={transcript.id}
                peaks={peaks}
                ticks={topicTimestamps}
                seekTarget={seekTarget}
                onTimeUpdate={(t) => setCurrentTime(t)}
              />
            ) : null}

            <div
              className="grid gap-4 rf-detail-grid"
              style={{ gridTemplateColumns: 'minmax(0, 1.6fr) minmax(0, 1fr)' }}
            >
              {/* The transcript and the summary each scroll on their own,
                  so one stays in place while reading the other. */}
              <div
                data-transcript-scroll
                className={cn(DETAIL_PANE, 'bg-card border border-border rounded-lg shadow-xs')}
              >
                {topicsQuery.isLoading ? (
                  <div className="p-10 text-center text-fg-muted font-sans">
                    Loading topics…
                  </div>
                ) : (
                  <TopicsList
                    topics={topics}
                    participants={participants}
                    activeTopicId={activeTopicId}
                    currentTime={currentTime}
                    onSeek={seekTo}
                  />
                )}
              </div>

              <div className={DETAIL_PANE}>
              <SummaryTranslationTabs
                summary={transcript.long_summary}
                topics={topics}
                participants={participants}
                sourceLanguage={transcript.source_language}
                targetLanguage={transcript.target_language}
                canEdit={canEdit}
                saving={update.isPending}
                onSaveSummary={handleSummarySave}
                onSeek={seekTo}
              />
              </div>
            </div>
          </>
        )}
      </div>

      {!anonymous && newOpen && (
        <NewTranscriptDialog onClose={() => setNewOpen(false)} />
      )}

      {!anonymous && shareOpen && (
        <ShareDialog
          transcript={transcript}
          canEdit={canEdit}
          onClose={() => setShareOpen(false)}
          onChangeShareMode={async (mode) => {
            await update.mutateAsync({ share_mode: mode })
          }}
          onSendEmail={async (email) => {
            await sendEmail.mutateAsync(email)
          }}
          onPostToZulip={async (stream, topic) => {
            await postToZulip.mutateAsync({
              stream,
              topic,
              include_topics: true,
            })
          }}
        />
      )}

      {downloadsOpen && (
        <DownloadsDialog
          transcriptId={transcript.id}
          onClose={() => setDownloadsOpen(false)}
        />
      )}

      {!anonymous && confirmDelete && (
        <ConfirmDialog
          title="Move to trash?"
          message={
            <>
              <strong className="text-fg">
                {transcript.title?.trim() || 'Untitled transcript'}
              </strong>{' '}
              will be moved to the trash. You can restore it later.
            </>
          }
          confirmLabel="Move to trash"
          danger
          loading={softDelete.isPending}
          onConfirm={() => {
            setConfirmDelete(false)
            void handleDelete()
          }}
          onClose={() => setConfirmDelete(false)}
        />
      )}
    </>
  )

  return renderShell(body, 'Transcript')
}

function Navigate() {
  // Defensive: route guard hits this when :id is missing.
  return (
    <div className="p-10 text-center text-fg-muted font-sans">
      Missing transcript id.
    </div>
  )
}
