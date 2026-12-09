
import type { ReactNode } from "react"

type StatCardProps = {
  label: string
  value: string | number
  icon: ReactNode
  description?: string
}

export default function StatCard({
  label,
  value,
  icon,
  description
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-coliseu-border bg-coliseu-surface p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-coliseu-muted">
            {label}
          </p>

          <p className="mt-2 text-2xl font-bold tracking-tight text-coliseu-text">
            {value}
          </p>
        </div>

        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-coliseu-red-light text-coliseu-red">
          {icon}
        </div>
      </div>

      {description && (
        <p className="mt-3 text-xs text-coliseu-muted">
          {description}
        </p>
      )}
    </div>
  )
}
