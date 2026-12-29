import { AlertCircle, Check, X } from "lucide-react"
import type { AlertProps } from "../../types/ui"

const STYLES = {
  error: "border-coliseu-red/40 bg-coliseu-red-light text-coliseu-red-bright",
  success: "border-coliseu-ok/30 bg-coliseu-ok-light text-coliseu-ok"
}

export default function Alert({
  message,
  type = "error",
  onClose,
  className = ""
}: AlertProps) {
  if (!message) return null

  const Icon = type === "error" ? AlertCircle : Check

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={`surgir flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${STYLES[type]} ${className}`}
    >
      <Icon size={18} className="mt-0.5 shrink-0" />

      <p className="min-w-0 flex-1 whitespace-pre-line wrap-break-word">
        {message}
      </p>

      {onClose && (
        <button
          type="button"
          aria-label="Fechar aviso"
          onClick={onClose}
          className="shrink-0 rounded-md p-1 transition hover:bg-white/10"
        >
          <X size={16} />
        </button>
      )}
    </div>
  )
}
