import type { CacheStatus } from "../types/api"

type CacheBadgeProps = {
    cache: CacheStatus | null
}

// O selo do cabeçalho X-Cache: HIT veio do Redis, MISS veio do Postgres (e foi gravado no Redis por 60 s)
export function CacheBadge({ cache }: CacheBadgeProps) {
    if (cache === null) {
        return null
    }

    const isHit = cache === "HIT"
    const title = isHit ? "Esta página veio do cache (Redis)" : "Esta página veio do banco (Postgres) e foi guardada no cache por 60 s"

    return (
        <span className={`badge rounded-pill ${isHit ? "text-bg-success" : "text-bg-warning"}`} title={title}>
            <i className={`fa-solid ${isHit ? "fa-bolt" : "fa-database"} me-1`} aria-hidden="true"></i>
            X-Cache: {cache}
        </span>
    )
}
