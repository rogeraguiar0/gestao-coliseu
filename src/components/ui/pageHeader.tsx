import type { PageHeaderProps } from "../../types/ui"

export default function PageHeader({
  title,
  description,
  action
}: PageHeaderProps) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="letreiro text-4xl uppercase text-coliseu-text sm:text-5xl">
          {title}
        </h1>

        {description && (
          <p className="mt-2 text-sm text-coliseu-muted">{description}</p>
        )}
      </div>

      {action && <div className="flex shrink-0 items-center">{action}</div>}
    </header>
  )
}
