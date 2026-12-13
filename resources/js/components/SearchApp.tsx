import { useEffect, useRef, useState } from "react"
import { isCancel } from "axios"
import type { Paginated, User } from "../types/api"
import { userSearchApi } from "../api/userSearchApi"
import { useDebounce } from "../hooks/useDebounce"
import { getErrorMessage } from "../utils/getErrorMessage"
import { Page } from "./Page"
import { Avatar } from "./Avatar"
import { Paginator } from "./Paginator"
import { Loading } from "./Loading"
import { Alert } from "./Alert"

type SearchAppProps = {
    initialQuery: string
}

// Em qual página está a busca, e de qual termo: trocar o termo volta para a página 1
type SearchPage = {
    term: string
    page: number
}

const PAGE_SIZE = 10

// V8 · Busca: procura pessoas pelo nome (Elasticsearch, tolera erro de digitação) 300 ms depois da última tecla
export function SearchApp({ initialQuery }: SearchAppProps) {
    const [query, setQuery] = useState(initialQuery)
    const term = useDebounce(query.trim(), 300)
    const [pagination, setPagination] = useState<SearchPage>({ term, page: 1 })
    const [result, setResult] = useState<Paginated<User> | null>(null)
    const [error, setError] = useState("")
    const [isLoading, setIsLoading] = useState(false)
    const inputRef = useRef<HTMLInputElement>(null)

    const page = pagination.term === term ? pagination.page : 1

    useEffect(() => {
        inputRef.current?.focus()
    }, [])

    // Busca o termo (já com debounce); a limpeza cancela a busca anterior se o termo mudar no meio
    useEffect(() => {
        // A URL guarda o termo: recarregar ou voltar não perde a busca
        const url = term === "" ? "/search" : `/search?q=${encodeURIComponent(term)}`
        window.history.replaceState(null, "", url)

        if (term === "") {
            setResult(null)
            setError("")
            setIsLoading(false)
            return
        }

        const controller = new AbortController()

        async function search() {
            setIsLoading(true)
            setError("")

            try {
                const found = await userSearchApi(term, { page, limit: PAGE_SIZE }, controller.signal)
                setResult(found)
            } catch (err) {
                if (isCancel(err)) return
                setError(getErrorMessage(err, "Não foi possível buscar agora"))
            }

            setIsLoading(false)
        }

        search()

        return () => controller.abort()
    }, [term, page])

    const lastPage = result ? Math.max(1, Math.ceil(result.total / result.limit)) : 1
    const isWaiting = query.trim() !== term

    return (
        <Page active="search" title="Buscar pessoas" subtitle="Pelo nome de perfil ou pelo @. Pode errar uma letra que a busca acha.">
            <div className="search-box mb-4">
                <i className="fa-solid fa-magnifying-glass search-box-icon" aria-hidden="true"></i>
                <label className="visually-hidden" htmlFor="search-input">Buscar pessoas</label>
                <input
                    ref={inputRef}
                    id="search-input"
                    type="search"
                    className="form-control form-control-lg"
                    placeholder="Ex.: caique, gabriela, bruno.lima"
                    autoComplete="off"
                    value={query}
                    onChange={event => setQuery(event.target.value)}
                />
                {(isLoading || isWaiting) && term !== "" && <span className="spinner-border spinner-border-sm search-box-spinner" aria-hidden="true"></span>}
            </div>

            {term === "" && query.trim() === "" && (
                <p className="text-body-secondary text-center py-4">Digite um nome para começar.</p>
            )}

            {error !== "" && <Alert variant="danger" message={error} />}

            {isLoading && result === null && <Loading label="Buscando..." />}

            {result && term !== "" && (
                <>
                    <p className="small text-body-secondary mb-2" aria-live="polite">
                        {result.total === 0 ? `Ninguém encontrado para "${term}".` : `${result.total} ${result.total === 1 ? "pessoa encontrada" : "pessoas encontradas"} para "${term}".`}
                    </p>

                    {result.data.length > 0 && (
                        <ul className="list-group">
                            {result.data.map(user => (
                                <li key={user.id} className="list-group-item list-group-item-action p-0">
                                    <a className="d-flex align-items-center gap-3 px-3 py-2 text-reset text-decoration-none" href={`/profile?u=${encodeURIComponent(user.username)}`}>
                                        <Avatar user={user} size={44} />
                                        <span className="flex-grow-1 lh-sm">
                                            <span className="fw-semibold d-block">{user.profile_name}</span>
                                            <span className="small text-body-secondary">@{user.username}</span>
                                        </span>
                                        {user.is_private && <i className="fa-solid fa-lock text-body-secondary" title="Perfil privado" aria-label="Perfil privado"></i>}
                                        <i className="fa-solid fa-chevron-right text-body-tertiary" aria-hidden="true"></i>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    )}

                    <Paginator page={result} lastPage={lastPage} isLoading={isLoading} onPage={target => setPagination({ term, page: target })} />
                </>
            )}
        </Page>
    )
}
