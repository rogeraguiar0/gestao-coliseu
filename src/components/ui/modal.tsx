import { useEffect, useRef } from "react"
import { X } from "lucide-react"
import type { ModalHeaderProps, ModalProps } from "../../types/ui"

const SIZES = {
  sm: "w-[min(560px,calc(100%-2rem))]",
  md: "w-[min(640px,calc(100%-2rem))]",
  lg: "w-[min(680px,calc(100%-1.5rem))]",
  fit: "max-w-[min(960px,calc(100%-1rem))]"
}

/** Montar abre, desmontar fecha. Quem usa controla pelo próprio estado. */
export default function Modal({
  title,
  size = "md",
  closeOnBackdrop = false,
  onClose,
  children
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current

    if (dialog && !dialog.open) dialog.showModal()

    return () => {
      if (dialog?.open) dialog.close()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={`m-auto max-h-[90vh] overflow-hidden rounded-2xl border border-coliseu-border bg-coliseu-surface p-0 text-coliseu-text shadow-2xl backdrop:bg-black/75 ${SIZES[size]}`}
      onCancel={(e) => {
        // o seletor de arquivos também dispara "cancel", que não é do modal
        if (e.target !== ref.current) return
        e.preventDefault()
        onClose()
      }}
      onKeyDown={(e) => {
        // No segundo Esc seguido o navegador fecharia o dialog sem avisar.
        // O stopPropagation evita fechar também o modal de fora.
        if (e.key !== "Escape") return
        e.preventDefault()
        e.stopPropagation()
        onClose()
      }}
      onClick={(e) => {
        if (closeOnBackdrop && e.target === ref.current) onClose()
      }}
    >
      <div className="flex max-h-[90vh] flex-col">{children}</div>
    </dialog>
  )
}

export function ModalHeader({
  title,
  description,
  icon,
  disabled = false,
  onClose
}: ModalHeaderProps) {
  return (
    <header className="flex items-start justify-between gap-4 border-b border-coliseu-border px-5 py-4">
      <div className="flex min-w-0 items-start gap-3">
        {icon && (
          <span className="mt-1 shrink-0 text-coliseu-muted">{icon}</span>
        )}

        <div className="min-w-0">
          <h3 className="wrap-break-word text-xl font-bold text-coliseu-text">
            {title}
          </h3>

          {description && (
            <div className="mt-1 text-sm text-coliseu-muted">{description}</div>
          )}
        </div>
      </div>

      <button
        type="button"
        aria-label="Fechar"
        disabled={disabled}
        onClick={onClose}
        className="flex size-9 shrink-0 items-center justify-center rounded-lg text-coliseu-muted transition hover:bg-coliseu-raised hover:text-coliseu-text disabled:opacity-50"
      >
        <X size={19} />
      </button>
    </header>
  )
}
