/**
 * Paginação das listagens: ?page= e ?limit= viram page, limit e offset, com os mesmos limites
 * dos controllers do curso (página mínima 1; limite entre 1 e 20, padrão 10).
 */
export function getPagination(query = {}) {
    const pageRequest = Number(query.page) || 1
    const limitRequest = Number(query.limit) || 10

    const page = (pageRequest < 1) ? 1 : Math.floor(pageRequest)
    const limit = (limitRequest > 20) ? 20 : ((limitRequest < 1) ? 10 : Math.floor(limitRequest))
    const offset = (page - 1) * limit

    return { page, limit, offset }
}

/**
 * Formato paginado de todas as listas: { page, limit, total, next, data }.
 * next é o número da próxima página, ou null quando acabou (o botão "Próxima" depende dele).
 */
export function toPaginated({ page, limit, total, data }) {
    const next = (page * limit < total) ? page + 1 : null

    return {
        page: page,
        limit: limit,
        total: total,
        next: next,
        data: data
    }
}
