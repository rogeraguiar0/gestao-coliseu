import { Search } from "lucide-react"
import type { SearchInputProps } from "../../types/ui"

export default function SearchInput({
  value,
  onChange,
  label,
  placeholder = "Pesquisar...",
  autoFocus,
  className = ""
}: SearchInputProps) {
  return (
    <div className={`relative w-full ${className}`}>
      <Search
        size={16}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-coliseu-muted"
      />

      <input
        type="search"
        aria-label={label}
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-lg border border-coliseu-border bg-coliseu-surface pl-9 pr-3 text-sm text-coliseu-text outline-none transition placeholder:text-coliseu-muted focus:border-coliseu-red focus:ring-2 focus:ring-coliseu-red/30"
      />
    </div>
  )
}
