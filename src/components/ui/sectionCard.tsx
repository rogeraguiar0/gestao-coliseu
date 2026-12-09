
import type { ReactNode } from "react"

type SectionCardProps = {
  title?: string
  description?: string
  action?: ReactNode
  children: ReactNode
  className?: string
}

export default function SectionCard({
  title,
  description,
  action,
  children,
  className = ""
}: SectionCardProps) {
  return (
    <section
      className={`rounded-xl border border-coliseu-border bg-coliseu-surface p-4 sm:p-5 ${className}`}
    >
      {(title || description || action) && (
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            {title && (
              <h2 className="text-base font-semibold text-coliseu-text">
                {title}
              </h2>
            )}

            {description && (
              <p className="mt-1 text-sm text-coliseu-muted">
                {description}
              </p>
            )}
          </div>

          {action && (
            <div className="flex shrink-0 items-center">
              {action}
            </div>
          )}
        </div>
      )}

      {children}
    </section>
  )
}
