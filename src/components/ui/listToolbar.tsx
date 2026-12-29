import SearchInput from "./searchInput"
import type { ListToolbarProps } from "../../types/ui"

export default function ListToolbar({
  searchValue,
  onSearchChange,
  searchLabel,
  searchPlaceholder,
  filters,
  action
}: ListToolbarProps) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      {filters && (
        <div className="flex flex-wrap items-center gap-2">{filters}</div>
      )}

      <SearchInput
        value={searchValue}
        onChange={onSearchChange}
        label={searchLabel}
        placeholder={searchPlaceholder}
        className="lg:max-w-sm"
      />

      {action && (
        <div className="flex shrink-0 items-center">{action}</div>
      )}
    </div>
  )
}
