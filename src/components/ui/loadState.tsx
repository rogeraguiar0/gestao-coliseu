import { LoaderCircle, RefreshCw } from "lucide-react"
import Alert from "./alert"
import Button from "./button"
import type { LoadStateProps } from "../../types/ui"

/** Tela enquanto os dados não chegam: carregando ou erro com nova tentativa. */
export default function LoadState({
  message = "Carregando...",
  error,
  onRetry
}: LoadStateProps) {
  if (error) {
    return (
      <div className="space-y-3">
        <Alert message={error} />

        {onRetry && (
          <Button type="button" variant="secondary" onClick={onRetry}>
            <RefreshCw size={15} />
            Tentar novamente
          </Button>
        )}
      </div>
    )
  }

  return (
    <div
      role="status"
      className="flex min-h-40 items-center justify-center gap-3 text-sm text-coliseu-muted"
    >
      <LoaderCircle size={20} className="animate-spin text-coliseu-red-bright" />
      {message}
    </div>
  )
}
