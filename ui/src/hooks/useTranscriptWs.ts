import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { getFreshAccessToken } from '@/api/client'
import type { components } from '@/api/schema'
import {
  participantsKey,
  topicsKey,
  transcriptKey,
  waveformKey,
} from './useTranscript'

type Transcript = components['schemas']['GetTranscriptWithParticipants']
type Topic = components['schemas']['GetTranscriptTopic']

const MAX_RETRIES = 10

function getReconnectDelayMs(retryIndex: number) {
  return Math.min(1000 * Math.pow(2, retryIndex), 30_000)
}

type LiveHandler = (text: string, translation: string) => void

type Options = {
  onLiveText?: LiveHandler
  enabled?: boolean
}

export function useTranscriptWs(id: string | undefined, opts: Options = {}) {
  const queryClient = useQueryClient()
  const onLiveRef = useRef(opts.onLiveText)
  const enabled = opts.enabled ?? true

  useEffect(() => {
    onLiveRef.current = opts.onLiveText
  }, [opts.onLiveText])

  useEffect(() => {
    if (!id || !enabled) return
    // All of this belongs to one run of the effect. Kept in a shared ref, a
    // run that was cancelled while it waited for a token would see the next
    // run's "alive" and open a second socket.
    let alive = true
    let socket: WebSocket | null = null
    let retries = 0
    let reconnectTimer: number | undefined

    const connect = async () => {
      if (!alive) return
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      const url = `${proto}//${window.location.host}/v1/transcripts/${id}/events`
      const token = await getFreshAccessToken()
      if (!alive) return
      const subprotocols: string[] = ['bearer']
      if (token) subprotocols.push(token)
      let ws: WebSocket
      try {
        ws = new WebSocket(url, subprotocols)
      } catch (err) {
        console.error('WS construct failed', err)
        return
      }
      socket = ws

      ws.onopen = () => {
        retries = 0
      }

      ws.onmessage = (ev) => {
        let msg: { event?: string; data?: unknown }
        try {
          msg = JSON.parse(ev.data as string)
        } catch {
          return
        }
        if (!msg?.event) return
        dispatch(msg as { event: string; data: unknown })
      }

      ws.onerror = () => {
        // error handled by onclose retry
      }

      ws.onclose = () => {
        if (socket === ws) socket = null
        if (!alive) return
        if (retries >= MAX_RETRIES) return
        const delay = getReconnectDelayMs(retries)
        retries += 1
        reconnectTimer = window.setTimeout(() => void connect(), delay)
      }
    }

    const dispatch = ({ event, data }: { event: string; data: unknown }) => {
      switch (event) {
        case 'STATUS': {
          const next = (data as { value?: Transcript['status'] })?.value
          // A status we already show changes nothing: do not fetch it all again.
          const known = queryClient.getQueryData<Transcript>(transcriptKey(id))
          if (next && next !== known?.status) {
            queryClient.setQueryData<Transcript | undefined>(
              transcriptKey(id),
              (prev) => (prev ? { ...prev, status: next } : prev),
            )
            queryClient.invalidateQueries({ queryKey: transcriptKey(id) })
            if (next === 'ended' || next === 'error') {
              queryClient.invalidateQueries({ queryKey: topicsKey(id) })
              queryClient.invalidateQueries({ queryKey: waveformKey(id) })
              queryClient.invalidateQueries({ queryKey: participantsKey(id) })
            }
          }
          return
        }
        case 'FINAL_TITLE': {
          const title = (data as { title?: string })?.title
          if (typeof title !== 'string') return
          // Skip replay on terminal transcripts — the GET response is the
          // source of truth (includes user edits). Only apply during the
          // processing → ended transition.
          const current = queryClient.getQueryData<Transcript>(transcriptKey(id))
          const status = current?.status
          if (status === 'ended' || status === 'error') return
          queryClient.setQueryData<Transcript | undefined>(
            transcriptKey(id),
            (prev) => (prev ? { ...prev, title } : prev),
          )
          return
        }
        case 'FINAL_LONG_SUMMARY': {
          const long_summary = (data as { long_summary?: string })?.long_summary
          if (typeof long_summary !== 'string') return
          const current = queryClient.getQueryData<Transcript>(transcriptKey(id))
          const status = current?.status
          if (status === 'ended' || status === 'error') return
          queryClient.setQueryData<Transcript | undefined>(
            transcriptKey(id),
            (prev) => (prev ? { ...prev, long_summary } : prev),
          )
          return
        }
        case 'DURATION': {
          const duration = (data as { duration?: number })?.duration
          if (typeof duration === 'number') {
            queryClient.setQueryData<Transcript | undefined>(
              transcriptKey(id),
              (prev) => (prev ? { ...prev, duration } : prev),
            )
          }
          return
        }
        case 'WAVEFORM': {
          const waveform = (data as { waveform?: number[] })?.waveform
          if (Array.isArray(waveform)) {
            queryClient.setQueryData(waveformKey(id), { data: waveform })
          }
          return
        }
        case 'TOPIC': {
          // On connect the server replays the topic events it has stored. For
          // a finished transcript the fetched topics are already the truth,
          // and refetching them once per replayed event is wasted work.
          const status = queryClient.getQueryData<Transcript>(transcriptKey(id))?.status
          if (status === 'ended' || status === 'error') return
          const topic = data as Topic
          queryClient.setQueryData<Topic[] | undefined>(
            topicsKey(id),
            (prev) => {
              if (!prev) return [topic]
              const existing = prev.findIndex((x) => x.id === topic.id)
              if (existing >= 0) {
                const next = prev.slice()
                next[existing] = topic
                return next
              }
              return [...prev, topic]
            },
          )
          // Ensure we reconcile with server ordering (the backend replays
          // stored TOPIC events on WS connect — dedupe alone isn't enough
          // if the server emits refined titles later).
          queryClient.invalidateQueries({ queryKey: topicsKey(id) })
          return
        }
        case 'TRANSCRIPT': {
          const text = (data as { text?: string })?.text ?? ''
          const translation = (data as { translation?: string })?.translation ?? ''
          onLiveRef.current?.(text, translation)
          return
        }
        default:
          return
      }
    }

    void connect()

    return () => {
      alive = false
      window.clearTimeout(reconnectTimer)
      // Also when it is still connecting, or it would stay open for good.
      socket?.close()
      socket = null
    }
  }, [id, queryClient, enabled])
}
