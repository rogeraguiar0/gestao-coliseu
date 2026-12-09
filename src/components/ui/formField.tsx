
import type { ReactNode } from "react"

type FormFieldProps = {
  label: string
  htmlFor?: string
  required?: boolean
  error?: string
  hint?: string
  children: ReactNode
  className?: string
}

export default function FormField({
  label,
  htmlFor,
  required = false,
  error,
  hint,
  children,
  className = ""
}: FormFieldProps) {
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <label
        htmlFor={htmlFor}
        className="text-sm font-medium text-coliseu-text"
      >
        {label}

        {required && (
          <span className="ml-1 text-coliseu-red">*</span>
        )}
      </label>

      {children}

      {error && (
        <p className="text-xs font-medium text-coliseu-red">
          {error}
        </p>
      )}

      {!error && hint && (
        <p className="text-xs text-coliseu-muted">
          {hint}
        </p>
      )}
    </div>
  )
}
