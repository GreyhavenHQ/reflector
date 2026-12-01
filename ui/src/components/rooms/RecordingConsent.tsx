import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/primitives'
import type { MeetingConsent } from '@/hooks/useMeetingConsent'

// Below the guest banner (48px) and clear of the platforms' own top bars.
const OVERLAY_POSITION = 'fixed top-14 left-2 z-[1000]'

type PromptProps = {
  onAnswer: (consentGiven: boolean) => void
  onDismiss: () => void
}

/** The consent question. Escape dismisses it without answering. */
export function ConsentPrompt({ onAnswer, onDismiss }: PromptProps) {
  const [acceptButton, setAcceptButton] = useState<HTMLButtonElement | null>(null)

  // Focus the dialog: the meeting iframe otherwise keeps the keyboard, and
  // Escape would never reach us.
  useEffect(() => {
    acceptButton?.focus()
  }, [acceptButton])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onDismiss])

  return (
    <div
      role="dialog"
      aria-label="Recording consent"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-[1100] w-[min(440px,calc(100vw-32px))] bg-card text-fg border border-border rounded-md shadow-md p-5 font-sans flex flex-col gap-4 items-center"
    >
      <p className="m-0 text-sm font-medium text-center">
        Can we have your permission to store this meeting's audio recording on our servers?
      </p>
      <div className="flex gap-3 justify-center flex-wrap">
        <Button variant="ghost" size="sm" onClick={() => onAnswer(false)}>
          No, delete after transcription
        </Button>
        <Button ref={setAcceptButton} variant="primary" size="sm" onClick={() => onAnswer(true)}>
          Yes, store the audio
        </Button>
      </div>
    </div>
  )
}

export function RecordingIndicator() {
  return (
    <div
      role="status"
      className={`${OVERLAY_POSITION} flex items-center gap-2 bg-destructive text-destructive-fg px-3 py-1.5 rounded-md text-[13px] font-medium font-sans`}
    >
      <span className="w-2 h-2 rounded-full bg-current" />
      Recording
    </div>
  )
}

/**
 * Consent button, recording indicator and the prompt, floating over a meeting.
 * Used where the platform has no toolbar we can add to (LiveKit, Whereby).
 */
export function RecordingConsentOverlay({ consent }: { consent: MeetingConsent }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      {consent.showConsentButton && (
        <Button
          variant="primary"
          size="sm"
          className={`${OVERLAY_POSITION} shadow-md`}
          onClick={() => setOpen(true)}
        >
          Meeting is being recorded
        </Button>
      )}
      {consent.showRecordingIndicator && <RecordingIndicator />}
      {open && consent.showConsentButton && (
        <ConsentPrompt
          onAnswer={(given) => {
            setOpen(false)
            void consent.submit(given)
          }}
          onDismiss={() => setOpen(false)}
        />
      )}
    </>
  )
}
