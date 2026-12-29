import type { FormSectionProps } from "../../types/ui"

export default function FormSection({
  title,
  description,
  children
}: FormSectionProps) {
  return (
    <section className="space-y-4">
      <div>
        <h4 className="text-sm font-semibold text-coliseu-text">{title}</h4>

        {description && (
          <p className="mt-1 text-xs text-coliseu-muted">{description}</p>
        )}
      </div>

      {children}
    </section>
  )
}
