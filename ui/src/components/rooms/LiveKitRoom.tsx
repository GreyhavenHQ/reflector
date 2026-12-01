import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  LiveKitRoom as LKRoom,
  PreJoin,
  RoomAudioRenderer,
  VideoConference,
  type LocalUserChoices,
} from '@livekit/components-react'
import '@livekit/components-styles'
import { useAuth } from '@/auth/AuthContext'
import {
  useRoomJoinMeeting,
  type Meeting,
  type RoomDetails,
} from '@/hooks/useRoomMeetings'
import { useMeetingConsent } from '@/hooks/useMeetingConsent'
import { RecordingConsentOverlay } from './RecordingConsent'
import { RoomError, RoomLoading } from './roomChrome'

type Props = {
  roomName: string
  meeting: Meeting
  room: RoomDetails
}

// LiveKit's `DisconnectReason` values. `livekit-client` is only a transitive
// dependency of the components package, so its enum cannot be imported here.
const DISCONNECT_CLIENT_INITIATED = 1
const DISCONNECT_MESSAGES: Record<number, string> = {
  2: 'You joined this meeting from another tab or device.',
  3: 'The meeting server is restarting. Try again in a moment.',
  4: 'You were removed from the meeting.',
  5: 'The meeting has ended.',
  10: 'The meeting has ended.',
}
const CONNECTION_LOST_MESSAGE =
  'The connection to the meeting was lost. Check your network and try again.'

/**
 * Parse the `room_url` returned by the backend. It arrives shaped like
 *   ws://host:7880?room=<name>&token=<jwt>
 * The LiveKit SDK wants the three pieces separately.
 */
function parseLiveKitUrl(roomUrl: string): {
  serverUrl: string
  roomName: string | null
  token: string | null
} {
  try {
    const url = new URL(roomUrl)
    const token = url.searchParams.get('token')
    const lkRoom = url.searchParams.get('room')
    url.searchParams.delete('token')
    url.searchParams.delete('room')
    const serverUrl = url.toString().replace(/[?/]+$/, '')
    return { serverUrl, roomName: lkRoom, token }
  } catch {
    return { serverUrl: roomUrl, roomName: null, token: null }
  }
}

export function LiveKitRoom({ roomName, meeting, room }: Props) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const join = useRoomJoinMeeting()
  const [userChoices, setUserChoices] = useState<LocalUserChoices | null>(null)
  const [joined, setJoined] = useState<Meeting | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Set when the call ends for any reason other than the user leaving.
  const [dropped, setDropped] = useState<string | null>(null)
  const droppedRef = useRef(false)
  const consent = useMeetingConsent({
    meetingId: meeting.id,
    recordingType: meeting.recording_type,
    skipConsent: room.skip_consent,
  })

  const storageKey = `livekit-username-${roomName}`
  const defaultUsername = (() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(storageKey)
      if (saved) return saved
    }
    return user?.name || user?.email?.split('@')[0] || ''
  })()

  // Call the backend /join endpoint once the PreJoin form is submitted —
  // no point burning a token if the user might back out at the device screen.
  useEffect(() => {
    if (!userChoices) return
    let cancelled = false
    join
      .mutateAsync({
        roomName,
        meetingId: meeting.id,
        displayName: userChoices.username || user?.name || user?.email || undefined,
      })
      .then((m) => {
        if (!cancelled) setJoined(m)
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to join meeting')
        }
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userChoices, meeting.id, roomName])

  const handlePreJoinSubmit = useCallback(
    (choices: LocalUserChoices) => {
      if (choices.username) {
        try {
          window.localStorage.setItem(storageKey, choices.username)
        } catch {
          // non-fatal
        }
      }
      setUserChoices(choices)
    },
    [storageKey],
  )

  const handleDisconnected = useCallback(
    (reason?: number) => {
      if (droppedRef.current) return
      if (reason === DISCONNECT_CLIENT_INITIATED) {
        navigate('/browse')
        return
      }
      // Dropped, kicked or never connected: say so instead of leaving the page.
      droppedRef.current = true
      setDropped(
        (reason !== undefined && DISCONNECT_MESSAGES[reason]) || CONNECTION_LOST_MESSAGE,
      )
    },
    [navigate],
  )

  const handleRetry = useCallback(() => {
    // Back to the device screen; submitting it asks the backend for a new token.
    droppedRef.current = false
    setDropped(null)
    setJoined(null)
    setUserChoices(null)
  }, [])

  if (error) {
    return <RoomError message={error} onLeave={() => navigate('/browse')} />
  }

  if (dropped) {
    return (
      <RoomError
        message={dropped}
        onRetry={handleRetry}
        onLeave={() => navigate('/browse')}
      />
    )
  }

  if (!userChoices) {
    return (
      <div
        data-lk-theme="default"
        className="fixed inset-0 bg-[var(--gh-off-black)] flex items-center justify-center"
      >
        <PreJoin
          defaults={{
            username: defaultUsername,
            audioEnabled: true,
            videoEnabled: true,
          }}
          onSubmit={handlePreJoinSubmit}
          userLabel="Display name"
        />
      </div>
    )
  }

  if (!joined) return <RoomLoading label="Connecting to meeting…" />

  const { serverUrl, roomName: lkRoomName, token } = parseLiveKitUrl(joined.room_url)

  if (!token || !lkRoomName) {
    return (
      <RoomError
        message={!token ? 'No access token received from server' : 'No room name received from server'}
        onLeave={() => navigate('/browse')}
      />
    )
  }

  return (
    <div
      data-lk-theme="default"
      className="fixed inset-0 bg-black"
    >
      <LKRoom
        serverUrl={serverUrl}
        token={token}
        connect
        audio={userChoices.audioEnabled}
        video={userChoices.videoEnabled}
        onDisconnected={handleDisconnected}
        style={{ height: '100%' }}
      >
        <VideoConference />
        <RoomAudioRenderer />
      </LKRoom>
      <RecordingConsentOverlay consent={consent} />
    </div>
  )
}
