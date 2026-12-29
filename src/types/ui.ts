import type { ComponentProps, ReactNode } from "react"

export type AlertProps = {
  /** Vazio não mostra nada: dá para passar o estado de erro direto. */
  message: string
  type?: "error" | "success"
  onClose?: () => void
  className?: string
}

export type ButtonVariant = "primary" | "secondary" | "danger"

export type ButtonProps = ComponentProps<"button"> & {
  variant?: ButtonVariant
  size?: "sm" | "md"
}

export type FormFieldProps = {
  label: string
  /** Sem htmlFor, o próprio label envolve o campo. */
  htmlFor?: string
  required?: boolean
  error?: string
  hint?: string
  children: ReactNode
  className?: string
}

export type FormSectionProps = {
  title: string
  description?: string
  children: ReactNode
}

export type ListToolbarProps = {
  searchValue: string
  onSearchChange: (value: string) => void
  searchLabel: string
  searchPlaceholder?: string
  filters?: ReactNode
  action?: ReactNode
}

export type LoadStateProps = {
  message?: string
  error?: string
  onRetry?: () => void
}

export type ModalSize = "sm" | "md" | "lg" | "fit"

export type ModalProps = {
  title: string
  size?: ModalSize
  closeOnBackdrop?: boolean
  onClose: () => void
  children: ReactNode
}

export type ModalHeaderProps = {
  title: string
  description?: ReactNode
  icon?: ReactNode
  disabled?: boolean
  onClose: () => void
}

export type MonthSelectorProps = {
  /** Primeiro dia do mês, no formato AAAA-MM-01. */
  month: string
  onChange: (month: string) => void
  /** Quantos meses depois do atual podem ser escolhidos. */
  monthsAhead?: number
}

export type PageHeaderProps = {
  title: string
  description?: string
  action?: ReactNode
}

export type PaginationProps = {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  disabled?: boolean
  summary?: ReactNode
  className?: string
}

export type PanelProps = {
  title: string
  action?: ReactNode
  children: ReactNode
}

export type SearchInputProps = {
  value: string
  onChange: (value: string) => void
  label: string
  placeholder?: string
  autoFocus?: boolean
  className?: string
}

export type SectionCardProps = {
  title?: string
  description?: string
  action?: ReactNode
  children: ReactNode
  className?: string
}

export type StatCardTone = "default" | "highlight" | "success"

export type StatCardProps = {
  label: string
  value: ReactNode
  icon?: ReactNode
  description?: string
  tone?: StatCardTone
}

export type LeaoProps = { className?: string }

export type ContagemProps = {
  valor: number
  formato: (valor: number) => string
}

export type AbasProps<T extends string> = {
  label: string
  options: readonly (readonly [T, string])[]
  value: T
  onChange: (value: T) => void
}
