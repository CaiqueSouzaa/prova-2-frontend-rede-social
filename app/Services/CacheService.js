import redis from '../../database/connections/redis.js'
import { cacheHits, cacheMisses } from '../../utils/metrics.js'

/**
 * Cache-aside no Redis para as listagens (GET /users, GET /groups e GET /users/:username/posts).
 * Lê do Redis; se não achar (MISS), lê do Postgres pelo loader e grava com TTL.
 * O resultado diz de onde veio: o Controller põe isso no cabeçalho X-Cache.
 */
const TTL_SECONDS = 60

async function remember(key, listing, loader) {
    const cached = await redis.get(key)

    if (cached) {
        cacheHits.inc({ listing })
        return { data: JSON.parse(cached), cache: 'HIT' }
    }

    const data = await loader()

    await redis.set(key, JSON.stringify(data), TTL_SECONDS)
    cacheMisses.inc({ listing })

    return { data, cache: 'MISS' }
}

/** Invalidação: todo POST, PUT e DELETE que muda uma listagem apaga as chaves dela (ex.: groups:list:*) */
async function forget(pattern) {
    return redis.delByPattern(pattern)
}

export default {
    TTL_SECONDS,
    remember,
    forget
}
