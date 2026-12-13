import { useCallback, useEffect, useRef, useState } from "react"
import { isCancel } from "axios"
import type { CacheStatus, Paginated, PaginationParams, WithCache } from "../types/api"
import { getErrorMessage } from "../utils/getErrorMessage"

/** Quem busca uma página: recebe página, limite e o sinal de cancelamento */
export type PageLoader<T> = (pagination: Required<PaginationParams>, signal: AbortSignal) => Promise<WithCache<Paginated<T>>>

type UsePaginatedResult<T> = {
    page: Paginated<T> | null
    items: T[]
    cache: CacheStatus | null
    error: string
    isLoading: boolean
    lastPage: number
    goTo: (page: number) => void
    refetch: () => void
    updateItem: (item: T) => void
    setItems: (update: (items: T[]) => T[]) => void
}

/**
 * Hook genérico de listagem paginada: serve posts, grupos e notificações com o mesmo código.
 *
 * - load === null: parado (ex.: perfil privado que eu não posso ver).
 * - A função de carga fica numa ref (como o onEvent do useAxios), para não entrar nas dependências.
 * - Trocar de página cancela a requisição anterior (AbortController) na limpeza do efeito.
 * - updateItem e setItems mudam a lista na tela sem buscar de novo (ex.: depois de curtir).
 */
export function usePaginated<T extends { id: string }>(load: PageLoader<T> | null, limit = 10): UsePaginatedResult<T> {
    const [pageNumber, setPageNumber] = useState(1)
    const [page, setPage] = useState<Paginated<T> | null>(null)
    const [cache, setCache] = useState<CacheStatus | null>(null)
    const [error, setError] = useState("")
    const [isLoading, setIsLoading] = useState(load !== null)
    const [attempt, setAttempt] = useState(0)
    const loadRef = useRef(load)
    const isEnabled = load !== null

    useEffect(() => {
        loadRef.current = load
    })

    useEffect(() => {
        const loader = loadRef.current

        if (loader === null) {
            setPage(null)
            setIsLoading(false)
            return
        }

        const controller = new AbortController()
        const request = { isPending: true }

        async function run(currentLoader: PageLoader<T>) {
            setIsLoading(true)
            setError("")

            try {
                const { data, cache: cacheStatus } = await currentLoader({ page: pageNumber, limit }, controller.signal)
                request.isPending = false

                // A página sumiu (ex.: excluí o último item dela): volta uma
                if (data.data.length === 0 && pageNumber > 1) {
                    setPageNumber(pageNumber - 1)
                    return
                }

                setPage(data)
                setCache(cacheStatus)
            } catch (err) {
                if (isCancel(err)) return
                request.isPending = false
                setError(getErrorMessage(err, "Erro ao carregar a lista"))
            }

            setIsLoading(false)
        }

        run(loader)

        return () => {
            if (!request.isPending) return

            controller.abort()
        }
    }, [pageNumber, limit, attempt, isEnabled])

    const lastPage = page ? Math.max(1, Math.ceil(page.total / page.limit)) : 1

    const goTo = useCallback((target: number) => {
        if (target < 1 || target > lastPage) return

        setPageNumber(target)
    }, [lastPage])

    // As funções abaixo só mexem em estados: ficam estáveis (useCallback) para poderem entrar em dependências de efeitos
    const refetch = useCallback(() => {
        setAttempt(current => current + 1)
    }, [])

    const setItems = useCallback((update: (items: T[]) => T[]) => {
        setPage(current => current ? { ...current, data: update(current.data) } : current)
    }, [])

    const updateItem = useCallback((item: T) => {
        setItems(items => items.map(existing => existing.id === item.id ? item : existing))
    }, [setItems])

    return { page, items: page?.data ?? [], cache, error, isLoading, lastPage, goTo, refetch, updateItem, setItems }
}
