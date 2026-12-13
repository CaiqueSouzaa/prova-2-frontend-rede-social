import type { Paginated } from "../types/api"

type PaginatorProps<T> = {
    page: Paginated<T>
    lastPage: number
    isLoading: boolean
    onPage: (page: number) => void
}

// "Anterior" / "Próxima": a próxima depende do next que a API devolve (null na última página)
export function Paginator<T>({ page, lastPage, isLoading, onPage }: PaginatorProps<T>) {
    const hasPrevious = page.page > 1
    const hasNext = page.next !== null

    if (!hasPrevious && !hasNext) {
        return null
    }

    // Trocar de página leva de volta ao começo da lista
    function handlePage(target: number) {
        onPage(target)
        window.scrollTo({ top: 0, behavior: "smooth" })
    }

    return (
        <nav className="d-flex justify-content-between align-items-center gap-2 my-3" aria-label="Paginação">
            <button type="button" className="btn btn-outline-secondary btn-sm" disabled={!hasPrevious || isLoading} onClick={() => handlePage(page.page - 1)}>
                <i className="fa-solid fa-chevron-left me-1" aria-hidden="true"></i>Anterior
            </button>
            <span className="small text-body-secondary">Página {page.page} de {lastPage} · {page.total} no total</span>
            <button type="button" className="btn btn-outline-secondary btn-sm" disabled={!hasNext || isLoading} onClick={() => page.next !== null && handlePage(page.next)}>
                Próxima<i className="fa-solid fa-chevron-right ms-1" aria-hidden="true"></i>
            </button>
        </nav>
    )
}
