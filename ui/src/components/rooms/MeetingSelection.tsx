import { useMemo } from 'react'
import { MinimalHeader } from '@/components/layout/MinimalHeader'
import { Button } from '@/components/ui/primitives'
import { I } from '@/components/icons'
import { fmtDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Meeting } from '@/hooks/useRoomMeetings'

type Props = {
  roomName: string
  meetings: Meeting[]
  loading: boolean
  creating: boolean
  /** Whether this visitor may start an unscheduled meeting. Guests may not. */
  canCreate: boolean
  onSelect: (meeting: Meeting) => void
  onCreateUnscheduled: () => void
}

/**
 * For ICS-enabled rooms — let the user pick between currently-happening
 * meetings, upcoming scheduled meetings, or start an unscheduled one.
 */
export function MeetingSelection({
  roomName,
  meetings,
  loading,
  creating,
  canCreate,
  onSelect,
  onCreateUnscheduled,
}: Props) {
  const { current, upcoming } = useMemo(() => {
    const now = Date.now()
    const curr: Meeting[] = []
    const up: Meeting[] = []
    for (const m of meetings) {
      const start = new Date(m.start_date).getTime()
      const end = new Date(m.end_date).getTime()
      if (now >= start && now <= end) curr.push(m)
      else if (now < start) up.push(m)
    }
    up.sort(
      (a, b) =>
        new Date(a.start_date).getTime() - new Date(b.start_date).getTime(),
    )
    return { current: curr, upcoming: up }
  }, [meetings])

  return (
    <div className="flex flex-col min-h-screen bg-bg">
      <MinimalHeader title={roomName} />
      <main className="flex-1 flex flex-col px-6 py-12 box-border">
        {/* my-auto centres the block while it is short and lets it grow, then
            scroll with the page, as meetings are added. */}
        <div className="my-auto mx-auto w-full max-w-[760px] flex flex-col gap-8">
          <header className="text-center">
            <h1 className="m-0 font-serif text-5xl font-semibold tracking-[-0.02em] text-fg break-words">
              {roomName}
            </h1>
            <p className="mt-3 mb-0 text-lg text-fg-muted font-sans leading-[1.5]">
              {canCreate
                ? 'Join an active meeting or start an unscheduled one.'
                : 'Join a meeting from this room’s calendar.'}
            </p>
          </header>

          {loading && <MeetingListSkeleton />}

          {!loading && current.length > 0 && (
            <Section label="In progress">
              {current.map((m) => (
                <MeetingCard
                  key={m.id}
                  meeting={m}
                  accent
                  ctaLabel="Join now"
                  onSelect={() => onSelect(m)}
                />
              ))}
            </Section>
          )}

          {!loading && upcoming.length > 0 && (
            <Section label="Upcoming">
              {upcoming.map((m) => (
                <MeetingCard
                  key={m.id}
                  meeting={m}
                  ctaLabel="Join"
                  onSelect={() => onSelect(m)}
                />
              ))}
            </Section>
          )}

          {!loading && current.length === 0 && upcoming.length === 0 && (
            <p className="m-0 text-lg text-fg-muted font-sans italic text-center">
              No active or upcoming meetings on the calendar right now.
            </p>
          )}

          {canCreate && (
            <div className="pt-8 border-t border-border flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <div className="text-lg font-medium text-fg font-sans">
                  Need a quick call?
                </div>
                <div className="text-[15px] text-fg-muted font-sans">
                  Spin up an unscheduled meeting in this room.
                </div>
              </div>
              <Button
                variant="primary"
                className={BIG_BUTTON}
                onClick={onCreateUnscheduled}
                disabled={creating}
              >
                {I.Plus(16)} {creating ? 'Starting…' : 'Start meeting'}
              </Button>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

// This screen is a landing page, so its buttons are larger than the app's.
const BIG_BUTTON = 'h-11 px-5 text-base'

function Section({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="font-sans text-[13px] font-semibold tracking-[0.04em] uppercase text-fg-muted">
        {label}
      </div>
      <div className="flex flex-col gap-3">
        {children}
      </div>
    </div>
  )
}

function MeetingCard({
  meeting,
  ctaLabel,
  accent,
  onSelect,
}: {
  meeting: Meeting
  ctaLabel: string
  accent?: boolean
  onSelect: () => void
}) {
  return (
    <div
      className={cn(
        'flex items-center gap-4 px-6 py-5 bg-card border rounded-md',
        accent ? 'border-primary shadow-xs' : 'border-border',
      )}
    >
      {accent && (
        <span className="w-2.5 h-2.5 rounded-full bg-status-live shrink-0 shadow-[0_0_0_4px_color-mix(in_srgb,var(--status-live)_25%,transparent)]" />
      )}
      <div className="flex-1 min-w-0">
        <div className="font-sans text-lg font-medium text-fg">
          {fmtDate(meeting.start_date)}
        </div>
        <div className="font-mono text-sm text-fg-muted mt-0.5">
          {new Date(meeting.start_date).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}{' '}
          –{' '}
          {new Date(meeting.end_date).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </div>
      </div>
      <Button
        variant={accent ? 'primary' : 'outline'}
        className={BIG_BUTTON}
        onClick={onSelect}
      >
        {ctaLabel}
      </Button>
    </div>
  )
}

function MeetingListSkeleton() {
  return (
    <div className="text-fg-muted text-lg font-sans text-center p-8">
      Loading meetings…
    </div>
  )
}
