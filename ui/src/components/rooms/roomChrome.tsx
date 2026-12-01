import { Button } from '@/components/ui/primitives'

export function RoomLoading({ label }: { label: string }) {
  return (
    <div className="fixed inset-0 bg-bg flex items-center justify-center text-fg-muted font-sans text-sm">
      {label}
    </div>
  )
}

export function RoomError({
  message,
  onLeave,
  onRetry,
}: {
  message: string
  onLeave: () => void
  /** When set, offers a "Try again" button next to the way out. */
  onRetry?: () => void
}) {
  return (
    <div className="fixed inset-0 bg-bg flex items-center justify-center flex-col gap-3.5 font-sans">
      <p className="m-0 text-destructive text-[15px] max-w-[380px] text-center">
        {message}
      </p>
      <div className="flex items-center gap-2">
        {onRetry && (
          <Button variant="primary" size="sm" onClick={onRetry}>
            Try again
          </Button>
        )}
        <Button variant="outline" size="sm" onClick={onLeave}>
          Back to browse
        </Button>
      </div>
    </div>
  )
}
