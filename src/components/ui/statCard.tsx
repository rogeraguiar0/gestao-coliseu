import type { StatCardProps } from "../../types/ui"

const VALUE = {
  default: "text-coliseu-text",
  highlight: "text-coliseu-red-bright",
  success: "text-coliseu-ok"
}

export default function StatCard({
  label,
  value,
  icon,
  description,
  tone = "default"
}: StatCardProps) {
  return (
    <div className="min-w-0 rounded-xl bg-coliseu-surface p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3 text-coliseu-muted">
        <p className="text-sm font-medium">{label}</p>
        {icon && <span className="shrink-0">{icon}</span>}
      </div>

      <p className={`letreiro mt-3 wrap-break-word text-4xl ${VALUE[tone]}`}>
        {value}
      </p>

      {description && (
        <p className="mt-2 text-xs text-coliseu-muted">{description}</p>
      )}
    </div>
  )
}
