import type { FormFieldProps } from "../../types/ui"

export default function FormField({
  label,
  htmlFor,
  required = false,
  error,
  hint,
  children,
  className = ""
}: FormFieldProps) {
  const text = (
    <>
      {label}
      {required && (
        <span aria-hidden="true" className="ml-1 text-coliseu-red-bright">*</span>
      )}
    </>
  )

  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      {htmlFor ? (
        <>
          <label
            htmlFor={htmlFor}
            className="text-sm font-medium text-coliseu-text"
          >
            {text}
          </label>

          {children}
        </>
      ) : (
        <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-coliseu-text">
          <span>{text}</span>
          {children}
        </label>
      )}

      {error ? (
        <p role="alert" className="text-xs font-medium text-coliseu-red-bright">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-coliseu-muted">{hint}</p>
      )}
    </div>
  )
}
