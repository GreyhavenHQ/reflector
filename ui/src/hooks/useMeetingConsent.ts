import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { apiClient } from '@/api/client'
import { readConsentAnswers, saveConsentAnswer } from '@/lib/recordingConsent'
import type { Meeting } from '@/hooks/useRoomMeetings'

type Params = {
  meetingId: string
  recordingType: Meeting['recording_type']
  skipConsent: boolean
}

export type MeetingConsent = {
  /** The participant still has to be asked whether the audio may be kept. */
  showConsentButton: boolean
  /** Recording is on and the participant knows (accepted, or consent is off). */
  showRecordingIndicator: boolean
  /** Sends the answer; resolves to false when it could not be saved. */
  submit: (consentGiven: boolean) => Promise<boolean>
}

/**
 * Recording consent for one meeting. Only cloud recordings are stored on the
 * server, so only those ask. Declining makes the pipeline delete the audio
 * after transcription.
 */
export function useMeetingConsent({ meetingId, recordingType, skipConsent }: Params): MeetingConsent {
  const [answers, setAnswers] = useState(readConsentAnswers)
  const [submitting, setSubmitting] = useState(false)

  const submit = useCallback(
    async (consentGiven: boolean) => {
      setSubmitting(true)
      try {
        const { response } = await apiClient.POST('/v1/meetings/{meeting_id}/consent', {
          params: { path: { meeting_id: meetingId } },
          body: { consent_given: consentGiven },
        })
        if (!response.ok) throw new Error(`Consent request failed (${response.status})`)
        setAnswers(saveConsentAnswer(meetingId, consentGiven))
        return true
      } catch (err) {
        console.error('Failed to submit recording consent:', err)
        toast.error('Could not save your answer. Please try again.')
        return false
      } finally {
        setSubmitting(false)
      }
    },
    [meetingId],
  )

  const requiresConsent = recordingType === 'cloud'
  return {
    showConsentButton: requiresConsent && !skipConsent && !answers.has(meetingId) && !submitting,
    showRecordingIndicator: requiresConsent && (skipConsent || answers.get(meetingId) === true),
    submit,
  }
}
