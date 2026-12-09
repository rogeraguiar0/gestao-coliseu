
type PaginationProps = {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

export default function Pagination({
  page,
  totalPages,
  onPageChange
}: PaginationProps) {
  if (totalPages <= 1) return null

  const pages = Array.from(
    { length: totalPages },
    (_, index) => index + 1
  )

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-coliseu-border pt-4 sm:flex-row">
      <p className="text-sm text-coliseu-muted">
        Página <span className="font-semibold text-coliseu-text">{page}</span>
        {" "}de{" "}
        <span className="font-semibold text-coliseu-text">{totalPages}</span>
      </p>

      <div className="flex flex-wrap items-center justify-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="flex size-9 items-center justify-center rounded-lg border border-coliseu-border text-coliseu-text transition hover:bg-coliseu-background disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Página anterior"
        >
          ‹
        </button>

        {pages.map((number) => (
          <button
            key={number}
            type="button"
            onClick={() => onPageChange(number)}
            aria-current={page === number ? "page" : undefined}
            className={`flex size-9 items-center justify-center rounded-lg text-sm font-medium transition ${page === number
                ? "bg-coliseu-red text-white"
                : "border border-coliseu-border text-coliseu-text hover:bg-coliseu-background"
              }`}
          >
            {number}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="flex size-9 items-center justify-center rounded-lg border border-coliseu-border text-coliseu-text transition hover:bg-coliseu-background disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Próxima página"
        >
          ›
        </button>
      </div>
    </div>
  )
}
