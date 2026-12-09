
import type { ReactNode } from "react"

type PageHeaderProps = {
  title: string
  description?: string
  icon: ReactNode
  action?: ReactNode
}

export default function PageHeader({
  title,
  description,
  icon,
  action
}: PageHeaderProps) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-coliseu-red-light text-coliseu-red">
          {icon}
        </div>

        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-coliseu-text sm:text-2xl">
            {title}
          </h1>

          {description && (
            <p className="mt-1 text-sm text-coliseu-muted">
              {description}
            </p>
          )}
        </div>
      </div>

      {action && (
        <div className="flex shrink-0 items-center">
          {action}
        </div>
      )}
    </header>
  )
}
