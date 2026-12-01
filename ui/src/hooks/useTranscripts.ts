import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/api/client'
import type { components, paths } from '@/api/schema'
import type { TranscriptRowData, TranscriptSource, TranscriptStatus } from '@/lib/types'

type ApiStatus = components['schemas']['SearchResult']['status']

const STATUS_TO_ROW: Record<ApiStatus, TranscriptStatus> = {
  idle: 'idle',
  uploaded: 'uploading',
  recording: 'live',
  processing: 'processing',
  error: 'failed',
  ended: 'ended',
}

type SourceKind = components['schemas']['SourceKind']

function mapSource(kind: SourceKind): TranscriptSource {
  if (kind === 'file') return 'upload'
  return kind
}

function composeLang(src?: string | null, tgt?: string | null): string {
  if (src && tgt && src !== tgt) return `${src}→${tgt}`
  return src ?? ''
}

function snippetOf(snippets?: string[] | null): string | null {
  if (!snippets || snippets.length === 0) return null
  return snippets[0] ?? null
}

// Backend stores duration in milliseconds (see server/.../file_pipeline.py: `{"duration": duration_ms}`),
// despite SearchResult's schema description saying "seconds". Normalize to whole seconds here.
function toSeconds(ms: number | null | undefined): number {
  if (!ms) return 0
  return Math.round(ms / 1000)
}

function normalizeSearchResult(r: components['schemas']['SearchResult']): TranscriptRowData {
  return {
    id: r.id,
    title: r.title ?? '',
    status: STATUS_TO_ROW[r.status],
    source: mapSource(r.source_kind),
    room: r.room_name ?? null,
    date: r.created_at,
    duration: toSeconds(r.duration),
    speakers: r.speaker_count ?? 0,
    lang: '',
    tags: [],
    snippet: snippetOf(r.search_snippets),
    error_message: null,
  }
}

function normalizeListItem(r: components['schemas']['GetTranscriptMinimal']): TranscriptRowData {
  return {
    id: r.id,
    title: r.title ?? r.name ?? '',
    status: STATUS_TO_ROW[r.status],
    source: mapSource(r.source_kind),
    room: r.room_name ?? null,
    date: r.created_at,
    duration: toSeconds(r.duration),
    speakers: r.speaker_count ?? 0,
    lang: composeLang(r.source_language, r.target_language),
    tags: [],
    snippet: null,
    error_message: null,
  }
}

type SearchParams = NonNullable<paths['/v1/transcripts/search']['get']['parameters']['query']>
type ListParams = NonNullable<paths['/v1/transcripts']['get']['parameters']['query']>

export type TranscriptListResult = {
  items: TranscriptRowData[]
  total: number
}

export type TranscriptSort = 'newest' | 'oldest' | 'longest'

const ACTIVE_ROWS_POLL_MS = 5000

type UseTranscriptsArgs = {
  query: string
  page: number
  pageSize: number
  sourceKind?: 'live' | 'file' | 'room'
  roomId?: string | null
  includeDeleted?: boolean
  /** Keep only transcripts created in the last this-many days. */
  sinceDays?: number | null
  sort?: TranscriptSort
}

/**
 * Start of the local day `days` days ago.
 *
 * Rounded to the day on purpose: the value is part of the query key, and a
 * cutoff taken from the current millisecond would be a new key on every
 * render, which refetches the list without end.
 */
function startOfDayDaysAgo(days: number): string {
  const cutoff = new Date()
  cutoff.setHours(0, 0, 0, 0)
  cutoff.setDate(cutoff.getDate() - days)
  return cutoff.toISOString()
}

// The server sorts, so the order holds across pages. Sorting the rows of one
// page here would only reorder that page.
const SORT_PARAMS = {
  newest: { sort_by: 'created_at', sort_order: 'desc' },
  oldest: { sort_by: 'created_at', sort_order: 'asc' },
  longest: { sort_by: 'duration', sort_order: 'desc' },
} as const satisfies Record<
  TranscriptSort,
  Pick<ListParams & SearchParams, 'sort_by' | 'sort_order'>
>

export function useTranscripts({
  query,
  page,
  pageSize,
  sourceKind,
  roomId,
  includeDeleted,
  sinceDays,
  sort = 'newest',
}: UseTranscriptsArgs) {
  const q = query.trim()
  const sinceIso = sinceDays && sinceDays > 0 ? startOfDayDaysAgo(sinceDays) : null

  const useSearchEndpoint = q.length > 0 || !!includeDeleted

  return useQuery<TranscriptListResult>({
    queryKey: [
      'transcripts',
      { q, page, pageSize, sourceKind, roomId, includeDeleted, sinceIso, sort },
    ],
    queryFn: async () => {
      if (useSearchEndpoint) {
        const params: SearchParams = {
          q,
          limit: pageSize,
          offset: (page - 1) * pageSize,
          ...SORT_PARAMS[sort],
        }
        if (sourceKind) params.source_kind = sourceKind
        if (roomId) params.room_id = roomId
        if (includeDeleted) params.include_deleted = true
        if (sinceIso) params.from = sinceIso
        const { data, response } = await apiClient.GET('/v1/transcripts/search', {
          params: { query: params },
        })
        if (!response.ok || !data) {
          throw Object.assign(new Error('Search failed'), { status: response.status })
        }
        return {
          items: data.results.map(normalizeSearchResult),
          total: data.total,
        }
      }
      const params: ListParams = {
        page,
        size: pageSize,
        ...SORT_PARAMS[sort],
      }
      if (sourceKind) params.source_kind = sourceKind
      if (roomId) params.room_id = roomId
      // The server applies the date range, so the total and the pages cover
      // the whole range and not only the rows of this page.
      if (sinceIso) params.from = sinceIso
      const { data, response } = await apiClient.GET('/v1/transcripts', {
        params: { query: params },
      })
      if (!response.ok || !data) {
        throw Object.assign(new Error('List failed'), { status: response.status })
      }
      const items = data.items.map(normalizeListItem)
      return {
        items,
        total: data.total ?? items.length,
      }
    },
    placeholderData: (prev) => prev,
    // Rows that are still being worked on change without any user action.
    // The user's own transcripts are refreshed by pushed events (see
    // useUserEvents); this poll also covers other people's transcripts in
    // shared rooms, and a dropped connection.
    refetchInterval: (query) =>
      query.state.data?.items.some(
        (t) => t.status === 'processing' || t.status === 'uploading',
      )
        ? ACTIVE_ROWS_POLL_MS
        : false,
  })
}
