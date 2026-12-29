import type { AbasProps } from "../../types/ui"

/** Alterna entre vistas da mesma tela. */
export default function Abas<T extends string>({
  label,
  options,
  value,
  onChange
}: AbasProps<T>) {
  return (
    <nav
      aria-label={label}
      className="flex max-w-full gap-1 overflow-x-auto rounded-lg bg-coliseu-surface p-1 sm:w-fit"
    >
      {options.map(([chave, rotulo]) => (
        <button
          key={chave}
          type="button"
          aria-pressed={value === chave}
          onClick={() => onChange(chave)}
          className={`shrink-0 grow rounded-md px-4 py-2 text-sm font-semibold transition-colors -outline-offset-2! ${value === chave
            ? "bg-coliseu-text text-coliseu-background"
            : "text-coliseu-muted hover:text-coliseu-text"
            }`}
        >
          {rotulo}
        </button>
      ))}
    </nav>
  )
}
