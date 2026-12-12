import elastic from '../../database/connections/elastic.js'
import UserModel, { USER_PUBLIC_ATTRIBUTES } from '../Models/UserModel.js'
import { toPaginated } from '../../utils/pagination.js'

/**
 * Busca de pessoas no Elasticsearch (índice "users"). O Postgres é a fonte da verdade:
 * o índice só guarda username e profile_name, com o UUID do usuário como id do documento.
 * Quem escreve no índice é só o SyncElasticJob (sync); a API e a Tool do MCP só buscam.
 */
const INDEX = 'users'

/** O documento do índice: nunca a senha nem o e-mail */
function toDocument(user) {
    return {
        username: user.username,
        profile_name: user.profile_name
    }
}

/** Cria ou substitui o documento: PUT /users/_doc/{id} */
async function upsert(user) {
    const { data } = await elastic.put(`/${INDEX}/_doc/${user.id}`, toDocument(user))

    return data.result
}

/** Remove o documento; 404 não é erro (o objetivo era ele não existir) */
async function remove(userId) {
    const { data } = await elastic.delete(`/${INDEX}/_doc/${userId}`, {
        validateStatus: (status) => status === 200 || status === 404
    })

    return data.result ?? 'not_found'
}

/**
 * Sincroniza um usuário pelo id: lê o estado ATUAL no Postgres e espelha no índice.
 * Existe → upsert. Não existe mais (conta excluída) → remove. Serve para criar, editar e excluir.
 */
async function sync(userId) {
    const user = await UserModel.findByPk(userId, { attributes: ['id', 'username', 'profile_name'] })

    if (!user) {
        return remove(userId)
    }

    return upsert(user)
}

/**
 * GET /search/users?q=: multi_match em username e profile_name com tolerância a erro de digitação
 * (fuzziness), mais o começo das palavras (bool_prefix), para achar "cai" em "caique" enquanto se digita.
 * O Elastic decide quem aparece e em que ordem; os dados vêm do Postgres, pela chave primária.
 */
async function searchUsers(query, { page, limit, offset }) {
    const text = String(query ?? '').trim()

    if (!text) {
        return toPaginated({ page, limit, total: 0, data: [] })
    }

    const { data, status } = await elastic.post(`/${INDEX}/_search`, {
        _source: false,
        from: offset,
        size: limit,
        track_total_hits: true,
        query: {
            bool: {
                should: [
                    { multi_match: { query: text, fields: ['username', 'profile_name'], fuzziness: 'AUTO' } },
                    { multi_match: { query: text, type: 'bool_prefix', fields: ['username', 'profile_name'] } }
                ],
                minimum_should_match: 1
            }
        }
    }, {
        // Índice ainda vazio (nenhum usuário indexado): a busca não acha ninguém
        validateStatus: (code) => code === 200 || code === 404
    })

    if (status === 404) {
        return toPaginated({ page, limit, total: 0, data: [] })
    }

    const ids = data.hits.hits.map((hit) => hit._id)

    if (ids.length === 0) {
        return toPaginated({ page, limit, total: data.hits.total.value, data: [] })
    }

    const users = await UserModel.findAll({ where: { id: ids }, attributes: USER_PUBLIC_ATTRIBUTES })
    const usersById = new Map(users.map((user) => [user.id, user]))

    // O WHERE IN não garante a ordem: volta à ordem de relevância do Elastic.
    // Usuário excluído no Postgres e ainda no índice simplesmente some daqui
    const ordered = ids.map((id) => usersById.get(id)).filter((user) => user !== undefined)

    return toPaginated({ page, limit, total: data.hits.total.value, data: ordered })
}

export default {
    INDEX,
    toDocument,
    sync,
    searchUsers
}
