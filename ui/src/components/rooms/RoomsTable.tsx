import { useRef, useState, type ReactNode } from 'react'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiClient } from '@/api/client'
import { useAuth } from '@/auth/AuthContext'
import type { components } from '@/api/schema'
import { I } from '@/components/icons'
import {
  Button,
  RowMenu,
  RowMenuTrigger,
  StatusDot,
  type RowMenuItem,
} from '@/components/ui/primitives'
import { extractDetail, messageFor } from '@/lib/apiErrors'
import { appUrl } from '@/lib/basePath'
import { fmtAgo } from '@/lib/format'
import { cn } from '@/lib/utils'
import {
  useMeetingDeactivate,
  type ActiveMeetingsByRoom,
  type Meeting,
} from '@/hooks/useRoomMeetings'

type Room = components['schemas']['RoomDetails']

type Props = {
  rooms: Room[]
  activeMeetings: ActiveMeetingsByRoom
  onEdit?: (room: Room) => void
  onDelete?: (room: Room) => void
  onCopy?: (room: Room) => void
  copiedId?: string | null
}

const NO_MEETINGS: Meeting[] = []

const PLATFORM_COLOR: Record<Room['platform'], string> = {
  whereby: 'var(--status-processing)',
  daily: 'var(--status-ok)',
  livekit: 'var(--primary)',
}

const SIZES = ['normal', 'group']

// The header and every row are separate grids, so the columns only line up
// because all of them have a fixed width except the room name.
const ROOM_GRID =
  'grid grid-cols-[7px_minmax(0,1fr)_84px_190px_104px_100px] items-center gap-x-[18px] px-5'

/** The filters of the table's column headers. `null` means "all". */
export type ColumnFilters = {
  size: string | null
  /** An owner key, see `ownerKey`. */
  owner: string | null
}

export const NO_COLUMN_FILTERS: ColumnFilters = {
  size: null,
  owner: null,
}

const OWNER_ME = 'me'
const OWNER_UNKNOWN = 'unknown'

/**
 * Names a room's owner for filtering and display: the signed-in user, the
 * owner's email, or unknown when the server gave none.
 */
function ownerKey(room: Room, me: string | null) {
  if (me && room.user_id === me) return OWNER_ME
  return room.owner_email ?? OWNER_UNKNOWN
}

function ownerLabel(key: string) {
  if (key === OWNER_ME) return 'You'
  if (key === OWNER_UNKNOWN) return 'Unknown'
  return key
}

/** `me` is the id of the signed-in user, if any. */
export function matchesColumnFilters(
  room: Room,
  filters: ColumnFilters,
  me: string | null,
) {
  if (filters.size && room.room_mode !== filters.size) return false
  if (filters.owner && ownerKey(room, me) !== filters.owner) return false
  return true
}

function platformLabel(p: Room['platform']) {
  return p.charAt(0).toUpperCase() + p.slice(1)
}

function roomUrl(room: Room) {
  // The room page of this app, wherever it is served from.
  return appUrl(room.name)
}

function openRoom(room: Room) {
  window.open(roomUrl(room), '_blank', 'noopener,noreferrer')
}

function roomModeLabel(mode: string) {
  if (mode === 'normal') return '2-4'
  if (mode === 'group') return '2-200'
  return mode
}

function recordingLabel(type: string, trigger: string | null | undefined) {
  if (type === 'none') return null
  if (type === 'local') return 'Local recording'
  if (type === 'cloud') {
    if (trigger === 'automatic-2nd-participant') return 'Cloud · auto'
    if (trigger === 'prompt') return 'Cloud · prompt'
    return 'Cloud'
  }
  return type
}

function CalendarSyncIcon({ size = 14 }: { size?: number }) {
  return (
    <span className="relative inline-flex" style={{ width: size, height: size }}>
      {I.Calendar(size)}
      <span
        className="absolute -right-[3px] -bottom-[3px] bg-card rounded-full inline-flex items-center justify-center"
        style={{ width: size * 0.65, height: size * 0.65 }}
      >
        {I.Refresh(size * 0.55)}
      </span>
    </span>
  )
}

type HeaderProps = {
  /** Every room, before filtering: the counts next to each option. */
  rooms: Room[]
  filters: ColumnFilters
  onChange: (filters: ColumnFilters) => void
}

/** Column titles of the rooms table. Size and Owner filter it. */
export function RoomsTableHeader({ rooms, filters, onChange }: HeaderProps) {
  const me = useAuth().user?.sub ?? null
  const count = (matches: (room: Room) => boolean) => rooms.filter(matches).length

  // The signed-in user first, then the others by email, unknown owners last.
  const rank = (key: string) => (key === OWNER_ME ? 0 : key === OWNER_UNKNOWN ? 2 : 1)
  const owners = [...new Set(rooms.map((r) => ownerKey(r, me)))].sort(
    (a, b) => rank(a) - rank(b) || a.localeCompare(b),
  )
  return (
    <div
      className={cn(
        ROOM_GRID,
        'sticky top-0 z-10 h-9 bg-card border-b border-border font-sans text-[11px] font-semibold tracking-[0.04em] uppercase text-fg-muted',
      )}
    >
      <span />
      <span>Room</span>
      <HeaderFilter
        label="Size"
        value={filters.size}
        options={SIZES.map((s) => ({
          value: s,
          label: `${roomModeLabel(s)} people`,
          count: count((r) => r.room_mode === s),
        }))}
        onChange={(size) => onChange({ ...filters, size })}
      />
      <HeaderFilter
        label="Owner"
        value={filters.owner}
        options={owners.map((key) => ({
          value: key,
          label: ownerLabel(key),
          count: count((r) => ownerKey(r, me) === key),
        }))}
        onChange={(owner) => onChange({ ...filters, owner })}
      />
      <span>Last used</span>
      <span />
    </div>
  )
}

type HeaderFilterProps<T extends string> = {
  label: string
  value: T | null
  options: { value: T; label: string; count: number }[]
  onChange: (value: T | null) => void
}

/** A column title that opens a menu to keep only the rooms with one value. */
function HeaderFilter<T extends string>({
  label,
  value,
  options,
  onChange,
}: HeaderFilterProps<T>) {
  const [open, setOpen] = useState(false)
  const [anchor, setAnchor] = useState<DOMRect | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const selected = options.find((o) => o.value === value)

  const mark = (on: boolean) =>
    on ? I.Check(14) : <span className="inline-block w-3.5" />
  const items: RowMenuItem[] = [
    { label: 'All', icon: mark(!selected), onClick: () => onChange(null) },
    { separator: true },
    ...options.map((o) => ({
      label: `${o.label} · ${o.count}`,
      icon: mark(o.value === value),
      onClick: () => onChange(o.value),
    })),
  ]

  return (
    <span className="inline-flex min-w-0">
      <button
        ref={triggerRef}
        type="button"
        title={`Filter by ${label.toLowerCase()}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => {
          setAnchor(triggerRef.current?.getBoundingClientRect() ?? null)
          setOpen((v) => !v)
        }}
        className={cn(
          'inline-flex items-center gap-1 min-w-0 p-0 border-none bg-transparent cursor-pointer [font:inherit] tracking-[inherit] uppercase',
          selected ? 'text-primary' : 'text-fg-muted hover:text-fg',
        )}
      >
        {/* While filtering, the title shows what the column is narrowed to. */}
        <span className="truncate">{selected ? selected.label : label}</span>
        <span className="inline-flex shrink-0">{I.ChevronDown(12)}</span>
      </button>
      {open && (
        <RowMenu items={items} anchor={anchor} onClose={() => setOpen(false)} />
      )}
    </span>
  )
}

export function RoomsTable({
  rooms,
  activeMeetings,
  onEdit,
  onDelete,
  onCopy,
  copiedId,
}: Props) {
  if (rooms.length === 0) return null
  return (
    <div>
      {rooms.map((r) => (
        <RoomRow
          key={r.id}
          room={r}
          meetings={activeMeetings[r.name] ?? NO_MEETINGS}
          onEdit={onEdit}
          onDelete={onDelete}
          onCopy={onCopy}
          copied={copiedId === r.id}
        />
      ))}
    </div>
  )
}

type RoomRowProps = {
  room: Room
  /** The room's meetings in progress. */
  meetings: Meeting[]
  onEdit?: (room: Room) => void
  onDelete?: (room: Room) => void
  onCopy?: (room: Room) => void
  copied?: boolean
}

function RoomRow({ room, meetings, onEdit, onDelete, onCopy, copied }: RoomRowProps) {
  const me = useAuth().user?.sub ?? null
  const owner = ownerLabel(ownerKey(room, me))
  const recording = recordingLabel(room.recording_type, room.recording_trigger)

  // Fetches the room's calendar now instead of waiting for the next
  // scheduled sync. Only the room owner may do this.
  const syncCalendar = useMutation({
    mutationFn: async () => {
      const { data, response, error } = await apiClient.POST(
        '/v1/rooms/{room_name}/ics/sync',
        { params: { path: { room_name: room.name } } },
      )
      if (!response.ok || !data) {
        throw Object.assign(new Error('Calendar sync failed'), {
          detail: extractDetail(error),
        })
      }
      return data
    },
    onSuccess: (result) => {
      if (result.status === 'unchanged') {
        toast.info('Calendar is already up to date')
      } else {
        toast.success(
          `Calendar synced: ${result.events_found} event${result.events_found === 1 ? '' : 's'} for this room`,
        )
      }
    },
    onError: (err) => toast.error(messageFor(err, 'Calendar sync failed')),
  })
  return (
    <div
      className={cn(
        ROOM_GRID,
        'rf-row py-3.5 border-b border-border cursor-pointer relative',
      )}
    >
      <StatusDot status={meetings.length > 0 ? 'live' : 'idle'} size={7} />

      <div className="min-w-0 flex flex-col gap-[5px]">
        <div className="flex items-center gap-2.5 min-w-0 flex-wrap gap-y-1">
          <a
            href={roomUrl(room)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="font-mono text-[14.5px] font-semibold text-fg no-underline"
          >
            <span className="text-fg-muted font-medium">/</span>
            <span>{room.name}</span>
          </a>
          {room.ics_enabled && (
            <Pill icon={I.Calendar(10)} title="Calendar sync enabled">
              Calendar
            </Pill>
          )}
          {meetings.length > 0 && <LiveMeetings room={room} meetings={meetings} />}
        </div>

        <div className="flex items-center flex-wrap gap-y-[3px] gap-x-0 text-[11.5px] text-fg-muted font-sans">
          <span className="inline-flex items-center gap-[5px]">
            <span
              className="w-2 h-2 rounded-[2px] inline-block"
              style={{ background: PLATFORM_COLOR[room.platform] }}
            />
            {platformLabel(room.platform)}
          </span>

          {recording && (
            <>
              <Dot />
              <span className="inline-flex items-center gap-[5px]">
                {room.recording_type === 'cloud' ? I.Cloud(11) : I.Download(11)}
                {recording}
              </span>
            </>
          )}

          {room.zulip_auto_post && room.zulip_stream && (
            <>
              <Dot />
              <span className="inline-flex items-center gap-[5px] min-w-0">
                <span className="inline-flex items-center justify-center w-3 h-3 text-[9px] font-bold bg-[var(--gh-grey-5)] text-[var(--gh-off-white)] rounded-[2px] font-sans">
                  Z
                </span>
                <span className="font-mono text-[11px]">
                  {room.zulip_stream}
                  {room.zulip_topic && (
                    <>
                      <span className="text-[var(--gh-grey-3)] mx-1">›</span>
                      {room.zulip_topic}
                    </>
                  )}
                </span>
              </span>
            </>
          )}
        </div>
      </div>

      <span className={CELL}>
        {I.Users(12)} {roomModeLabel(room.room_mode)}
      </span>

      <span className={CELL} title={owner}>
        <span className="truncate">{owner}</span>
      </span>

      {/* undefined: a server that does not report it yet. null: never used. */}
      <span
        className={CELL}
        title={room.last_used_at ? new Date(room.last_used_at).toLocaleString() : undefined}
      >
        {room.last_used_at
          ? fmtAgo(room.last_used_at)
          : room.last_used_at === null
            ? 'Never'
            : '—'}
      </span>

      <div className="flex items-center justify-end gap-0.5">
        {copied && (
          <span className="text-status-ok text-[11.5px] font-mono font-semibold pr-1.5">
            Copied
          </span>
        )}
        <div className="flex gap-0.5">
          {room.ics_enabled && (
            <Button
              variant="ghost"
              size="iconSm"
              title="Force calendar sync"
              disabled={syncCalendar.isPending}
              className="disabled:opacity-50 disabled:pointer-events-none"
              onClick={(e) => {
                e.stopPropagation()
                syncCalendar.mutate()
              }}
            >
              <CalendarSyncIcon size={14} />
            </Button>
          )}
          {!copied && onCopy && (
            <Button
              variant="ghost"
              size="iconSm"
              title="Copy room URL"
              onClick={(e) => {
                e.stopPropagation()
                onCopy(room)
              }}
            >
              {I.Link(14)}
            </Button>
          )}
          <RowMenuTrigger
            items={[
              {
                label: 'Open room',
                icon: I.ExternalLink(14),
                onClick: () => openRoom(room),
              },
              {
                label: 'Copy URL',
                icon: I.Link(14),
                onClick: () => onCopy?.(room),
              },
              { separator: true },
              {
                label: 'Edit settings',
                icon: I.Edit(14),
                onClick: () => onEdit?.(room),
              },
              {
                label: 'Delete room',
                icon: I.Trash(14),
                onClick: () => onDelete?.(room),
                danger: true,
              },
            ]}
            label="Room options"
          />
        </div>
      </div>
    </div>
  )
}

const CELL =
  'inline-flex items-center gap-[5px] min-w-0 font-sans text-xs text-fg-muted'

function meetingTitle(meeting: Meeting) {
  const title = meeting.calendar_metadata?.title
  return typeof title === 'string' && title ? title : 'Meeting in progress'
}

/** What is happening in the room right now, and a way to end it. */
function LiveMeetings({ room, meetings }: { room: Room; meetings: Meeting[] }) {
  const { user } = useAuth()
  const endMeeting = useMeetingDeactivate()

  const participants = meetings.reduce((sum, m) => sum + (m.num_clients ?? 0), 0)
  const label =
    meetings.length === 1
      ? meetingTitle(meetings[0])
      : `${meetings.length} meetings in progress`

  // Ending is offered for a single meeting that nobody else is in, so a call
  // with people in it is not cut by a stray click. The server lets only the
  // room owner end it; everyone else sees the button disabled, with the
  // reason, instead of wondering where it is.
  const only = meetings.length === 1 ? meetings[0] : null
  const endable = (only?.num_clients ?? 0) < 2
  const isOwner = !!user?.sub && user.sub === room.user_id

  return (
    <span className="inline-flex items-center gap-1 min-w-0">
      <span className="inline-flex items-center gap-1.5 px-2 h-5 min-w-0 font-sans text-[11px] font-medium text-status-live bg-[var(--reflector-accent-tint)] border border-[color-mix(in_oklch,var(--status-live)_25%,transparent)] rounded-full">
        <StatusDot status="live" size={6} />
        <span className="truncate">{label}</span>
        <span className="text-fg-muted font-normal whitespace-nowrap">
          · {participants} {participants === 1 ? 'participant' : 'participants'}
        </span>
      </span>
      {endable && only && (
        <Button
          variant="danger"
          size="iconSm"
          className="h-5 w-5 disabled:opacity-40 disabled:cursor-not-allowed"
          title={
            isOwner
              ? 'End this meeting and stop any active recordings'
              : 'Only the owner of this room can end the meeting'
          }
          aria-label="End meeting"
          disabled={!isOwner || endMeeting.isPending}
          onClick={(e) => {
            e.stopPropagation()
            endMeeting.mutate(
              { roomName: room.name, meetingId: only.id },
              {
                onSuccess: () => toast.success('Meeting ended'),
                onError: (err) => toast.error(messageFor(err, 'Could not end the meeting')),
              },
            )
          }}
        >
          {I.Stop(10)}
        </Button>
      )}
    </span>
  )
}

function Pill({
  icon,
  title,
  children,
}: {
  icon?: ReactNode
  title?: string
  children: ReactNode
}) {
  return (
    <span
      title={title}
      className="inline-flex items-center gap-1 px-[7px] py-px h-[18px] font-sans text-[10.5px] font-medium text-fg-muted bg-muted border border-border rounded-full"
    >
      {icon}
      {children}
    </span>
  )
}

function Dot() {
  return <span className="mx-2.5 text-[var(--gh-grey-3)]">·</span>
}
