import { mesAtual, nomeMes, somarMeses } from "../../utils/date"
import type { MonthSelectorProps } from "../../types/ui"

const ARROW =
  "grid size-8 place-items-center rounded-md text-lg text-coliseu-muted transition hover:bg-coliseu-raised hover:text-coliseu-text disabled:cursor-not-allowed disabled:opacity-30"

export default function MonthSelector({
  month,
  onChange,
  monthsAhead = 0
}: MonthSelectorProps) {
  return (
    <div className="inline-flex items-center gap-1 rounded-lg bg-coliseu-surface p-1">
      <button
        type="button"
        aria-label="Mês anterior"
        className={ARROW}
        onClick={() => onChange(somarMeses(month, -1))}
      >
        ‹
      </button>

      <span className="min-w-36 px-2 text-center text-sm font-semibold text-coliseu-text">
        {nomeMes(month)}
      </span>

      <button
        type="button"
        aria-label="Próximo mês"
        className={ARROW}
        disabled={month >= somarMeses(mesAtual(), monthsAhead)}
        onClick={() => onChange(somarMeses(month, 1))}
      >
        ›
      </button>
    </div>
  )
}
