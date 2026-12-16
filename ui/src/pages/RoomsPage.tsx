import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { AppShell } from '@/components/layout/AppShell'
import { RoomsSidebar } from '@/components/layout/RoomsSidebar'
import { NewTranscriptDialog } from '@/components/shared/NewTranscriptDialog'
import { Button } from '@/components/ui/primitives'
import { I } from '@/components/icons'
import {
  NO_COLUMN_FILTERS,
  RoomsTable,
  RoomsTableHeader,
  matchesColumnFilters,
  type ColumnFilters,
} from '@/components/rooms/RoomsTable'
import { RoomFormDialog, type RoomFormPayload } from '@/components/rooms/RoomFormDialog'
import { DeleteRoomDialog } from '@/components/rooms/DeleteRoomDialog'
import { apiClient } from '@/api/client'
import { extractDetail, messageFor } from '@/lib/apiErrors'
import { appUrl } from '@/lib/basePath'
import { useAuth } from '@/auth/AuthContext'
import {
  ACTIVE_MEETINGS_KEY,
  useActiveMeetingsByRoom,
} from '@/hooks/useRoomMeetings'
import type { components } from '@/api/schema'
import type { RoomsFilter } from '@/lib/types'

type Room = components['schemas']['RoomDetails']

const EMPTY_ROOMS: Room[] = []


function matchesFilter(room: Room, filter: RoomsFilter, live: boolean) {
  if (filter.kind === 'all') return true
  if (filter.kind === 'scope')
    return filter.value === 'mine' ? !room.is_shared : room.is_shared
  if (filter.kind === 'status') {
    if (filter.value === 'active') return live
    if (filter.value === 'calendar') return room.ics_enabled
  }
  return true
}

/** Most recently used first; rooms never used keep their order, at the end. */
function byLastUse(a: Room, b: Room) {
  const time = (room: Room) => (room.last_used_at ? Date.parse(room.last_used_at) : 0)
  return time(b) - time(a)
}

function titleFor(filter: RoomsFilter) {
  if (filter.kind === 'all') return 'Rooms'
  if (filter.kind === 'scope')
    return filter.value === 'mine' ? 'My rooms' : 'Shared rooms'
  if (filter.kind === 'status') {
    if (filter.value === 'active') return 'Active rooms'
    if (filter.value === 'calendar') return 'Calendar-linked rooms'
  }
  return 'Rooms'
}

export function RoomsPage() {
  const queryClient = useQueryClient()
  const me = useAuth().user?.sub ?? null
  const [filter, setFilter] = useState<RoomsFilter>({ kind: 'all', value: null })
  const [columnFilters, setColumnFilters] = useState<ColumnFilters>(NO_COLUMN_FILTERS)
  const [collapsed, setCollapsed] = useState(false)
  const [search, setSearch] = useState('')
  const [formRoom, setFormRoom] = useState<Room | null | 'new'>(null)
  const [deleteRoom, setDeleteRoom] = useState<Room | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [newOpen, setNewOpen] = useState(false)

  const roomsQuery = useQuery({
    queryKey: ['rooms', 'all'],
    queryFn: async () => {
      const { data, response } = await apiClient.GET('/v1/rooms', {
        params: { query: { page: 1, size: 100 } as never },
      })
      if (!response.ok || !data) throw new Error('Failed to load rooms')
      return (data as { items: Room[] }).items
    },
  })

  const rooms = roomsQuery.data ?? EMPTY_ROOMS

  const roomNames = useMemo(() => rooms.map((r) => r.name), [rooms])
  const activeMeetings = useActiveMeetingsByRoom(roomNames)
  const activeCount = rooms.filter((r) => r.name in activeMeetings).length

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    return rooms.filter((r) => {
      if (!matchesFilter(r, filter, r.name in activeMeetings)) return false
      if (!matchesColumnFilters(r, columnFilters, me)) return false
      if (q && !r.name.toLowerCase().includes(q)) return false
      return true
    })
  }, [rooms, filter, columnFilters, search, activeMeetings, me])

  const mine = filtered.filter((r) => !r.is_shared)
  // Shared rooms are many and mostly someone else's: show the ones in use first.
  const shared = filtered.filter((r) => r.is_shared).sort(byLastUse)
  const onlyShared = filter.kind === 'scope' && filter.value === 'shared'

  const createRoom = useMutation({
    mutationFn: async (body: RoomFormPayload) => {
      const { data, response, error } = await apiClient.POST('/v1/rooms', {
        body: body as never,
      })
      if (!response.ok || !data) {
        throw Object.assign(new Error('Could not create room'), {
          status: response.status,
          detail: extractDetail(error),
        })
      }
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rooms'] })
      toast.success('Room created')
      setFormRoom(null)
    },
    onError: (err) => toast.error(messageFor(err, 'Create failed')),
  })

  const updateRoom = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: RoomFormPayload }) => {
      const { name: _name, ...updatable } = patch
      const { data, response, error } = await apiClient.PATCH('/v1/rooms/{room_id}', {
        params: { path: { room_id: id } },
        body: updatable as never,
      })
      if (!response.ok || !data) {
        throw Object.assign(new Error('Could not update room'), {
          status: response.status,
          detail: extractDetail(error),
        })
      }
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rooms'] })
      toast.success('Room updated')
      setFormRoom(null)
    },
    onError: (err) => toast.error(messageFor(err, 'Update failed')),
  })

  const destroyRoom = useMutation({
    mutationFn: async (id: string) => {
      const { response } = await apiClient.DELETE('/v1/rooms/{room_id}', {
        params: { path: { room_id: id } },
      })
      if (!response.ok) throw new Error('Could not delete room')
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rooms'] })
      toast.success('Room deleted')
      setDeleteRoom(null)
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Delete failed'),
  })

  const handleSave = async (patch: RoomFormPayload) => {
    if (formRoom && formRoom !== 'new') {
      await updateRoom.mutateAsync({ id: formRoom.id, patch })
    } else {
      await createRoom.mutateAsync(patch)
    }
  }

  const handleCopy = (r: Room) => {
    navigator.clipboard.writeText(appUrl(r.name)).then(
      () => {
        setCopiedId(r.id)
        setTimeout(
          () => setCopiedId((prev) => (prev === r.id ? null : prev)),
          1500,
        )
      },
      () => toast.error('Could not copy'),
    )
  }

  const showBothSections = filter.kind === 'all'

  return (
    <AppShell
      title={titleFor(filter)}
      sidebar={
        <RoomsSidebar
          filter={filter}
          onFilter={setFilter}
          rooms={rooms}
          activeCount={activeCount}
          collapsed={collapsed}
          onToggle={() => setCollapsed((v) => !v)}
          onNewRecording={() => setNewOpen(true)}
        />
      }
    >
      <div className="flex flex-col bg-card border border-border rounded-lg overflow-hidden shadow-xs">
        <div className="flex items-center gap-3.5 px-5 py-3.5 border-b border-border bg-card font-sans">
          <span className="text-fg font-semibold text-[13px]">
            {filtered.length} {filtered.length === 1 ? 'room' : 'rooms'}
          </span>
          <div className="ml-1 inline-flex items-center gap-2 h-[30px] px-2.5 bg-bg border border-border rounded-md w-80 max-w-[40%]">
            <span className="text-fg-muted inline-flex">
              {I.Search(13)}
            </span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search rooms, streams, topics…"
              className="border-none outline-none bg-transparent font-sans text-[12.5px] text-fg flex-1"
            />
          </div>
          <div className="flex-1" />
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              queryClient.invalidateQueries({ queryKey: ['rooms'] })
              queryClient.invalidateQueries({ queryKey: ACTIVE_MEETINGS_KEY })
            }}
          >
            {I.Refresh(13)} Refresh
          </Button>
          <Button variant="primary" size="sm" onClick={() => setFormRoom('new')}>
            {I.Plus(13)} New room
          </Button>
        </div>

        <div className="overflow-y-auto">
          {!roomsQuery.isLoading && (
            <RoomsTableHeader
              rooms={rooms}
              filters={columnFilters}
              onChange={setColumnFilters}
            />
          )}
          {roomsQuery.isLoading ? (
            <div className="p-8 text-center text-fg-muted">
              Loading…
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-6 py-20 text-center text-fg-muted font-sans">
              <div
                className="w-12 h-12 rounded-full bg-muted inline-flex items-center justify-center mb-3"
                style={{ color: 'var(--gh-grey-4)' }}
              >
                {I.Door(22)}
              </div>
              <div className="font-serif text-lg font-semibold text-fg">
                {search ? `No rooms match “${search}”` : 'No rooms match this filter'}
              </div>
              <div className="text-[13px] max-w-[360px] mx-auto mt-2">
                {search
                  ? 'Try a different term, or clear the search.'
                  : 'Clear the filters, or create a new room to get started.'}
              </div>
            </div>
          ) : showBothSections ? (
            <>
              {mine.length > 0 && (
                <Section label="My rooms" count={mine.length}>
                  <RoomsTable
                    rooms={mine}
                    onEdit={setFormRoom}
                    onDelete={setDeleteRoom}
                    activeMeetings={activeMeetings}
                    onCopy={handleCopy}
                    copiedId={copiedId}
                  />
                </Section>
              )}
              {shared.length > 0 && (
                <Section label="Shared rooms" count={shared.length}>
                  <RoomsTable
                    rooms={shared}
                    onEdit={setFormRoom}
                    onDelete={setDeleteRoom}
                    activeMeetings={activeMeetings}
                    onCopy={handleCopy}
                    copiedId={copiedId}
                  />
                </Section>
              )}
            </>
          ) : (
            <Section label={titleFor(filter)} count={filtered.length}>
              <RoomsTable
                rooms={onlyShared ? shared : filtered}
                onEdit={setFormRoom}
                onDelete={setDeleteRoom}
                activeMeetings={activeMeetings}
                onCopy={handleCopy}
                copiedId={copiedId}
              />
            </Section>
          )}
        </div>
      </div>

      {formRoom !== null && (
        <RoomFormDialog
          room={formRoom === 'new' ? null : formRoom}
          onClose={() => setFormRoom(null)}
          onSave={handleSave}
          saving={createRoom.isPending || updateRoom.isPending}
        />
      )}

      {deleteRoom && (
        <DeleteRoomDialog
          name={deleteRoom.name}
          onClose={() => setDeleteRoom(null)}
          onConfirm={() => destroyRoom.mutate(deleteRoom.id)}
          loading={destroyRoom.isPending}
        />
      )}

      {newOpen && <NewTranscriptDialog onClose={() => setNewOpen(false)} />}
    </AppShell>
  )
}

function Section({
  label,
  count,
  children,
}: {
  label: string
  count: number
  children: React.ReactNode
}) {
  return (
    <div>
      <div className="flex items-baseline gap-2.5 px-5 pt-[18px] pb-2.5 font-sans">
        <span className="font-serif text-[15px] font-semibold text-fg tracking-[-0.005em]">
          {label}
        </span>
        <span className="font-mono text-[11px] text-fg-muted">
          {count} {count === 1 ? 'room' : 'rooms'}
        </span>
      </div>
      {children}
    </div>
  )
}
