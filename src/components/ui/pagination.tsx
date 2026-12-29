import { ChevronLeft, ChevronRight } from "lucide-react"
import Button from "./button"
import type { PaginationProps } from "../../types/ui"

/** Rodapé de lista: resumo à esquerda e, se houver mais de uma página, os botões. */
export default function Pagination({
  page,
  totalPages,
  onPageChange,
  disabled = false,
  summary,
  className = ""
}: PaginationProps) {
  if (totalPages <= 1 && !summary) return null

  return (
    <footer
      className={`flex flex-col gap-3 border-t border-coliseu-border bg-coliseu-background/60 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 ${className}`}
    >
      <p className="text-xs text-coliseu-muted">{summary}</p>

      {totalPages > 1 && (
        <nav
          aria-label="Paginação"
          className="flex items-center justify-between gap-3 sm:justify-end"
        >
          <Button
            type="button"
            variant="secondary"
            aria-label="Página anterior"
            disabled={disabled || page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft size={16} />
            <span className="hidden sm:inline">Anterior</span>
          </Button>

          <span className="whitespace-nowrap text-xs font-semibold tabular-nums text-coliseu-text">
            {page} de {totalPages}
          </span>

          <Button
            type="button"
            variant="secondary"
            aria-label="Próxima página"
            disabled={disabled || page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            <span className="hidden sm:inline">Próxima</span>
            <ChevronRight size={16} />
          </Button>
        </nav>
      )}
    </footer>
  )
}
