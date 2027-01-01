import { Button } from '@/components/ui/button'
import { responseErrorMessage } from '@/lib/http/schema'

export function QueryError({
  error,
  onRetry,
}: {
  error: Error
  onRetry: () => void
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-center gap-3 py-3 whitespace-normal text-destructive"
    >
      {responseErrorMessage(error)}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onRetry()}
      >
        重试
      </Button>
    </div>
  )
}
