import type { PanelProps } from "../../types/ui"

/** Bloco dos dashboards. */
export default function Panel({ title, action, children }: PanelProps) {
  return (
    <section className="min-w-0 rounded-xl bg-coliseu-surface p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="text-base font-bold text-coliseu-text">{title}</h3>
        {action}
      </div>

      {children}
    </section>
  )
}
