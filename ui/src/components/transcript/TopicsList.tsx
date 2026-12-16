import { memo, useEffect, useRef } from 'react'
import type { components } from '@/api/schema'
import { speakerColor } from '@/lib/speakerColor'
import { cn } from '@/lib/utils'
import { fmtDur } from '@/lib/format'

type Topic = components['schemas']['GetTranscriptTopic']
type Segment = components['schemas']['GetTranscriptSegmentTopic']
type Participant = components['schemas']['Participant']

type Props = {
  topics: Topic[]
  participants: Participant[]
  activeTopicId: string | null
  currentTime: number
  onSeek: (seconds: number) => void
}

/**
 * The whole transcript as one continuous text. A small marker shows where
 * each topic starts; nothing is collapsed.
 */
export function TopicsList({
  topics,
  participants,
  activeTopicId,
  currentTime,
  onSeek,
}: Props) {
  if (topics.length === 0) {
    return (
      <div className="px-5 py-10 text-center text-fg-muted font-sans text-[13px]">
        No topics yet.
      </div>
    )
  }
  return (
    <div className="flex flex-col pb-4">
      {topics.map((t, i) => (
        <TopicSection
          key={t.id ?? i}
          topic={t}
          participants={participants}
          active={activeTopicId === t.id}
          // Only the topic being played follows the clock, so the others do
          // not render again on every tick.
          currentTime={activeTopicId === t.id ? currentTime : null}
          onSeek={onSeek}
        />
      ))}
    </div>
  )
}

type SectionProps = {
  topic: Topic
  participants: Participant[]
  active: boolean
  /** Playback position while this topic is the one being played. */
  currentTime: number | null
  onSeek: (seconds: number) => void
}

const TopicSection = memo(function TopicSection({
  topic,
  participants,
  active,
  currentTime,
  onSeek,
}: SectionProps) {
  const ref = useRef<HTMLElement>(null)

  // Keep the topic being played in view, inside the transcript's own scroll
  // area and without moving the page.
  useEffect(() => {
    const section = ref.current
    const scroller = section?.closest<HTMLElement>('[data-transcript-scroll]')
    if (!active || !section || !scroller) return
    const top = section.getBoundingClientRect().top - scroller.getBoundingClientRect().top
    if (top < 0 || top > scroller.clientHeight - 80) {
      scroller.scrollTo({ top: scroller.scrollTop + top, behavior: 'smooth' })
    }
  }, [active])

  const segments: Segment[] = topic.segments ?? []
  const started = topic.timestamp ?? 0

  // The segment being spoken: the last one that has started.
  let speaking = -1
  if (currentTime !== null) {
    segments.forEach((segment, i) => {
      if (segment.start <= currentTime) speaking = i
    })
  }

  return (
    <section ref={ref}>
      <button
        onClick={() => onSeek(started)}
        title={topic.summary?.trim() || 'Play from this topic'}
        className="group w-full flex items-center gap-2.5 px-5 pt-4 pb-2 border-none bg-transparent cursor-pointer text-left"
      >
        <span className="font-mono text-[11px] text-fg-muted min-w-[44px]">
          {fmtTimestamp(started)}
        </span>
        <span
          className={cn(
            'min-w-0 truncate font-sans text-[11px] font-semibold uppercase tracking-[0.04em] group-hover:text-fg',
            active ? 'text-primary' : 'text-fg-muted',
          )}
        >
          {topic.title}
        </span>
        <span className="flex-1 min-w-4 h-px bg-border" />
        {topic.duration && topic.duration > 0 ? (
          <span className="font-mono text-[10.5px] text-fg-muted">
            {fmtDur(Math.floor(topic.duration))}
          </span>
        ) : null}
      </button>

      <div className="px-5 font-sans text-[13.5px] leading-[1.55] text-fg">
        {segments.length > 0 ? (
          <div className="flex flex-col gap-2">
            {segments.map((seg, i) => (
              <TopicSegment
                key={i}
                segment={seg}
                participants={participants}
                speaking={i === speaking}
                onSeek={onSeek}
              />
            ))}
          </div>
        ) : topic.transcript?.trim() ? (
          <div className="whitespace-pre-wrap">{topic.transcript}</div>
        ) : (
          <div className="text-fg-muted text-xs">No transcript.</div>
        )}
      </div>
    </section>
  )
})

const TopicSegment = memo(function TopicSegment({
  segment,
  participants,
  speaking,
  onSeek,
}: {
  segment: Segment
  participants: Participant[]
  /** Whether playback is on this segment right now. */
  speaking: boolean
  onSeek: (seconds: number) => void
}) {
  const name = speakerNameFor(segment.speaker, participants)
  const color = speakerColor(segment.speaker, Math.max(participants.length, 1))
  return (
    <div className="flex items-start gap-2.5">
      <button
        onClick={() => onSeek(segment.start)}
        title="Seek to this moment"
        className={cn(
          'font-mono text-[11px] bg-transparent border-none cursor-pointer p-0 min-w-[44px] text-left',
          speaking ? 'text-primary font-semibold' : 'text-fg-muted',
        )}
      >
        {fmtTimestamp(segment.start)}
      </button>
      <span
        className="font-semibold shrink-0 min-w-0"
        style={{ color }}
      >
        {name}:
      </span>
      <div className="flex-1 min-w-0">
        <div>{segment.text}</div>
        {segment.translation && (
          <div className="text-fg-muted italic text-sm mt-0.5">
            {segment.translation}
          </div>
        )}
      </div>
    </div>
  )
})

function speakerNameFor(speaker: number, participants: Participant[]): string {
  const found = participants.find((p) => p.speaker === speaker)
  return found?.name?.trim() || `Speaker ${speaker}`
}

function fmtTimestamp(seconds: number | null | undefined): string {
  if (!seconds || seconds < 0) return '00:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  if (m < 60) return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  const h = Math.floor(m / 60)
  return `${h}:${String(m % 60).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}
