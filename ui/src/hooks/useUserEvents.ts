import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { getFreshAccessToken } from '@/api/client'
import type { operations } from '@/api/schema'
import { useAuth } from '@/auth/AuthContext'
import { transcriptKey } from './useTranscript'

type UserEvent =
  operations['v1_user_get_websocket_events']['responses'][200]['content']['application/json']

// Several events arrive together when a transcript finishes (status, title,
// duration): wait a moment so the list is fetched once.
const LIST_REFRESH_DELAY_MS = 300
const MAX_RECONNECT_DELAY_MS = 30_000
// The login token can become available a moment after the page reports the
// user as signed in.
const TOKEN_WAIT_MS = 1000

/**
 * Keeps transcript lists current without a reload.
 *
 * The backend pushes an event to each signed-in user whenever one of their
 * transcripts is created, deleted, restored or changes status, title or
 * duration. One connection for the whole app; every event refreshes the lists
 * and the transcript it names. Events only cover the user's own transcripts.
 */
export function useUserEvents() {
  const { authenticated, mode } = useAuth()
  const queryClient = useQueryClient()

  useEffect(() => {
    // Events are per user: without a login there is nothing to listen to.
    if (!authenticated || mode === 'none') return

    let alive = true
    let socket: WebSocket | null = null
    let retries = 0
    let connectedBefore = false
    let reconnectTimer: number | undefined
    let listTimer: number | undefined

    const refreshLists = () => {
      window.clearTimeout(listTimer)
      listTimer = window.setTimeout(() => {
        void queryClient.invalidateQueries({ queryKey: ['transcripts'] })
      }, LIST_REFRESH_DELAY_MS)
    }

    const reconnectIn = (delayMs: number) => {
      window.clearTimeout(reconnectTimer)
      reconnectTimer = window.setTimeout(() => void connect(), delayMs)
    }

    const connect = async () => {
      if (!alive) return
      // Ask for a token on every attempt: it is renewed during a session, and
      // the backend only checks it when the connection opens.
      const token = await getFreshAccessToken()
      if (!alive) return
      if (!token) {
        reconnectIn(TOKEN_WAIT_MS)
        return
      }

      const scheme = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      let ws: WebSocket
      try {
        ws = new WebSocket(`${scheme}//${window.location.host}/v1/events`, [
          'bearer',
          token,
        ])
      } catch {
        reconnectIn(MAX_RECONNECT_DELAY_MS)
        return
      }
      socket = ws

      ws.onopen = () => {
        retries = 0
        // Whatever happened while the connection was down was not delivered.
        if (connectedBefore) refreshLists()
        connectedBefore = true
      }

      ws.onmessage = (message) => {
        let event: UserEvent
        try {
          event = JSON.parse(message.data as string) as UserEvent
        } catch {
          return
        }
        const id = event?.data?.id
        if (!id) return
        refreshLists()
        void queryClient.invalidateQueries({
          queryKey: transcriptKey(id),
          exact: true,
        })
      }

      ws.onclose = () => {
        if (socket === ws) socket = null
        if (!alive) return
        // Never give up: a laptop that slept for hours should catch up again.
        reconnectIn(Math.min(1000 * 2 ** retries, MAX_RECONNECT_DELAY_MS))
        retries += 1
      }
    }

    void connect()

    return () => {
      alive = false
      window.clearTimeout(reconnectTimer)
      window.clearTimeout(listTimer)
      const ws = socket
      socket = null
      if (!ws) return
      ws.onmessage = null
      ws.onclose = null
      if (ws.readyState === WebSocket.CONNECTING) ws.onopen = () => ws.close()
      else ws.close()
    }
  }, [authenticated, mode, queryClient])
}
