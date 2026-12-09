
import type { ReactNode } from "react"

type ListToolbarProps = {
  searchValue?: string
  onSearchChange?: (value: string) => void
  searchPlaceholder?: string
  filters?: ReactNode
  action?: ReactNode
}

export default function ListToolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Pesquisar...",
  filters,
  action
}: ListToolbarProps) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center">
        {onSearchChange && (
          <div className="relative w-full sm:max-w-xs">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-coliseu-muted"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>

            <input
              type="search"
              value={searchValue ?? ""}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-10 w-full rounded-lg border border-coliseu-border bg-coliseu-surface pl-9 pr-3 text-sm text-coliseu-text outline-none transition placeholder:text-coliseu-muted focus:border-coliseu-red focus:ring-2 focus:ring-coliseu-red/10"
            />
          </div>
        )}

        {filters && (
          <div className="flex flex-wrap items-center gap-2">
            {filters}
          </div>
        )}
      </div>

      {action && (
        <div className="flex shrink-0 items-center">
          {action}
        </div>
      )}
    </div>
  )
}
