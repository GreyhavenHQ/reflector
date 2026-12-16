import { I } from '@/components/icons'
import { Button } from '@/components/ui/primitives'
import { cn } from '@/lib/utils'

type Props = {
  page: number
  total: number
  pageSize: number
  onPage: (n: number) => void
}

// Pages shown on each side of the current one.
const SIBLINGS = 2

/**
 * The page numbers to offer: the first, the last, and the ones around the
 * current page. `null` marks a gap between them.
 */
function pageWindow(page: number, totalPages: number): (number | null)[] {
  const from = Math.max(2, page - SIBLINGS)
  const to = Math.min(totalPages - 1, page + SIBLINGS)
  const pages: (number | null)[] = [1]
  // A gap of a single page is shown as that page: "1 2 3", not "1 … 3".
  if (from > 2) pages.push(from === 3 ? 2 : null)
  for (let n = from; n <= to; n++) pages.push(n)
  if (to < totalPages - 1) pages.push(to === totalPages - 2 ? totalPages - 1 : null)
  pages.push(totalPages)
  return pages
}

export function Pagination({ page, total, pageSize, onPage }: Props) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  if (totalPages <= 1) return null
  const start = (page - 1) * pageSize + 1
  const end = Math.min(total, page * pageSize)
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-t border-border bg-card font-sans text-xs">
      <span className="text-fg-muted font-mono whitespace-nowrap">
        {start}–{end} of {total}
      </span>
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="sm"
          aria-label="Previous page"
          disabled={page === 1}
          className="disabled:opacity-50 disabled:pointer-events-none"
          onClick={() => onPage(page - 1)}
        >
          {I.ChevronLeft(14)}
        </Button>
        {pageWindow(page, totalPages).map((n, i) =>
          n === null ? (
            <span key={`gap-${i}`} className="w-[30px] text-center text-fg-muted">
              …
            </span>
          ) : (
            <button
              key={n}
              onClick={() => onPage(n)}
              aria-current={n === page ? 'page' : undefined}
              className={cn(
                'min-w-[30px] h-[30px] px-1.5 rounded-md cursor-pointer border font-sans text-xs font-medium',
                n === page
                  ? 'border-primary bg-primary text-primary-fg'
                  : 'border-border bg-card text-fg',
              )}
            >
              {n}
            </button>
          ),
        )}
        <Button
          variant="outline"
          size="sm"
          aria-label="Next page"
          disabled={page === totalPages}
          className="disabled:opacity-50 disabled:pointer-events-none"
          onClick={() => onPage(page + 1)}
        >
          {I.ChevronRight(14)}
        </Button>
      </div>
    </div>
  )
}
